import { CONFIG } from './config.js';

/**
 * Fixed-timestep + variable-render game loop using requestAnimationFrame.
 */
export class GameLoop {
  /**
   * @param {object} handlers
   * @param {(dt: number) => void} handlers.onFixedUpdate
   * @param {(dt: number) => void} handlers.onUpdate
   * @param {(alpha: number) => void} handlers.onRender
   */
  constructor({ onFixedUpdate, onUpdate, onRender }) {
    this.onFixedUpdate = onFixedUpdate;
    this.onUpdate = onUpdate;
    this.onRender = onRender;

    this.fixedStep = CONFIG.FIXED_TIMESTEP;
    this.maxDelta = CONFIG.MAX_DELTA_TIME;

    this.isRunning = false;
    this.isPaused = false;
    this.accumulator = 0;
    this.lastTimestamp = 0;
    this._rafId = null;

    // Frame rate telemetry
    this.fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.isPaused = false;
    this.accumulator = 0;
    this.lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.isRunning = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    if (!this.isRunning) return;
    this.isPaused = false;
    this.lastTimestamp = performance.now();
    this.accumulator = 0;
  }

  /**
   * @param {number} timestamp
   */
  _tick(timestamp) {
    if (!this.isRunning) return;

    const rawDt = Math.max(0, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    // Update FPS counter once per 0.5s
    this._frameCount += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    if (!this.isPaused) {
      const dt = Math.min(rawDt, this.maxDelta);
      this.accumulator += dt;

      while (this.accumulator >= this.fixedStep) {
        this.onFixedUpdate(this.fixedStep);
        this.accumulator -= this.fixedStep;
      }

      this.onUpdate(dt);
    }

    const alpha = this.accumulator / this.fixedStep;
    this.onRender(alpha);

    this._rafId = requestAnimationFrame(this._tick);
  }
}
