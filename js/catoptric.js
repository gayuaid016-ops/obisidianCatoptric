import { CONFIG } from './config.js';
import {
  Vec2,
  intersectRayAABB,
  intersectRayParabola,
} from './optics.js';
import { SolarReceiver } from './solarReceiver.js';

const ROTATE_SPEED = 1.65; // radians/sec via keyboard
const TILT_SPEED = 0.9; // radians/sec via keyboard
const MAX_TILT = 0.35; // +/- ~20 deg focal tilt

/**
 * Vitric-Edge Catoptric Assembly & Interactive Parabolic Reflectors.
 * Supports keyboard rotation/tilt (Q/R, T/G, E preset) and mouse drag/wheel aiming.
 */
export class CatoptricAssembly {
  /**
   * @param {import('./environment.js').QuarryEnvironment} environment
   */
  constructor(environment) {
    this.environment = environment;
    this.time = 0;
    this.isAligned = false;
    this.resonance = 0;
    this.activeReflector = null;
    this.hoveredReflector = null;
    this.draggedReflector = null;

    // Primary vitric-edge emitter on the lower-west quarry terrace
    this.emitter = {
      x: 165,
      y: 630,
      pivotY: 602,
      angle: Math.atan2(523 - 602, 545 - 165),
    };

    const calibratedA_to_B = this._computeBisectorNormal(165, 602, 545, 523, 840, 433);
    const calibratedA_to_West = this._computeBisectorNormal(165, 602, 545, 523, 265, 240);
    const calibratedB_to_Center = this._computeBisectorNormal(545, 523, 840, 433, 650, 315);
    const calibratedB_to_Apex = this._computeBisectorNormal(545, 523, 840, 433, 640, 165);

    this.reflectors = [
      {
        id: 'parabolic-a',
        x: 545,
        y: 555,
        pivotY: 523,
        aperture: 24,
        interactRadius: 64,
        presetAngles: [-Math.PI * 0.48, calibratedA_to_B, calibratedA_to_West, -Math.PI * 0.72],
        angleIndex: 0,
        angle: -Math.PI * 0.48,
        tilt: 0,
        hitThisFrame: false,
      },
      {
        id: 'parabolic-b',
        x: 840,
        y: 465,
        pivotY: 433,
        aperture: 24,
        interactRadius: 64,
        presetAngles: [-Math.PI * 0.65, calibratedB_to_Center, calibratedB_to_Apex, -Math.PI * 0.42],
        angleIndex: 0,
        angle: -Math.PI * 0.65,
        tilt: 0,
        hitThisFrame: false,
      },
    ];

    // Multiple Solar Receivers across the quarry terraces & ledges
    this.receivers = [
      new SolarReceiver({
        x: 650,
        y: 365,
        coreY: 315,
        radius: 24,
        chargeTime: 0.95,
      }),
      new SolarReceiver({
        x: 640,
        y: 215,
        coreY: 165,
        radius: 24,
        chargeTime: 0.95,
      }),
      new SolarReceiver({
        x: 265,
        y: 290,
        coreY: 240,
        radius: 22,
        chargeTime: 0.95,
      }),
    ];

    this.beamSegments = [];
    this.impactPoints = [];
  }

  loadLevel(catoptricConfig) {
    this.emitter = { ...catoptricConfig.emitter };
    this.reflectors = catoptricConfig.reflectors.map((r) => ({
      ...r,
      angleIndex: 0,
      angle: r.presetAngles[0],
      tilt: 0,
      hitThisFrame: false,
      lastBounce: null,
    }));
    this.receivers = catoptricConfig.receivers.map((rec) => new SolarReceiver(rec));
    this.beamSegments = [];
    this.impactPoints = [];
    this.isAligned = false;
    this.resonance = 0;
  }

  get activatedReceiverCount() {
    let count = 0;
    for (const receiver of this.receivers) {
      if (receiver.isActivated) count += 1;
    }
    return count;
  }

  get totalReceiverCount() {
    return this.receivers.length;
  }

  get activeChargingReceiver() {
    return this.receivers.find((r) => r.isReceivingBeam) || null;
  }

