import { CONFIG } from './config.js';

/**
 * Periodic volcanic-caldera wind gusts that telegraph, sweep across the quarry,
 * and push lightweight tokens off unguarded ledges.
 */
export class WindSystem {
  constructor() {
    this.calmDuration = 6.0;
    this.warningDuration = 1.6;
    this.gustDuration = 2.6;
    this.cycleDuration = this.calmDuration + this.warningDuration + this.gustDuration;

    this.timer = 2.5; // Start partway through calm so player sees first gust soon
    this.direction = 1; // 1 = blowing right, -1 = blowing left
    this.strength = 0; // 0..1 normalized gust intensity
    this.maxForce = 165; // px/s^2 horizontal push on lightweight tokens

    this.streaks = Array.from({ length: 24 }, (_, i) => ({
      x: (i * 157) % CONFIG.WORLD_WIDTH,
      y: 70 + ((i * 89) % (CONFIG.WORLD_HEIGHT - 160)),
      length: 55 + (i % 4) * 30,
      speed: 520 + (i % 5) * 90,
      alpha: 0.16 + (i % 3) * 0.08,
    }));
  }

  get state() {
    if (this.timer < this.calmDuration) return 'calm';
    if (this.timer < this.calmDuration + this.warningDuration) return 'warning';
    return 'gust';
  }

  getWindForce() {
    return this.state === 'gust' ? this.direction * this.maxForce * this.strength : 0;
  }

  reset() {
    this.timer = 2.5;
    this.direction = 1;
    this.strength = 0;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.timer += dt;
    if (this.timer >= this.cycleDuration) {
      this.timer -= this.cycleDuration;
      this.direction *= -1; // Alternate gust direction each cycle
    }

    const currentState = this.state;
    if (currentState === 'gust') {
      const gustElapsed = this.timer - (this.calmDuration + this.warningDuration);
      const t = gustElapsed / this.gustDuration;
      // Smooth bell-curve envelope for gust intensity
      this.strength = Math.sin(Math.min(1, Math.max(0, t)) * Math.PI);
    } else if (currentState === 'warning') {
      this.strength = 0.18;
    } else {
      this.strength = 0;
    }

    if (this.strength > 0) {
      for (const s of this.streaks) {
        s.x += this.direction * s.speed * (0.35 + this.strength * 0.85) * dt;
        if (this.direction > 0 && s.x > CONFIG.WORLD_WIDTH + s.length) {
          s.x = -s.length;
        } else if (this.direction < 0 && s.x < -s.length) {
          s.x = CONFIG.WORLD_WIDTH + s.length;
        }
      }
    }
  }

  /**
   * Render sweeping wind streaks across the quarry during warning & active gust.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.strength <= 0.02) return;

    const isGust = this.state === 'gust';
    ctx.save();
    ctx.lineCap = 'round';

    for (const s of this.streaks) {
      const alpha = s.alpha * (isGust ? this.strength * 1.4 : 0.45);
      ctx.strokeStyle = isGust
        ? `rgba(190, 240, 255, ${alpha})`
        : `rgba(110, 231, 249, ${alpha * 0.65})`;
      ctx.lineWidth = isGust ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - this.direction * s.length * (0.4 + this.strength * 0.6), s.y);
      ctx.stroke();
    }

    ctx.restore();
  }
}
