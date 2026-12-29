import { overlapsAABB } from './physics.js';

/**
 * Shattering volcanic-glass cleavage planes with warning animations,
 * fracture timing, shard particles, and hazard detection.
 */
export class CleavagePlaneManager {
  constructor() {
    this.time = 0;

    this.definitions = [
      {
        id: 'cleavage-chasm',
        x: 525,
        y: 625,
        width: 130,
        height: 16,
        warningDuration: 0.95,
        shatterDuration: 0.3,
        respawnDuration: 2.8,
      },
      {
        id: 'cleavage-west',
        x: 355,
        y: 425,
        width: 110,
        height: 16,
        warningDuration: 0.85,
        shatterDuration: 0.3,
        respawnDuration: 2.6,
      },
      {
        id: 'cleavage-east',
        x: 965,
        y: 375,
        width: 120,
        height: 16,
        warningDuration: 0.85,
        shatterDuration: 0.3,
        respawnDuration: 2.6,
      },
    ];

    this.planes = [];
    this.shards = [];
    this.reset();
  }

  reset() {
    this.planes = this.definitions.map((def) => ({
      ...def,
      state: 'intact', // 'intact' | 'warning' | 'shattering' | 'broken'
      stateTimer: 0,
      shakeOffset: 0,
    }));
    this.shards = [];
  }

  /**
   * Return active solid/one-way surfaces and active shatter hazard zones.
   */
  getColliders() {
    const colliders = [];
    for (const p of this.planes) {
      if (p.state === 'intact' || p.state === 'warning') {
        colliders.push({
          id: p.id,
          x: p.x,
          y: p.y,
          width: p.width,
          height: p.height,
          kind: 'oneway',
        });
      } else if (p.state === 'shattering') {
        colliders.push({
          id: `${p.id}-hazard`,
          x: p.x + 4,
          y: p.y - 8,
          width: p.width - 8,
          height: p.height + 14,
          kind: 'hazard',
        });
      }
    }
    return colliders;
  }

