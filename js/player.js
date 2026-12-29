import { CONFIG } from './config.js';

/**
 * Playable character with fixed-timestep platformer physics,
 * collision against quarry surfaces, and procedural obsidian-cloak animation.
 */
export class Player {
  /**
   * @param {import('./input.js').InputManager} input
   * @param {import('./environment.js').QuarryEnvironment} environment
   */
  constructor(input, environment) {
    this.input = input;
    this.environment = environment;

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
    this.animTime = 0;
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
   * Fixed-timestep physics and surface collision.
   * @param {number} dt
   */
  fixedUpdate(dt) {
    const p = CONFIG.PLAYER;
    this.prevX = this.x;
    this.prevY = this.y;

    // Horizontal movement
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
      // Gentle air drag
      this.vx *= Math.max(0, 1 - 1.5 * dt);
    }

    // Coyote time & jump
    if (this.onGround) {
      this.coyoteTimer = p.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.input.wasJustPressed('jump') && this.coyoteTimer > 0) {
      this.vy = p.JUMP_VELOCITY;
      this.onGround = false;
      this.coyoteTimer = 0;
    }

    // Gravity
    this.vy = Math.min(p.MAX_FALL_SPEED, this.vy + p.GRAVITY * dt);

    const surfaces = this.environment.getSurfaces();

    // Move X & resolve solid X collisions (ground + platform blocks)
    this.x += this.vx * dt;
    this.x = Math.max(0, Math.min(CONFIG.WORLD_WIDTH - this.width, this.x));

    for (const s of surfaces) {
      if (s.kind === 'ledge') continue;
      if (this._overlaps(this.x, this.y, this.width, this.height, s)) {
        if (this.vx > 0) {
          this.x = s.x - this.width;
          this.vx = 0;
        } else if (this.vx < 0) {
          this.x = s.x + s.width;
          this.vx = 0;
        }
      }
    }

    // Move Y & resolve Y collisions (ledges act as one-way top surfaces)
    const previousBottom = this.y + this.height;
    this.y += this.vy * dt;
    this.onGround = false;

    for (const s of surfaces) {
      if (!this._overlaps(this.x, this.y, this.width, this.height, s)) continue;

      if (s.kind === 'ledge') {
        if (this.vy >= 0 && previousBottom <= s.y + 6) {
          this.y = s.y - this.height;
          this.vy = 0;
          this.onGround = true;
        }
      } else if (this.vy > 0) {
        this.y = s.y - this.height;
        this.vy = 0;
        this.onGround = true;
      } else if (this.vy < 0) {
        this.y = s.y + s.height;
        this.vy = 0;
      }
    }

    // Respawn if fallen into the magma fissure
    if (this.y > CONFIG.WORLD_HEIGHT + 40) {
      this.respawn();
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
    const bob = isMoving && this.onGround ? Math.abs(Math.cos(this.animTime * 16)) * -2 : Math.sin(this.animTime * 3) * 1;
    const stretchY = this.onGround ? 1 : this.vy < 0 ? 1.07 : 0.95;
    const stretchX = 1 / stretchY;

    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.scale(this.facing * stretchX, stretchY);

    // Subtle shadow on ground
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

    // Specular cloak rim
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

    // Glowing cyan visor facing direction
    ctx.fillStyle = '#6ee7f9';
    ctx.fillRect(2, -36, 6, 3);

    ctx.restore();
  }

  _overlaps(x, y, w, h, rect) {
    return x < rect.x + rect.width && x + w > rect.x && y < rect.y + rect.height && y + h > rect.y;
  }
}