  /**
   * Return object boundaries for catoptric pedestals and receivers (one-way standable tops).
   */
  getObjectColliders() {
    const colliders = [
      {
        id: 'emitter-plinth',
        x: this.emitter.x - 16,
        y: this.emitter.y - 28,
        width: 32,
        height: 28,
        kind: 'oneway',
      },
    ];

    for (const ref of this.reflectors) {
      colliders.push({
        id: `${ref.id}-plinth`,
        x: ref.x - 14,
        y: ref.pivotY + 6,
        width: 28,
        height: ref.y - (ref.pivotY + 6),
        kind: 'oneway',
      });
    }

    for (let i = 0; i < this.receivers.length; i++) {
      const r = this.receivers[i];
      colliders.push({
        id: `receiver-plinth-${i}`,
        x: r.x - 24,
        y: r.y - 24,
        width: 48,
        height: 24,
        kind: 'oneway',
      });
    }

    return colliders;
  }

  reset() {
    for (const ref of this.reflectors) {
      ref.angleIndex = 0;
      ref.angle = ref.presetAngles[0];
      ref.tilt = 0;
    }
    for (const receiver of this.receivers) {
      receiver.isReceivingBeam = false;
      receiver.charge = 0;
      receiver.isActivated = false;
      receiver.activationPulse = 0;
    }
  }

  _computeBisectorNormal(inX, inY, hitX, hitY, outX, outY) {
    const vInX = inX - hitX;
    const vInY = inY - hitY;
    const lenIn = Math.hypot(vInX, vInY) || 1;

    const vOutX = outX - hitX;
    const vOutY = outY - hitY;
    const lenOut = Math.hypot(vOutX, vOutY) || 1;

    const bx = vInX / lenIn + vOutX / lenOut;
    const by = vInY / lenIn + vOutY / lenOut;
    return Math.atan2(by, bx);
  }

  /**
   * Handle keyboard + mouse rotation and tilt controls, then trace the live optical beam.
   * @param {number} dt
   * @param {{ cx: number, cy: number }} playerBounds
   * @param {import('./input.js').InputManager} input
   */
  update(dt, playerBounds, input) {
    this.time += dt;
    this.activeReflector = null;
    this.hoveredReflector = null;

    // 1. Detect player proximity for keyboard controls
    if (playerBounds) {
      let closestDistSq = Infinity;
      for (const ref of this.reflectors) {
        const dx = playerBounds.cx - ref.x;
        const dy = playerBounds.cy - ref.pivotY;
        const distSq = dx * dx + dy * dy;
        if (distSq <= ref.interactRadius * ref.interactRadius && distSq < closestDistSq) {
          closestDistSq = distSq;
          this.activeReflector = ref;
        }
      }
    }

    // 2. Detect mouse hover & drag for pointer controls
    if (input) {
      const mx = input.mouseWorld.x;
      const my = input.mouseWorld.y;

      for (const ref of this.reflectors) {
        const dx = mx - ref.x;
        const dy = my - ref.pivotY;
        if (dx * dx + dy * dy <= (ref.aperture + 16) ** 2) {
          this.hoveredReflector = ref;
          break;
        }
      }

      if (input.mouseJustPressed && this.hoveredReflector) {
        this.draggedReflector = this.hoveredReflector;
      }
      if (input.mouseJustReleased || !input.mouseDown) {
        this.draggedReflector = null;
      }

      // Mouse drag rotation
      if (this.draggedReflector) {
        const dx = mx - this.draggedReflector.x;
        const dy = my - this.draggedReflector.pivotY;
        if (dx * dx + dy * dy > 16) {
          this.draggedReflector.angle = Math.atan2(dy, dx);
        }
      }

      // Mouse wheel tilt (on dragged, hovered, or nearby reflector)
      const wheelTarget = this.draggedReflector || this.hoveredReflector || this.activeReflector;
      if (wheelTarget && input.wheelDelta !== 0) {
        wheelTarget.tilt = Math.max(
          -MAX_TILT,
          Math.min(MAX_TILT, wheelTarget.tilt - input.wheelDelta * 0.05)
        );
      }

      // Keyboard controls on nearby reflector (or hovered reflector)
      const keyTarget = this.activeReflector || this.hoveredReflector;
      if (keyTarget) {
        if (input.wasJustPressed('interact')) {
          keyTarget.angleIndex = (keyTarget.angleIndex + 1) % keyTarget.presetAngles.length;
          keyTarget.angle = keyTarget.presetAngles[keyTarget.angleIndex];
          keyTarget.tilt = 0;
        }

        const rotDir = (input.isDown('rotateCW') ? 1 : 0) - (input.isDown('rotateCCW') ? 1 : 0);
        if (rotDir !== 0) {
          keyTarget.angle += rotDir * ROTATE_SPEED * dt;
        }

        const tiltDir = (input.isDown('tiltUp') ? 1 : 0) - (input.isDown('tiltDown') ? 1 : 0);
        if (tiltDir !== 0) {
          keyTarget.tilt = Math.max(
            -MAX_TILT,
            Math.min(MAX_TILT, keyTarget.tilt + tiltDir * TILT_SPEED * dt)
          );
        }
      }
    }

    this._traceBeam();
    for (const receiver of this.receivers) {
      receiver.update(dt);
    }

    const targetResonance = this.isAligned ? 1 : 0;
    this.resonance += (targetResonance - this.resonance) * Math.min(1, dt * 5);
  }

