import { CONFIG } from './config.js';
import {
  clampToWorldBounds,
  resolveHorizontalCollisions,
  resolveVerticalCollisions,
} from './physics.js';

/**
 * Playable character with fixed-timestep movement physics (coyote time,
 * jump buffering, variable jump height) and sprite collision against
 * terrain and interactive object boundaries.
 */
export class Player {
  /**
   * @param {import('./input.js').InputManager} input
   * @param {import('./environment.js').QuarryEnvironment} environment
   * @param {() => Array<{ x: number, y: number, width: number, height: number, kind?: string }>} [getExtraColliders]
   */
  constructor(input, environment, getExtraColliders = null) {
    this.input = input;
    this.environment = environment;
    this.getExtraColliders = getExtraColliders;

    const p = CONFIG.PLAYER;
    this.width = p.WIDTH;
    this.height = p.HEIGHT;

    this.x = p.SPAWN_X;
    this.y = p.SPAWN_Y;
    this.prevX = this.x;
    this.prevY = this.y;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.animTime = 0;
    this.onHazardRespawn = null;
  }

  respawn() {
    this.x = CONFIG.PLAYER.SPAWN_X;
    this.y = CONFIG.PLAYER.SPAWN_Y;
    this.prevX = this.x;
    this.prevY = this.y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      cx: this.x + this.width / 2,
      cy: this.y + this.height / 2,
    };
  }

  /**
   * Fixed-timestep physics and sprite collision resolution.
   * @param {number} dt
   */
  fixedUpdate(dt) {
    const p = CONFIG.PLAYER;
    this.prevX = this.x;
    this.prevY = this.y;

    // Horizontal acceleration & ground friction
    const moveDir = (this.input.isDown('right') ? 1 : 0) - (this.input.isDown('left') ? 1 : 0);
    if (moveDir !== 0) {
      this.facing = moveDir;
      const accel = this.onGround ? p.GROUND_ACCEL : p.AIR_ACCEL;
      this.vx += moveDir * accel * dt;
      if (Math.abs(this.vx) > p.MOVE_SPEED) {
        this.vx = moveDir * p.MOVE_SPEED;
      }
    } else if (this.onGround) {
      const decel = p.GROUND_FRICTION * dt;
      if (Math.abs(this.vx) <= decel) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel;
      }
    } else {
      this.vx *= Math.max(0, 1 - 1.5 * dt);
    }

    // Coyote time & jump buffering
    if (this.onGround) {
      this.coyoteTimer = p.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.input.wasJustPressed('jump')) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = p.JUMP_VELOCITY;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Variable jump height when releasing jump early
    if (!this.input.isDown('jump') && this.vy < -180) {
      this.vy += p.GRAVITY * 1.45 * dt;
    }

    // Gravity
    this.vy = Math.min(p.MAX_FALL_SPEED, this.vy + p.GRAVITY * dt);

    const colliders = this.getExtraColliders
      ? [...this.environment.getColliders(), ...this.getExtraColliders()]
      : this.environment.getColliders();

    // Sub-stepped X & Y collision resolution
    this.x += this.vx * dt;
    clampToWorldBounds(this, CONFIG.WORLD_WIDTH);
    resolveHorizontalCollisions(this, colliders);

    const previousBottom = this.y + this.height;
    this.y += this.vy * dt;
    const { onGround, hitHazard } = resolveVerticalCollisions(this, previousBottom, colliders);
    this.onGround = onGround;

    if (hitHazard || this.y > CONFIG.WORLD_HEIGHT + 40) {
      this.respawn();
      if (this.onHazardRespawn) {
        this.onHazardRespawn(hitHazard);
      }
    }
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.animTime += dt;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} alpha
   */
  render(ctx, alpha) {
    const drawX = this.prevX + (this.x - this.prevX) * alpha;
    const drawY = this.prevY + (this.y - this.prevY) * alpha;
    const cx = drawX + this.width / 2;
    const bottomY = drawY + this.height;

    const isMoving = Math.abs(this.vx) > 20;
    const stride = isMoving && this.onGround ? Math.sin(this.animTime * 16) * 4 : 0;
    const bob =
      isMoving && this.onGround
        ? Math.abs(Math.cos(this.animTime * 16)) * -2
        : Math.sin(this.animTime * 3) * 1;
    const stretchY = this.onGround ? 1 : this.vy < 0 ? 1.07 : 0.95;
    const stretchX = 1 / stretchY;

    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.scale(this.facing * stretchX, stretchY);

    if (this.onGround) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, bob);

    // Legs
    ctx.strokeStyle = '#1f263b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -12);
    ctx.lineTo(-4 - stride, -2);
    ctx.moveTo(4, -12);
    ctx.lineTo(4 + stride, -2);
    ctx.stroke();

    // Obsidian cloak / torso
    ctx.fillStyle = '#141929';
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(-8, -30);
    ctx.lineTo(8, -30);
    ctx.lineTo(10, -10);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(110, 231, 249, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Catoptric chest core
    ctx.fillStyle = '#6ee7f9';
    ctx.beginPath();
    ctx.moveTo(1, -24);
    ctx.lineTo(4, -20);
    ctx.lineTo(1, -16);
    ctx.lineTo(-2, -20);
    ctx.closePath();
    ctx.fill();

    // Hooded head
    ctx.fillStyle = '#1a2033';
    ctx.beginPath();
    ctx.arc(0, -34, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(157, 124, 255, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing cyan visor
    ctx.fillStyle = '#6ee7f9';
    ctx.fillRect(2, -36, 6, 3);

    ctx.restore();
  }
}