  /**
   * Update cleavage plane state machine, player contact triggers, and flying shards.
   * @param {number} dt
   * @param {{ x: number, y: number, width: number, height: number }} [playerBounds]
   * @param {boolean} [playerOnGround=false]
   */
  update(dt, playerBounds, playerOnGround = false) {
    this.time += dt;

    for (const p of this.planes) {
      p.shakeOffset = 0;

      if (p.state === 'intact') {
        // Trigger warning when player stands on the cleavage plane
        if (playerBounds && playerOnGround) {
          const footProbe = {
            x: playerBounds.x + 2,
            y: playerBounds.y + playerBounds.height - 2,
            width: playerBounds.width - 4,
            height: 6,
          };
          if (overlapsAABB(footProbe, p)) {
            p.state = 'warning';
            p.stateTimer = 0;
          }
        }
      } else if (p.state === 'warning') {
        p.stateTimer += dt;
        const progress = Math.min(1, p.stateTimer / p.warningDuration);
        p.shakeOffset = Math.sin(this.time * 58) * (1.2 + progress * 2.8);

        if (p.stateTimer >= p.warningDuration) {
          p.state = 'shattering';
          p.stateTimer = 0;
          this._spawnShards(p);
        }
      } else if (p.state === 'shattering') {
        p.stateTimer += dt;
        if (p.stateTimer >= p.shatterDuration) {
          p.state = 'broken';
          p.stateTimer = 0;
        }
      } else if (p.state === 'broken') {
        p.stateTimer += dt;
        if (p.stateTimer >= p.respawnDuration) {
          p.state = 'intact';
          p.stateTimer = 0;
        }
      }
    }

    // Update flying volcanic glass shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.x += s.vx * dt;
      s.vy += 680 * dt;
      s.y += s.vy * dt;
      s.rot += s.vRot * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.shards.splice(i, 1);
      }
    }
  }

  _spawnShards(plane) {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const frac = (i + 0.5) / count;
      this.shards.push({
        x: plane.x + plane.width * frac,
        y: plane.y + plane.height * 0.5,
        vx: (frac - 0.5) * 140 + ((i % 3) - 1) * 35,
        vy: -90 - (i % 4) * 38,
        size: 4 + (i % 3) * 2.5,
        rot: i * 0.6,
        vRot: ((i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 2)),
        life: 0.75 + (i % 3) * 0.15,
        maxLife: 0.9,
      });
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const p of this.planes) {
      if (p.state === 'broken') {
        this._renderReformingOutline(ctx, p);
      } else if (p.state === 'shattering') {
        this._renderShatterFlash(ctx, p);
      } else {
        this._renderCleavageSlab(ctx, p);
      }
    }

    // Render flying volcanic glass shards
    for (const s of this.shards) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = `rgba(30, 38, 58, ${alpha})`;
      ctx.strokeStyle = `rgba(255, 145, 77, ${alpha * 0.9})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.7, 0);
      ctx.lineTo(0, s.size * 0.6);
      ctx.lineTo(-s.size * 0.6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  _renderCleavageSlab(ctx, p) {
    const isWarning = p.state === 'warning';
    const warnProgress = isWarning ? Math.min(1, p.stateTimer / p.warningDuration) : 0;
    const drawX = p.x + p.shakeOffset;
    const drawY = p.y;

    ctx.save();

    // Crystalline volcanic glass slab
    ctx.fillStyle = isWarning ? '#261724' : '#182136';
    ctx.beginPath();
    ctx.moveTo(drawX, drawY);
    ctx.lineTo(drawX + p.width, drawY);
    ctx.lineTo(drawX + p.width - 8, drawY + p.height);
    ctx.lineTo(drawX + 8, drawY + p.height);
    ctx.closePath();
    ctx.fill();

    // Internal cleavage fracture lines
    ctx.strokeStyle = isWarning
      ? `rgba(255, 110, 56, ${0.45 + 0.55 * warnProgress})`
      : 'rgba(110, 231, 249, 0.25)';
    ctx.lineWidth = isWarning ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(drawX + p.width * 0.22, drawY);
    ctx.lineTo(drawX + p.width * 0.3, drawY + p.height);
    ctx.moveTo(drawX + p.width * 0.52, drawY);
    ctx.lineTo(drawX + p.width * 0.45, drawY + p.height);
    ctx.moveTo(drawX + p.width * 0.78, drawY);
    ctx.lineTo(drawX + p.width * 0.84, drawY + p.height);
    ctx.stroke();

    // Top specular edge (shifts from cyan to pulsing amber-red during warning)
    const flash = isWarning ? 0.5 + 0.5 * Math.sin(this.time * 28) : 1;
    ctx.fillStyle = isWarning
      ? `rgba(255, 120, 60, ${0.65 + 0.35 * flash})`
      : 'rgba(110, 231, 249, 0.7)';
    ctx.fillRect(drawX, drawY, p.width, 2);

    ctx.restore();
  }

  _renderShatterFlash(ctx, p) {
    const t = Math.min(1, p.stateTimer / p.shatterDuration);
    const alpha = 1 - t;

    ctx.save();
    ctx.fillStyle = `rgba(255, 95, 45, ${0.35 * alpha})`;
    ctx.fillRect(p.x, p.y - 6, p.width, p.height + 12);
    ctx.strokeStyle = `rgba(255, 210, 140, ${0.85 * alpha})`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x + 0.5, p.y - 5.5, p.width - 1, p.height + 11);
    ctx.restore();
  }

  _renderReformingOutline(ctx, p) {
    const progress = Math.min(1, p.stateTimer / p.respawnDuration);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = `rgba(110, 231, 249, ${0.12 + 0.32 * progress})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.width - 1, p.height - 1);
    ctx.restore();
  }
}
