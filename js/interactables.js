/**
 * Interactive catoptric game objects in the quarry:
 * - MirrorPedestal: rotates through reflection angles and projects a light beam.
 * - ResonanceShrine: toggles energized catoptric state when activated.
 */
export class InteractableManager {
  constructor() {
    this.time = 0;
    this.activeTarget = null;

    this.objects = [
      {
        id: 'mirror-west',
        kind: 'mirror',
        x: 340,
        y: 630,
        interactRadius: 56,
        angles: [-Math.PI / 4, -Math.PI / 2, -Math.PI * 0.72],
        angleIndex: 0,
        label: '[E] Rotate Mirror',
      },
      {
        id: 'mirror-east',
        kind: 'mirror',
        x: 920,
        y: 610,
        interactRadius: 56,
        angles: [-Math.PI * 0.75, -Math.PI / 2, -Math.PI / 4],
        angleIndex: 0,
        label: '[E] Rotate Mirror',
      },
      {
        id: 'shrine-apex',
        kind: 'shrine',
        x: 640,
        y: 215,
        interactRadius: 62,
        activated: false,
        label: '[E] Attune Shrine',
      },
    ];
  }

  isApexShrineActivated() {
    const shrine = this.objects.find((obj) => obj.id === 'shrine-apex');
    return Boolean(shrine && shrine.activated);
  }

  reset() {
    for (const obj of this.objects) {
      if (obj.kind === 'mirror') obj.angleIndex = 0;
      if (obj.kind === 'shrine') obj.activated = false;
    }
  }

  /**
   * Check proximity to player and handle interaction key press.
   * @param {number} dt
   * @param {{ cx: number, cy: number }} playerBounds
   * @param {import('./input.js').InputManager} input
   */
  update(dt, playerBounds, input) {
    this.time += dt;
    this.activeTarget = null;

    if (!playerBounds) return;

    let closestDistSq = Infinity;
    for (const obj of this.objects) {
      const dx = playerBounds.cx - obj.x;
      const dy = playerBounds.cy - (obj.y - 24);
      const distSq = dx * dx + dy * dy;
      if (distSq <= obj.interactRadius * obj.interactRadius && distSq < closestDistSq) {
        closestDistSq = distSq;
        this.activeTarget = obj;
      }
    }

    if (this.activeTarget && input.wasJustPressed('interact')) {
      if (this.activeTarget.kind === 'mirror') {
        this.activeTarget.angleIndex =
          (this.activeTarget.angleIndex + 1) % this.activeTarget.angles.length;
      } else if (this.activeTarget.kind === 'shrine') {
        this.activeTarget.activated = !this.activeTarget.activated;
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const obj of this.objects) {
      if (obj.kind === 'mirror') {
        this._renderMirror(ctx, obj, obj === this.activeTarget);
      } else if (obj.kind === 'shrine') {
        this._renderShrine(ctx, obj, obj === this.activeTarget);
      }
    }

    if (this.activeTarget) {
      this._renderPrompt(ctx, this.activeTarget);
    }
  }

  _renderMirror(ctx, mirror, isHighlighted) {
    const angle = mirror.angles[mirror.angleIndex];
    const pivotY = mirror.y - 30;

    ctx.save();

    // Projected catoptric light beam
    const beamLen = 280;
    const endX = mirror.x + Math.cos(angle) * beamLen;
    const endY = pivotY + Math.sin(angle) * beamLen;

    const beamGrad = ctx.createLinearGradient(mirror.x, pivotY, endX, endY);
    beamGrad.addColorStop(0, 'rgba(110, 231, 249, 0.42)');
    beamGrad.addColorStop(1, 'rgba(110, 231, 249, 0)');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mirror.x, pivotY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Obsidian pedestal base
    ctx.fillStyle = '#181e2e';
    ctx.beginPath();
    ctx.moveTo(mirror.x - 14, mirror.y);
    ctx.lineTo(mirror.x + 14, mirror.y);
    ctx.lineTo(mirror.x + 9, mirror.y - 22);
    ctx.lineTo(mirror.x - 9, mirror.y - 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isHighlighted ? '#6ee7f9' : 'rgba(110, 231, 249, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Rotating mirror plate
    ctx.translate(mirror.x, pivotY);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = '#6ee7f9';
    ctx.fillRect(-15, -3, 30, 6);
    ctx.fillStyle = '#0d111c';
    ctx.fillRect(-13, 0, 26, 3);

    ctx.restore();
  }

  _renderShrine(ctx, shrine, isHighlighted) {
    const pulse = 0.7 + 0.3 * Math.sin(this.time * 3.2);
    const activeColor = shrine.activated ? '#9d7cff' : '#6ee7f9';

    ctx.save();
    ctx.translate(shrine.x, shrine.y);

    // Shrine base
    ctx.fillStyle = '#161b29';
    ctx.fillRect(-20, -14, 40, 14);
    ctx.strokeStyle = isHighlighted || shrine.activated ? activeColor : 'rgba(110, 231, 249, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-20, -14, 40, 14);

    // Obelisk arch / crystal
    ctx.fillStyle = shrine.activated
      ? `rgba(157, 124, 255, ${0.85 * pulse})`
      : 'rgba(110, 231, 249, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, -54);
    ctx.lineTo(11, -30);
    ctx.lineTo(0, -16);
    ctx.lineTo(-11, -30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = activeColor;
    ctx.stroke();

    if (shrine.activated) {
      const aura = ctx.createRadialGradient(0, -34, 4, 0, -34, 52);
      aura.addColorStop(0, `rgba(157, 124, 255, ${0.4 * pulse})`);
      aura.addColorStop(1, 'rgba(157, 124, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -34, 52, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _renderPrompt(ctx, obj) {
    const label =
      obj.kind === 'shrine' && obj.activated ? '[E] Deactivate Shrine' : obj.label;
    const y = obj.y - 68;

    ctx.save();
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const textWidth = ctx.measureText(label).width;
    const boxW = textWidth + 16;

    ctx.fillStyle = 'rgba(8, 9, 12, 0.8)';
    ctx.fillRect(obj.x - boxW / 2, y - 11, boxW, 22);
    ctx.strokeStyle = 'rgba(110, 231, 249, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(obj.x - boxW / 2 + 0.5, y - 10.5, boxW - 1, 21);

    ctx.fillStyle = '#e6e9f0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, obj.x, y);
    ctx.restore();
  }
}
