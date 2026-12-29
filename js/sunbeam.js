import { CONFIG } from './config.js';

/**
 * Generates atmospheric volcanic-caldera sunbeams (crepuscular shafts)
 * and the primary solar shaft feeding the vitric-edge emitter.
 */
export class SunbeamSystem {
  constructor() {
    this.time = 0;

    // Consistent solar angle streaming down-right from upper-left caldera opening
    this.sunAngle = 1.18; // ~67.6 deg downward

    this.shafts = [
      // Primary solar shaft feeding the vitric emitter at (165, 602)
      {
        topX: -40,
        topWidth: 52,
        bottomX: 165,
        bottomWidth: 68,
        bottomY: 605,
        baseAlpha: 0.16,
        phase: 0,
        isPrimary: true,
      },
      // Ambient caldera sunbeams across the quarry
      {
        topX: 210,
        topWidth: 95,
        bottomX: 460,
        bottomWidth: 165,
        bottomY: CONFIG.WORLD_HEIGHT,
        baseAlpha: 0.08,
        phase: 1.1,
        isPrimary: false,
      },
      {
        topX: 520,
        topWidth: 120,
        bottomX: 810,
        bottomWidth: 210,
        bottomY: CONFIG.WORLD_HEIGHT,
        baseAlpha: 0.095,
        phase: 2.3,
        isPrimary: false,
      },
      {
        topX: 880,
        topWidth: 85,
        bottomX: 1150,
        bottomWidth: 155,
        bottomY: CONFIG.WORLD_HEIGHT,
        baseAlpha: 0.07,
        phase: 3.6,
        isPrimary: false,
      },
    ];

    // Illuminated dust motes drifting within the sunbeams
    this.motes = Array.from({ length: 28 }, (_, i) => ({
      x: 80 + ((i * 173) % (CONFIG.WORLD_WIDTH - 140)),
      y: 40 + ((i * 97) % (CONFIG.WORLD_HEIGHT - 120)),
      radius: 1 + (i % 3) * 0.55,
      speedY: 6 + (i % 4) * 3,
      phase: i * 0.9,
      alpha: 0.25 + (i % 4) * 0.12,
    }));
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.time += dt;
    for (const mote of this.motes) {
      mote.y += mote.speedY * dt;
      mote.x += Math.sin(this.time * 0.9 + mote.phase) * 8 * dt;
      if (mote.y > CONFIG.WORLD_HEIGHT - 40) {
        mote.y = 20;
      }
    }
  }

  /**
   * Render volumetric sunbeams and sunlit dust motes.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const shaft of this.shafts) {
      const shimmer = 0.82 + 0.18 * Math.sin(this.time * 1.3 + shaft.phase);
      const alpha = shaft.baseAlpha * shimmer;

      const grad = ctx.createLinearGradient(shaft.topX, 0, shaft.bottomX, shaft.bottomY);
      if (shaft.isPrimary) {
        grad.addColorStop(0, `rgba(255, 226, 168, ${alpha * 1.25})`);
        grad.addColorStop(0.55, `rgba(110, 231, 249, ${alpha * 0.75})`);
        grad.addColorStop(1, 'rgba(110, 231, 249, 0.02)');
      } else {
        grad.addColorStop(0, `rgba(255, 210, 150, ${alpha})`);
        grad.addColorStop(0.65, `rgba(110, 231, 249, ${alpha * 0.38})`);
        grad.addColorStop(1, 'rgba(110, 231, 249, 0)');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(shaft.topX - shaft.topWidth / 2, 0);
      ctx.lineTo(shaft.topX + shaft.topWidth / 2, 0);
      ctx.lineTo(shaft.bottomX + shaft.bottomWidth / 2, shaft.bottomY);
      ctx.lineTo(shaft.bottomX - shaft.bottomWidth / 2, shaft.bottomY);
      ctx.closePath();
      ctx.fill();
    }

    // Sunlit dust motes
    for (const mote of this.motes) {
      const twinkle = 0.6 + 0.4 * Math.sin(this.time * 2.6 + mote.phase);
      ctx.fillStyle = `rgba(255, 232, 185, ${mote.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
