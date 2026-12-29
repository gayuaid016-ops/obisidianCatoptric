/**
 * Easing functions for procedural and keyframe animations.
 */
export const Easing = {
  linear: (t) => t,
  easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
};

/**
 * Reusable numeric animation track supporting loop and ping-pong playback.
 */
export class AnimationTrack {
  /**
   * @param {object} options
   * @param {number} options.duration - Duration in seconds.
   * @param {number} [options.from=0]
   * @param {number} [options.to=1]
   * @param {(t: number) => number} [options.easing=Easing.linear]
   * @param {'loop'|'pingpong'|'once'} [options.mode='loop']
   * @param {number} [options.phase=0] - Initial normalized offset [0..1].
   */
  constructor({
    duration,
    from = 0,
    to = 1,
    easing = Easing.linear,
    mode = 'loop',
    phase = 0,
  }) {
    this.duration = Math.max(0.001, duration);
    this.from = from;
    this.to = to;
    this.easing = easing;
    this.mode = mode;
    this.elapsed = phase * this.duration;
    this.finished = false;
  }

  update(dt) {
    if (this.finished) return;
    this.elapsed += dt;

    if (this.mode === 'once' && this.elapsed >= this.duration) {
      this.elapsed = this.duration;
      this.finished = true;
    }
  }

  getValue() {
    let t = this.elapsed / this.duration;

    if (this.mode === 'loop') {
      t = t % 1;
    } else if (this.mode === 'pingpong') {
      const cycle = t % 2;
      t = cycle <= 1 ? cycle : 2 - cycle;
    } else {
      t = Math.min(1, Math.max(0, t));
    }

    const eased = this.easing(t);
    return this.from + (this.to - this.from) * eased;
  }
}

/**
 * Coordinates all registered animators in the game.
 */
export class AnimationSystem {
  constructor() {
    this.animators = new Set();
  }

  register(animator) {
    this.animators.add(animator);
  }

  unregister(animator) {
    this.animators.delete(animator);
  }

  update(dt) {
    for (const animator of this.animators) {
      animator.update(dt);
    }
  }
}

/**
 * Animated catoptric prism crystal placed on quarry platforms.
 * Demonstrates the animation system with bobbing, rotation, and light pulse.
 */
export class CatoptricPrism {
  /**
   * @param {object} options
   * @param {number} options.x
   * @param {number} options.y
   * @param {number} [options.size=16]
   * @param {string} [options.color='#6ee7f9']
   * @param {number} [options.phase=0]
   */
  constructor({ x, y, size = 16, color = '#6ee7f9', phase = 0 }) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.size = size;
    this.color = color;

    this.bobTrack = new AnimationTrack({
      duration: 2.2,
      from: -6,
      to: 6,
      easing: Easing.easeInOutSine,
      mode: 'pingpong',
      phase,
    });

    this.pulseTrack = new AnimationTrack({
      duration: 1.6,
      from: 0.45,
      to: 1,
      easing: Easing.easeInOutQuad,
      mode: 'pingpong',
      phase: phase * 0.5,
    });

    this.spinTrack = new AnimationTrack({
      duration: 6,
      from: 0,
      to: Math.PI * 2,
      easing: Easing.linear,
      mode: 'loop',
      phase,
    });
  }

  update(dt) {
    this.bobTrack.update(dt);
    this.pulseTrack.update(dt);
    this.spinTrack.update(dt);

    this.y = this.baseY + this.bobTrack.getValue();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const pulse = this.pulseTrack.getValue();
    const angle = this.spinTrack.getValue();
    const r = this.size;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer catoptric aura
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4);
    glow.addColorStop(0, `rgba(110, 231, 249, ${0.35 * pulse})`);
    glow.addColorStop(0.55, `rgba(157, 124, 255, ${0.14 * pulse})`);
    glow.addColorStop(1, 'rgba(110, 231, 249, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting light glint ring
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = `rgba(110, 231, 249, ${0.28 * pulse})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.45, r * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Faceted obsidian-prism diamond core
    const swayWidth = r * (0.58 + 0.16 * Math.cos(angle * 2));
    ctx.fillStyle = '#151b2b';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(swayWidth, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-swayWidth, 0);
    ctx.closePath();
    ctx.fill();

    // Specular left facet
    ctx.fillStyle = `rgba(110, 231, 249, ${0.32 * pulse})`;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.lineTo(-swayWidth, 0);
    ctx.closePath();
    ctx.fill();

    // Crisp rim highlight
    ctx.strokeStyle = this.color;
    ctx.globalAlpha = 0.75 * pulse;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(swayWidth, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-swayWidth, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }
}
