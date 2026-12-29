import { CONFIG } from './config.js';

/**
 * Manages transient gameplay feedback toasts and subtle screen-edge flash vignettes
 * for pickups, receiver activations, hazard respawns, and puzzle completion.
 */
export class FeedbackSystem {
  constructor() {
    this.toasts = [];
    this.flashColor = null;
    this.flashAlpha = 0;
  }

  reset() {
    this.toasts = [];
    this.flashColor = null;
    this.flashAlpha = 0;
  }

  /**
   * Push a transient feedback banner/toast.
   * @param {string} text
   * @param {'info'|'shard'|'success'|'warning'|'hazard'} [tone='info']
   * @param {number} [duration=2.2]
   */
  push(text, tone = 'info', duration = 2.2) {
    this.toasts.push({
      text,
      tone,
      life: duration,
      maxLife: duration,
    });
    if (this.toasts.length > 4) {
      this.toasts.shift();
    }
  }

  /**
   * Trigger a brief screen-edge flash vignette.
   * @param {string} rgb - e.g. '255, 90, 38'
   * @param {number} [alpha=0.28]
   */
  triggerFlash(rgb, alpha = 0.28) {
    this.flashColor = rgb;
    this.flashAlpha = alpha;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].life -= dt;
      if (this.toasts[i].life <= 0) {
        this.toasts.splice(i, 1);
      }
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.85);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const w = CONFIG.WORLD_WIDTH;
    const h = CONFIG.WORLD_HEIGHT;

    // Subtle edge vignette flash on hazard or level solve
    if (this.flashAlpha > 0.01 && this.flashColor) {
      ctx.save();
      const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.65);
      grad.addColorStop(0, `rgba(${this.flashColor}, 0)`);
      grad.addColorStop(1, `rgba(${this.flashColor}, ${this.flashAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    if (this.toasts.length === 0) return;

    const toneColors = {
      info: '#6ee7f9',
      shard: '#9ff6c8',
      success: '#ffe2a8',
      warning: '#ffb347',
      hazard: '#ff6b4a',
    };

    ctx.save();
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < this.toasts.length; i++) {
      const toast = this.toasts[i];
      const alpha = Math.min(1, toast.life / 0.45);
      const y = h - 42 - (this.toasts.length - 1 - i) * 30;
      const boxW = ctx.measureText(toast.text).width + 24;
      const accent = toneColors[toast.tone] || toneColors.info;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(8, 9, 12, 0.84)';
      ctx.fillRect(w / 2 - boxW / 2, y - 12, boxW, 24);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(w / 2 - boxW / 2 + 0.5, y - 11.5, boxW - 1, 23);

      ctx.fillStyle = accent;
      ctx.fillText(toast.text, w / 2, y);
    }

    ctx.restore();
  }
}
