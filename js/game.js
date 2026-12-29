import { GameLoop } from './loop.js';
import { UpdateSystem } from './updateSystem.js';
import { RenderSystem } from './renderSystem.js';
import { AnimationSystem, CatoptricPrism } from './animation.js';
import { QuarryEnvironment } from './environment.js';
import { InputManager } from './input.js';
import { Player } from './player.js';
import { TokenManager } from './tokens.js';
import { InteractableManager } from './interactables.js';
import { CatoptricAssembly } from './catoptric.js';
import { SunbeamSystem } from './sunbeam.js';
import { PuzzleManager } from './puzzle.js';

/**
 * Core game orchestrator wiring the loop, update system,
 * rendering system, animation system, player, tokens, interactables,
 * and the vitric-edge catoptric assembly.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;

    this.renderSystem = new RenderSystem(canvas);
    this.input = new InputManager(canvas, (cx, cy) => this.renderSystem.screenToWorld(cx, cy));
    this.updateSystem = new UpdateSystem();
    this.animationSystem = new AnimationSystem();
    this.environment = new QuarryEnvironment();
    this.player = new Player(this.input, this.environment);
    this.tokens = new TokenManager();
    this.interactables = new InteractableManager();
    this.catoptric = new CatoptricAssembly(this.environment);
    this.sunbeams = new SunbeamSystem();
    this.puzzle = new PuzzleManager();

    // Animated catoptric prism beacons placed across quarry platforms
    this.prisms = [
      new CatoptricPrism({ x: 245, y: 452, size: 14, phase: 0 }),
      new CatoptricPrism({ x: 590, y: 515, size: 15, phase: 0.35 }),
      new CatoptricPrism({ x: 875, y: 425, size: 14, phase: 0.7 }),
    ];

    for (const prism of this.prisms) {
      this.animationSystem.register(prism);
    }

    // Fixed-timestep physics & input-edge consumption
    this.updateSystem.addFixed(this.player);
    this.updateSystem.addFixed({
      fixedUpdate: (dt) => {
        const bounds = this.player.getBounds();
        this.tokens.update(dt, bounds);
        this.interactables.update(dt, bounds, this.input);
        this.catoptric.update(dt, bounds, this.input);
        this.puzzle.update(dt, {
          activatedReceivers: this.catoptric.activatedReceiverCount,
          totalReceivers: this.catoptric.totalReceiverCount,
          shrineActivated: this.interactables.isApexShrineActivated(),
          tokensCollected: this.tokens.collectedCount,
          tokensTotal: this.tokens.totalCount,
        });
        if (this.input.wasJustPressed('reset')) {
          this.catoptric.reset();
          this.interactables.reset();
          this.puzzle.reset();
          this.player.respawn();
        }
        this.input.endFrame();
      },
    });

    // Variable-timestep visual updates
    this.updateSystem.addVariable(this.environment);
    this.updateSystem.addVariable(this.sunbeams);
    this.updateSystem.addVariable(this.animationSystem);
    this.updateSystem.addVariable(this.player);

    // Register render layers in back-to-front order
    this.renderSystem.addLayer(this.environment);
    this.renderSystem.addLayer(this.sunbeams);
    this.renderSystem.addLayer(this.interactables);
    this.renderSystem.addLayer(this.catoptric);
    this.renderSystem.addLayer(this.tokens);
    this.renderSystem.addLayer({
      render: (ctx) => {
        for (const prism of this.prisms) {
          prism.render(ctx);
        }
      },
    });
    this.renderSystem.addLayer(this.player);
    this.renderSystem.addLayer(this.puzzle);

    this.loop = new GameLoop({
      onFixedUpdate: (dt) => this.updateSystem.fixedUpdate(dt),
      onUpdate: (dt) => this.updateSystem.update(dt),
      onRender: (alpha) =>
        this.renderSystem.render(alpha, {
          fps: this.loop.fps,
          isPaused: this.loop.isPaused,
          tokensCollected: this.tokens.collectedCount,
          tokensTotal: this.tokens.totalCount,
          beamAligned: this.catoptric.isAligned,
          receiversActivated: this.catoptric.activatedReceiverCount,
          receiversTotal: this.catoptric.totalReceiverCount,
          chargingReceiver: this.catoptric.activeChargingReceiver,
          puzzleSolved: this.puzzle.isSolved,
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
   * Initialize canvas sizing, input listeners, and start the game loop.
   */
  init() {
    this.input.init();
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
    this.input.destroy();
    window.removeEventListener('resize', this._handleResize);
    document.removeEventListener('visibilitychange', this._handleVisibility);
  }
}
