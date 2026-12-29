import { GameLoop } from './loop.js';
import { UpdateSystem } from './updateSystem.js';
import { RenderSystem } from './renderSystem.js';
import { AnimationSystem, CatoptricPrism } from './animation.js';
import { QuarryEnvironment } from './environment.js';

/**
 * Core game orchestrator wiring the loop, update system,
 * rendering system, animation system, and quarry environment.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;

    this.updateSystem = new UpdateSystem();
    this.renderSystem = new RenderSystem(canvas);
    this.animationSystem = new AnimationSystem();
    this.environment = new QuarryEnvironment();

    // Animated catoptric prism beacons placed across quarry platforms
    this.prisms = [
      new CatoptricPrism({ x: 245, y: 452, size: 14, phase: 0 }),
      new CatoptricPrism({ x: 590, y: 515, size: 15, phase: 0.35 }),
      new CatoptricPrism({ x: 875, y: 425, size: 14, phase: 0.7 }),
      new CatoptricPrism({ x: 640, y: 172, size: 18, phase: 0.15 }),
    ];

    for (const prism of this.prisms) {
      this.animationSystem.register(prism);
    }

    // Register update order
    this.updateSystem.addVariable(this.environment);
    this.updateSystem.addVariable(this.animationSystem);

    // Register render layers in back-to-front order
    this.renderSystem.addLayer(this.environment);
    this.renderSystem.addLayer({
      render: (ctx) => {
        for (const prism of this.prisms) {
          prism.render(ctx);
        }
      },
    });

    this.loop = new GameLoop({
      onFixedUpdate: (dt) => this.updateSystem.fixedUpdate(dt),
      onUpdate: (dt) => this.updateSystem.update(dt),
      onRender: (alpha) =>
        this.renderSystem.render(alpha, {
          fps: this.loop.fps,
          isPaused: this.loop.isPaused,
        }),
    });

    this._handleResize = () => this.renderSystem.resize();
    this._handleVisibility = () => {
      if (document.hidden) {
        this.loop.pause();
      } else {
        this.loop.resume();
      }
    };
  }

  /**
   * Initialize canvas sizing, listeners, and start the game loop.
   */
  init() {
    this.renderSystem.resize();
    window.addEventListener('resize', this._handleResize);
    document.addEventListener('visibilitychange', this._handleVisibility);
    this.loop.start();
  }

  /**
   * Stop the game loop and remove listeners.
   */
  destroy() {
    this.loop.stop();
    window.removeEventListener('resize', this._handleResize);
    document.removeEventListener('visibilitychange', this._handleVisibility);
  }
}
