import { CONFIG } from './config.js';
import { overlapsCircleAABB } from './physics.js';

const TOKEN_GRAVITY = 780;

/**
 * Lightweight collectible light-shard tokens scattered across quarry platforms and ledges.
 * Tokens resting on unguarded ledges are pushed off by periodic wind gusts.
 */
export class TokenManager {
  constructor() {
    this.time = 0;
    this.radius = 9;

    this.initialSpawns = [];
    this.tokens = [];
  }

  loadLevel(spawns) {
    this.initialSpawns = spawns.map((s) => ({ ...s }));
    this.reset();
  }

  reset() {
    this.tokens = this.initialSpawns.map((s) => ({
      ...s,
      spawnX: s.x,
      spawnY: s.y,
      vx: 0,
      vy: 0,
      onGround: false,
      onUnguardedLedge: false,
      collected: false,
    }));
  }

  get totalCount() {
    return this.tokens.length;
  }

  get collectedCount() {
    let count = 0;
    for (const token of this.tokens) {
      if (token.collected) count += 1;
    }
    return count;
  }

  /**
   * Update token wind-gust physics, ledge support, and player pickup collisions.
   * @param {number} dt
   * @param {{ x: number, y: number, width: number, height: number }} [playerBounds]
   * @param {Array<{ x: number, y: number, width: number, height: number, kind?: string }>} [surfaces]
   * @param {number} [windForce=0]
   */
  update(dt, playerBounds, surfaces = [], windForce = 0) {
    this.time += dt;

    for (const token of this.tokens) {
      if (token.collected) continue;

      // Apply wind force to tokens on unguarded ledges or airborne
      if (windForce !== 0 && (token.onUnguardedLedge || !token.onGround)) {
        token.vx += windForce * dt;
      } else if (token.onGround) {
        token.vx *= Math.max(0, 1 - 6 * dt);
      }

      // Clamp horizontal drift speed
      token.vx = Math.max(-160, Math.min(160, token.vx));

      const hoverOffset = 28; // Tokens float slightly above their supporting ledge
      const prevBottom = token.y + hoverOffset;

      token.x += token.vx * dt;
      token.vy += TOKEN_GRAVITY * dt;
      token.y += token.vy * dt;

      token.onGround = false;
      token.onUnguardedLedge = false;

      // Resolve landing on quarry platforms & ledges
      for (const s of surfaces) {
        if (token.x < s.x || token.x > s.x + s.width) continue;
        const currBottom = token.y + hoverOffset;
        if (token.vy >= 0 && prevBottom <= s.y + 8 && currBottom >= s.y) {
          token.y = s.y - hoverOffset;
          token.vy = 0;
          token.onGround = true;
          token.onUnguardedLedge = s.kind === 'ledge' || s.kind === 'platform';
          break;
        }
      }

      // Respawn token to its original ledge if blown into the magma fissure or off-screen
      if (
        token.y > CONFIG.WORLD_HEIGHT + 30 ||
        token.x < -30 ||
        token.x > CONFIG.WORLD_WIDTH + 30
      ) {
        token.x = token.spawnX;
        token.y = token.spawnY;
        token.vx = 0;
        token.vy = 0;
        token.onGround = false;
      }

      // Player sprite collision pickup
      if (playerBounds) {
        const circle = { x: token.x, y: token.y, radius: this.radius + 6 };
        if (overlapsCircleAABB(circle, playerBounds)) {
          token.collected = true;
        }
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const token of this.tokens) {
      if (token.collected) continue;

      const bobY = token.y + Math.sin(this.time * 3.5 + token.phase) * 4;
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 5 + token.phase);

      ctx.save();
      ctx.translate(token.x, bobY);

      ctx.fillStyle = `rgba(110, 231, 249, ${0.2 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(110, 231, 249, ${0.9 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(0, -this.radius);
      ctx.lineTo(this.radius * 0.65, 0);
      ctx.lineTo(0, this.radius);
      ctx.lineTo(-this.radius * 0.65, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
}
