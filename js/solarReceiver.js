import { Vec2, intersectRayCircle } from './optics.js';

/**
 * Solar Receiver with beam detection, charge accumulation,
 * and activation state + visual feedback.
 */
export class SolarReceiver {
  /**
   * @param {object} options
   * @param {number} options.x
   * @param {number} options.y - Base platform Y coordinate.
   * @param {number} [options.coreY] - Optical collector center Y.
   * @param {number} [options.radius=24]
   * @param {number} [options.chargeTime=1.1] - Seconds of beam lock to activate.
   * @param {() => void} [options.onActivate]
   */
  constructor({
    x,
    y,
    coreY = y - 50,
    radius = 24,
    chargeTime = 1.1,
    onActivate = null,
  }) {
    this.x = x;
    this.y = y;
    this.coreY = coreY;
    this.radius = radius;
    this.chargeTime = chargeTime;
    this.onActivate = onActivate;

    this.time = 0;
    this.isReceivingBeam = false;
    this.charge = 0; // 0..1
    this.isActivated = false;
    this.activationPulse = 0; // Expanding shockwave timer (0..1)
    this.lastHitPoint = null;
  }

  /**
   * Reset per-frame beam detection before raytracing.
   */
  beginFrame() {
    this.isReceivingBeam = false;
    this.lastHitPoint = null;
  }

  /**
   * Test whether an optical ray intersects the solar receiver's collector lens.
   * @param {{ x: number, y: number }} origin
   * @param {{ x: number, y: number }} dir
   * @returns {{ t: number, point: { x: number, y: number } } | null}
   */
  detectBeam(origin, dir) {
    const t = intersectRayCircle(origin, dir, this.x, this.coreY, this.radius);
    if (t === null) return null;
    return {
      t,
      point: Vec2.add(origin, Vec2.scale(dir, t)),
    };
  }

  /**
   * Mark that the raytracer locked onto this receiver on the current frame.
   * @param {{ x: number, y: number }} hitPoint
   */
  registerHit(hitPoint) {
    this.isReceivingBeam = true;
    this.lastHitPoint = hitPoint;
  }

  /**
   * Update charge accumulation, decay, and activation logic.
   * @param {number} dt
   */
  update(dt) {
    this.time += dt;

    if (this.isReceivingBeam) {
      this.charge = Math.min(1, this.charge + dt / this.chargeTime);
      if (this.charge >= 1 && !this.isActivated) {
        this.isActivated = true;
        this.activationPulse = 1;
        if (this.onActivate) {
          this.onActivate();
        }
      }
    } else if (!this.isActivated) {
      this.charge = Math.max(0, this.charge - dt * 0.55);
    }

    if (this.activationPulse > 0) {
      this.activationPulse = Math.max(0, this.activationPulse - dt * 1.1);
    }
  }

  /**
   * Render the solar receiver pedestal, collector rings, charge arc, and activation beacon.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, coreY, radius, charge, isActivated } = this;
    const spin = this.time * (1.1 + charge * 3.2);
    const pulse = 0.8 + 0.2 * Math.sin(this.time * 4.5);

    ctx.save();

    // Vertical solar beacon pillar when activated
    if (isActivated) {
      const beaconGrad = ctx.createLinearGradient(x, coreY, x, 0);
      beaconGrad.addColorStop(0, `rgba(255, 226, 168, ${0.42 * pulse})`);
      beaconGrad.addColorStop(0.5, `rgba(110, 231, 249, ${0.22 * pulse})`);
      beaconGrad.addColorStop(1, 'rgba(157, 124, 255, 0)');
      ctx.fillStyle = beaconGrad;
      ctx.fillRect(x - 14, 0, 28, coreY);
    }

    // Obsidian receiver plinth
    ctx.fillStyle = '#151a29';
    ctx.beginPath();
    ctx.moveTo(x - 28, y);
    ctx.lineTo(x + 28, y);
    ctx.lineTo(x + 18, y - 24);
    ctx.lineTo(x - 18, y - 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isActivated
      ? '#ffb347'
      : charge > 0.05
        ? '#9d7cff'
        : 'rgba(110, 231, 249, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.translate(x, coreY);

    // Ambient energy aura
    if (charge > 0.02 || isActivated) {
      const intensity = isActivated ? 1 : charge;
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 3.2);
      aura.addColorStop(0, `rgba(255, 240, 200, ${0.48 * intensity})`);
      aura.addColorStop(0.38, `rgba(110, 231, 249, ${0.35 * intensity})`);
      aura.addColorStop(0.72, `rgba(157, 124, 255, ${0.2 * intensity})`);
      aura.addColorStop(1, 'rgba(157, 124, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Activation expanding shockwave ring
    if (this.activationPulse > 0) {
      const waveR = radius + (1 - this.activationPulse) * 95;
      ctx.strokeStyle = `rgba(255, 226, 168, ${this.activationPulse * 0.85})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Charge progress arc around collector
    if (charge > 0.01) {
      ctx.strokeStyle = isActivated ? '#ffb347' : '#6ee7f9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
      ctx.stroke();
    }

    // Outer vitric hexagon frame
    ctx.save();
    ctx.rotate(spin);
    ctx.strokeStyle = isActivated
      ? '#ffb347'
      : charge > 0.2
        ? '#6ee7f9'
        : 'rgba(110, 231, 249, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * radius;
      const py = Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating prism ring
    ctx.save();
    ctx.rotate(-spin * 1.4);
    ctx.strokeStyle = isActivated ? '#ffe2a8' : 'rgba(157, 124, 255, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-radius * 0.52, -radius * 0.52, radius * 1.04, radius * 1.04);
    ctx.restore();

    // Central solar crystal core
    ctx.fillStyle = isActivated
      ? '#fff6d6'
      : charge > 0.2
        ? '#ffffff'
        : 'rgba(110, 231, 249, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, 5 + charge * 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
