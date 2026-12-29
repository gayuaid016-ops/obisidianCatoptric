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
  }

  /**
   * Render all registered layers into the aspect-fitted logical world.
   * @param {number} alpha - Interpolation factor [0..1].
   * @param {{ fps?: number, isPaused?: boolean, tokensCollected?: number, tokensTotal?: number, beamAligned?: boolean }} [telemetry]
   */
  render(alpha, telemetry = {}) {
    const { ctx, width, height } = this;

    ctx.fillStyle = CONFIG.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width / CONFIG.WORLD_WIDTH, height / CONFIG.WORLD_HEIGHT);
    const offsetX = (width - CONFIG.WORLD_WIDTH * scale) / 2;
    const offsetY = (height - CONFIG.WORLD_HEIGHT * scale) / 2;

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
    const fpsText = `${telemetry.fps ?? 0} FPS`;
    const statusText = telemetry.isPaused ? 'PAUSED' : 'RUNNING';
    const tokenText = `SHARDS ${telemetry.tokensCollected ?? 0}/${telemetry.tokensTotal ?? 0}`;
    const beamText = telemetry.beamAligned ? 'ASSEMBLY: ALIGNED' : 'ASSEMBLY: SEEKING';

    ctx.save();
    ctx.fillStyle = 'rgba(8, 9, 12, 0.65)';
    ctx.fillRect(16, 14, 415, 26);
    ctx.strokeStyle = telemetry.beamAligned
      ? 'rgba(157, 124, 255, 0.6)'
      : 'rgba(110, 231, 249, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(16.5, 14.5, 414, 25);

    ctx.fillStyle = 'rgba(230, 233, 240, 0.9)';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${fpsText}  |  ${statusText}  |  ${tokenText}  |  ${beamText}`, 26, 27);

    // Subtle controls hint
    ctx.fillStyle = 'rgba(230, 233, 240, 0.55)';
    ctx.fillText('Move: A/D or Arrows   Jump: Space/W   Interact/Aim: E', 18, 54);
    ctx.restore();
  }
}