  _traceBeam() {
    this.beamSegments = [];
    this.impactPoints = [];
    this.isAligned = false;
    for (const receiver of this.receivers) {
      receiver.beginFrame();
    }

    for (const ref of this.reflectors) {
      ref.hitThisFrame = false;
      ref.lastBounce = null;
    }

    let origin = Vec2.create(this.emitter.x, this.emitter.pivotY);
    let dir = Vec2.fromAngle(this.emitter.angle);

    const surfaces = this.environment.getSurfaces();
    const maxBounces = 6;
    let lastReflectorId = null;

    for (let bounce = 0; bounce < maxBounces; bounce++) {
      let bestT = 1800;
      let hitKind = 'bounds';
      let hitRef = null;
      let hitReceiver = null;
      let hitResult = null;

      const worldHit = intersectRayAABB(origin, dir, {
        x: 0,
        y: 0,
        width: CONFIG.WORLD_WIDTH,
        height: CONFIG.WORLD_HEIGHT,
      });
      if (worldHit && worldHit.t < bestT) {
        bestT = worldHit.t;
        hitKind = 'bounds';
        hitResult = worldHit;
      }

      for (const s of surfaces) {
        if (s.kind === 'ledge') continue;
        const surfaceHit = intersectRayAABB(origin, dir, s);
        if (surfaceHit && surfaceHit.t < bestT) {
          bestT = surfaceHit.t;
          hitKind = 'surface';
          hitResult = surfaceHit;
        }
      }

      for (const receiver of this.receivers) {
        const receiverHit = receiver.detectBeam(origin, dir);
        if (receiverHit && receiverHit.t < bestT) {
          bestT = receiverHit.t;
          hitKind = 'assembly';
          hitReceiver = receiver;
          hitResult = receiverHit;
        }
      }

      for (const ref of this.reflectors) {
        if (ref.id === lastReflectorId) continue;
        const curvature = 0.015 + ref.tilt * 0.02;
        const parabolaHit = intersectRayParabola(origin, dir, {
          x: ref.x,
          y: ref.pivotY,
          angle: ref.angle + ref.tilt * 0.45,
          aperture: ref.aperture,
          curvature: Math.max(0.004, curvature),
        });
        if (parabolaHit && parabolaHit.t < bestT) {
          bestT = parabolaHit.t;
          hitKind = 'reflector';
          hitRef = ref;
          hitResult = parabolaHit;
        }
      }

      const endPoint = hitResult
        ? hitResult.point
        : Vec2.add(origin, Vec2.scale(dir, bestT));

      this.beamSegments.push({
        x1: origin.x,
        y1: origin.y,
        x2: endPoint.x,
        y2: endPoint.y,
      });
      this.impactPoints.push({ x: endPoint.x, y: endPoint.y, kind: hitKind });

      if (hitKind === 'assembly' && hitReceiver && hitResult) {
        this.isAligned = true;
        hitReceiver.registerHit(hitResult.point);
        break;
      }

      if (hitKind === 'reflector' && hitRef && hitResult) {
        hitRef.hitThisFrame = true;
        lastReflectorId = hitRef.id;

        const normal = hitResult.normal;
        const dot = Vec2.dot(dir, normal);

        // Reflect only if incoming ray strikes the concave reflective front face
        if (dot < 0) {
          const incidenceRad = Vec2.incidenceAngle(dir, normal);
          hitRef.lastBounce = {
            point: hitResult.point,
            normal,
            incidenceDeg: Math.round((incidenceRad * 180) / Math.PI),
          };
          dir = Vec2.reflect(dir, normal);
          origin = hitResult.point;
          continue;
        }
      }

      break;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this._renderEmitter(ctx);
    for (const receiver of this.receivers) {
      receiver.render(ctx);
    }
    for (const ref of this.reflectors) {
      const isFocused =
        ref === this.draggedReflector ||
        ref === this.hoveredReflector ||
        ref === this.activeReflector;
      this._renderParabolicReflector(ctx, ref, isFocused);
    }
    this._renderBeams(ctx);

    const promptTarget = this.draggedReflector || this.hoveredReflector || this.activeReflector;
    if (promptTarget) {
      this._renderPrompt(ctx, promptTarget);
    }
  }

  _renderEmitter(ctx) {
    const { x, y, pivotY, angle } = this.emitter;
    const pulse = 0.8 + 0.2 * Math.sin(this.time * 4);

    ctx.save();
    ctx.fillStyle = '#141928';
    ctx.beginPath();
    ctx.moveTo(x - 16, y);
    ctx.lineTo(x + 16, y);
    ctx.lineTo(x + 10, y - 28);
    ctx.lineTo(x - 10, y - 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 231, 249, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.translate(x, pivotY);
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(110, 231, 249, ${0.9 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 7, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.restore();
  }

  _renderParabolicReflector(ctx, ref, isHighlighted) {
    const r = ref.aperture;
    const dishDepth = 10 + ref.tilt * 10; // Tilt visually modulates dish pitch/curvature

    ctx.save();
    // Pedestal mount
    ctx.fillStyle = '#161b2a';
    ctx.beginPath();
    ctx.moveTo(ref.x - 14, ref.y);
    ctx.lineTo(ref.x + 14, ref.y);
    ctx.lineTo(ref.x + 7, ref.pivotY + 6);
    ctx.lineTo(ref.x - 7, ref.pivotY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isHighlighted ? '#6ee7f9' : 'rgba(110, 231, 249, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.translate(ref.x, ref.pivotY);

    // Subtle interactive aim ring when hovered/nearby/dragged
    if (isHighlighted) {
      ctx.strokeStyle = 'rgba(110, 231, 249, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.rotate(ref.angle);

    // Normal aim guide tick when focused
    if (isHighlighted) {
      ctx.strokeStyle = 'rgba(157, 124, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(r + 14, 0);
      ctx.stroke();
    }

    // Outer obsidian backing curve
    ctx.strokeStyle = '#252d45';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -r);
    ctx.quadraticCurveTo(dishDepth, 0, -6, r);
    ctx.stroke();

    // Inner reflective vitric-edge parabolic mirror face
    ctx.strokeStyle = ref.hitThisFrame
      ? '#ffffff'
      : isHighlighted
        ? '#6ee7f9'
        : 'rgba(110, 231, 249, 0.78)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-4, -r + 2);
    ctx.quadraticCurveTo(dishDepth - 1, 0, -4, r - 2);
    ctx.stroke();

    // Focal node indicator
    ctx.fillStyle = ref.hitThisFrame ? '#6ee7f9' : 'rgba(157, 124, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(dishDepth, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderAssembly(ctx) {
    const { x, y, coreY, radius } = this.assembly;
    const res = this.resonance;
    const spin = this.time * (1.2 + res * 3.5);

    ctx.save();
    ctx.fillStyle = '#151a29';
    ctx.beginPath();
    ctx.moveTo(x - 28, y);
    ctx.lineTo(x + 28, y);
    ctx.lineTo(x + 18, y - 24);
    ctx.lineTo(x - 18, y - 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = res > 0.2 ? '#9d7cff' : 'rgba(110, 231, 249, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.translate(x, coreY);

    if (res > 0.02) {
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 3.2);
      aura.addColorStop(0, `rgba(255, 255, 255, ${0.45 * res})`);
      aura.addColorStop(0.35, `rgba(110, 231, 249, ${0.38 * res})`);
      aura.addColorStop(0.7, `rgba(157, 124, 255, ${0.22 * res})`);
      aura.addColorStop(1, 'rgba(157, 124, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.rotate(spin);
    ctx.strokeStyle = res > 0.5 ? '#6ee7f9' : 'rgba(110, 231, 249, 0.45)';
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

    ctx.save();
    ctx.rotate(-spin * 1.4);
    ctx.strokeStyle = res > 0.5 ? '#9d7cff' : 'rgba(157, 124, 255, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-radius * 0.52, -radius * 0.52, radius * 1.04, radius * 1.04);
    ctx.restore();

    ctx.fillStyle = res > 0.5 ? '#ffffff' : 'rgba(110, 231, 249, 0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 5 + res * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderBeams(ctx) {
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 8);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (let i = 0; i < this.beamSegments.length; i++) {
      const seg = this.beamSegments[i];
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 1) continue;

      // 1. Wide atmospheric bloom halo
      ctx.strokeStyle = this.isAligned
        ? `rgba(157, 124, 255, ${0.26 * pulse})`
        : `rgba(110, 231, 249, ${0.18 * pulse})`;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // 2. Mid prismatic dispersion sheath
      const sheathGrad = ctx.createLinearGradient(seg.x1, seg.y1, seg.x2, seg.y2);
      sheathGrad.addColorStop(0, `rgba(110, 231, 249, ${0.55 * pulse})`);
      sheathGrad.addColorStop(1, `rgba(157, 124, 255, ${0.42 * pulse})`);
      ctx.strokeStyle = sheathGrad;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // 3. Razor-sharp white-hot core ray
      ctx.strokeStyle = this.isAligned ? '#ffffff' : 'rgba(230, 252, 255, 0.95)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // 4. Traveling photon wave packets showing ray propagation direction
      const packetSpacing = 90;
      const travelOffset = (this.time * 240) % packetSpacing;
      for (let dist = travelOffset; dist < segLen; dist += packetSpacing) {
        const t = dist / segLen;
        const px = seg.x1 + dx * t;
        const py = seg.y1 + dy * t;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Specular caustic flares at bounce & termination points
    for (const pt of this.impactPoints) {
      const flareR = pt.kind === 'assembly' ? 22 : pt.kind === 'reflector' ? 14 : 10;
      const flareGrad = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, flareR);
      flareGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      flareGrad.addColorStop(0.4, 'rgba(110, 231, 249, 0.55)');
      flareGrad.addColorStop(1, 'rgba(157, 124, 255, 0)');
      ctx.fillStyle = flareGrad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, flareR, 0, Math.PI * 2);
      ctx.fill();

      // Cross-star glint on assembly lock or reflector bounce
      if (pt.kind === 'assembly' || pt.kind === 'reflector') {
        const arm = pt.kind === 'assembly' ? 16 * pulse : 9;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pt.x - arm, pt.y);
        ctx.lineTo(pt.x + arm, pt.y);
        ctx.moveTo(pt.x, pt.y - arm);
        ctx.lineTo(pt.x, pt.y + arm);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _renderPrompt(ctx, ref) {
    const rotDeg = Math.round((ref.angle * 180) / Math.PI);
    const tiltDeg = Math.round((ref.tilt * 180) / Math.PI);
    const bounceInfo = ref.lastBounce ? `  θi=θr=${ref.lastBounce.incidenceDeg}°` : '';
    const label = `ROT ${rotDeg}°  TILT ${tiltDeg}°${bounceInfo}  |  Drag/Q-R  Wheel/T-G  [E] Preset`;
    const y = ref.pivotY - 42;

    ctx.save();
    // Draw exact surface normal vector at bounce point when focused
    if (ref.lastBounce) {
      const { point, normal } = ref.lastBounce;
      ctx.strokeStyle = 'rgba(255, 179, 71, 0.75)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(point.x + normal.x * 34, point.y + normal.y * 34);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const boxW = ctx.measureText(label).width + 16;

    ctx.fillStyle = 'rgba(8, 9, 12, 0.86)';
    ctx.fillRect(ref.x - boxW / 2, y - 11, boxW, 22);
    ctx.strokeStyle = 'rgba(110, 231, 249, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ref.x - boxW / 2 + 0.5, y - 10.5, boxW - 1, 21);

    ctx.fillStyle = '#e6e9f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, ref.x, y);
    ctx.restore();
  }
}
