import { CONFIG } from './config.js';

/**
 * Manages HiDPI canvas sizing, aspect-preserving world projection,
 * layered render passes, and optional telemetry HUD.
 */
export class RenderSystem {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Failed to acquire 2D rendering context.');
    }

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.layers = [];
  }

  /**
   * Register a renderable layer in draw order.
   * @param {{ render: (ctx: CanvasRenderingContext2D, alpha: number) => void }} renderable
   */
  addLayer(renderable) {
    this.layers.push(renderable);
  }

  /**
   * Sync canvas backing store with CSS dimensions and devicePixelRatio.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.scale = Math.min(this.width / CONFIG.WORLD_WIDTH, this.height / CONFIG.WORLD_HEIGHT);
    this.offsetX = (this.width - CONFIG.WORLD_WIDTH * this.scale) / 2;
    this.offsetY = (this.height - CONFIG.WORLD_HEIGHT * this.scale) / 2;
  }

  /**
   * Convert browser client coordinates into logical 1280x720 world coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    return {
      x: (localX - this.offsetX) / (this.scale || 1),
      y: (localY - this.offsetY) / (this.scale || 1),
    };
  }

  /**
   * Render all registered layers into the aspect-fitted logical world.
   * @param {number} alpha - Interpolation factor [0..1].
   * @param {{ fps?: number, isPaused?: boolean, tokensCollected?: number, tokensTotal?: number, beamAligned?: boolean }} [telemetry]
   */
  render(alpha, telemetry = {}) {
    const { ctx, width, height, scale, offsetX, offsetY } = this;

    ctx.fillStyle = CONFIG.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.rect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.clip();

    for (const layer of this.layers) {
      layer.render(ctx, alpha);
    }

    if (CONFIG.SHOW_DEBUG_HUD) {
      this._renderHud(ctx, telemetry);
    }

    ctx.restore();
  }

  /**
   * Subtle loop/token/catoptric HUD overlay in the top-left of the world.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ fps?: number, isPaused?: boolean, tokensCollected?: number, tokensTotal?: number, beamAligned?: boolean }} telemetry
   */
  _renderHud(ctx, telemetry) {
    const levelText = `LVL ${telemetry.levelNumber ?? 1}`;
    const fpsText = `${telemetry.fps ?? 0} FPS`;
    const statusText = telemetry.isPaused ? 'PAUSED' : 'RUNNING';
    const tokenText = `SHARDS ${telemetry.tokensCollected ?? 0}/${telemetry.tokensTotal ?? 0}`;

    let receiverText = `RECEIVERS ${telemetry.receiversActivated ?? 0}/${telemetry.receiversTotal ?? 0}`;
    if (telemetry.chargingReceiver) {
      receiverText += ` (${Math.round(telemetry.chargingReceiver.charge * 100)}%)`;
    }

    let windText = telemetry.windEnabled ? 'WIND: CALM' : 'CALM TERRACE';
    if (telemetry.windEnabled) {
      if (telemetry.windState === 'warning') {
        windText = telemetry.windDir > 0 ? 'WIND: RISING >>>' : 'WIND: <<< RISING';
      } else if (telemetry.windState === 'gust') {
        windText = telemetry.windDir > 0 ? 'WIND: GUST >>>' : 'WIND: <<< GUST';
      }
    }

    ctx.save();
    ctx.fillStyle = 'rgba(8, 9, 12, 0.65)';
    ctx.fillRect(16, 14, 650, 26);
    ctx.strokeStyle = telemetry.puzzleSolved
      ? 'rgba(255, 179, 71, 0.8)'
      : telemetry.windState === 'gust'
        ? 'rgba(190, 240, 255, 0.65)'
        : telemetry.beamAligned
          ? 'rgba(157, 124, 255, 0.6)'
          : 'rgba(110, 231, 249, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(16.5, 14.5, 649, 25);

    ctx.fillStyle = 'rgba(230, 233, 240, 0.9)';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `${levelText}  |  ${fpsText}  |  ${statusText}  |  ${tokenText}  |  ${receiverText}  |  ${windText}`,
      26,
      27
    );

    // Subtle controls hint
    ctx.fillStyle = 'rgba(230, 233, 240, 0.55)';
    ctx.fillText(
      'Move: A/D  Jump: Space  Rotate/Tilt: Q/R, T/G or Mouse Drag/Wheel  Preset: E',
      18,
      54
    );
    ctx.restore();
  }
}
