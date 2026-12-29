import { CONFIG } from './config.js';
import { QuarryEnvironment } from './environment.js';

/**
 * Core game controller responsible for canvas initialization,
 * HiDPI scaling, and the main requestAnimationFrame loop.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Failed to acquire 2D rendering context.');
    }

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.isRunning = false;
    this.lastTimestamp = 0;
    this._rafId = null;

    this.environment = new QuarryEnvironment();

    this._handleResize = this.resize.bind(this);
    this._loop = this.loop.bind(this);
  }

  /**
   * Initialize canvas dimensions, event listeners, and start the game loop.
   */
  init() {
    this.resize();
    window.addEventListener('resize', this._handleResize);
    this.start();
  }

  /**
   * Resize the canvas backing store to match its CSS size and devicePixelRatio.
   */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Start the animation loop.
   */
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  /**
   * Stop the animation loop and clean up listeners.
   */
  destroy() {
    this.isRunning = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('resize', this._handleResize);
  }

  /**
   * Main frame callback.
   * @param {number} timestamp
   */
  loop(timestamp) {
    if (!this.isRunning) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(rawDt, CONFIG.MAX_DELTA_TIME);

    this.update(dt);
    this.render();

    this._rafId = requestAnimationFrame(this._loop);
  }

  /**
   * Update game state.
   * @param {number} dt - Delta time in seconds.
   */
  update(dt) {
    this.environment.update(dt);
  }

  /**
   * Render the current frame to the canvas, fitting the logical quarry world.
   */
  render() {
    const { ctx, width, height } = this;

    // Clear full viewport
    ctx.fillStyle = CONFIG.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, width, height);

    // Compute aspect-preserving scale to fit 1280x720 world cleanly
    const scale = Math.min(width / CONFIG.WORLD_WIDTH, height / CONFIG.WORLD_HEIGHT);
    const offsetX = (width - CONFIG.WORLD_WIDTH * scale) / 2;
    const offsetY = (height - CONFIG.WORLD_HEIGHT * scale) / 2;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Clip to world bounds and render volcanic glass quarry
    ctx.beginPath();
    ctx.rect(0, 0, CONFIG.WORLD_WIDTH, CONFIG.WORLD_HEIGHT);
    ctx.clip();

    this.environment.render(ctx);
    ctx.restore();
  }
}
