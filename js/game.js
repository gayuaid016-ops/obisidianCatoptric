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
import { WindSystem } from './wind.js';
import { CleavagePlaneManager } from './cleavage.js';
import { LEVELS, GuidedTutorial } from './levels.js';
import { renderCollisionDebug } from './physics.js';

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
    this.interactables = new InteractableManager();
    this.catoptric = new CatoptricAssembly(this.environment);
    this.cleavage = new CleavagePlaneManager();
    this.player = new Player(this.input, this.environment, () => [
      ...this.catoptric.getObjectColliders(),
      ...this.cleavage.getColliders(),
    ]);
    this.tokens = new TokenManager();
    this.sunbeams = new SunbeamSystem();
    this.wind = new WindSystem();
    this.puzzle = new PuzzleManager();
    this.tutorial = new GuidedTutorial();
    this.currentLevelIndex = 0;
    this.showCollisionBounds = false;

    this.loadLevel(0);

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
        const level = LEVELS[this.currentLevelIndex];
        const bounds = this.player.getBounds();

        if (level.windEnabled) {
          this.wind.update(dt);
        }
        if (level.cleavageEnabled) {
          this.cleavage.update(dt, bounds, this.player.onGround);
        }

        const surfaces = level.cleavageEnabled
          ? [...this.environment.getSurfaces(), ...this.cleavage.getColliders()]
          : this.environment.getSurfaces();

        this.tokens.update(
          dt,
          bounds,
          surfaces,
          level.windEnabled ? this.wind.getWindForce() : 0
        );
        this.interactables.update(dt, bounds, this.input);
        this.catoptric.update(dt, bounds, this.input);
        this.puzzle.update(dt, {
          activatedReceivers: this.catoptric.activatedReceiverCount,
          totalReceivers: this.catoptric.totalReceiverCount,
          shrineActivated: this.interactables.isApexShrineActivated(),
          tokensCollected: this.tokens.collectedCount,
          tokensTotal: this.tokens.totalCount,
        });
        this.tutorial.update({
          playerMoved: Math.abs(this.player.vx) > 25,
          playerJumped: !this.player.onGround && this.player.vy < 0,
          tokensCollected: this.tokens.collectedCount,
          puzzleSolved: this.puzzle.isSolved,
        });

        if (this.input.wasJustPressed('toggleBounds')) {
          this.showCollisionBounds = !this.showCollisionBounds;
        }
        if (this.input.wasJustPressed('level1')) {
          this.loadLevel(0);
        }
        if (this.input.wasJustPressed('level2')) {
          this.loadLevel(1);
        }
        if (this.input.wasJustPressed('nextLevel') && this.puzzle.isSolved) {
          const nextIdx = (this.currentLevelIndex + 1) % LEVELS.length;
          this.loadLevel(nextIdx);
        }
        if (this.input.wasJustPressed('reset')) {
          this.loadLevel(this.currentLevelIndex);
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
    this.renderSystem.addLayer({
      render: (ctx) => {
        if (LEVELS[this.currentLevelIndex].cleavageEnabled) {
          this.cleavage.render(ctx);
        }
      },
    });
    this.renderSystem.addLayer(this.sunbeams);
    this.renderSystem.addLayer({
      render: (ctx) => {
        if (LEVELS[this.currentLevelIndex].windEnabled) {
          this.wind.render(ctx);
        }
      },
    });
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
    this.renderSystem.addLayer({
      render: (ctx) => {
        if (!this.showCollisionBounds) return;
        renderCollisionDebug(ctx, {
          terrain: this.environment.getColliders(),
          objects: [
            ...this.catoptric.getObjectColliders(),
            ...this.cleavage.getColliders(),
          ],
          tokens: this.tokens.tokens.map((t) => ({
            ...t,
            radius: this.tokens.radius + 6,
          })),
          player: this.player.getBounds(),
        });
      },
    });
    this.renderSystem.addLayer(this.puzzle);
    this.renderSystem.addLayer(this.tutorial);

    this.loop = new GameLoop({
      onFixedUpdate: (dt) => this.updateSystem.fixedUpdate(dt),
      onUpdate: (dt) => this.updateSystem.update(dt),
      onRender: (alpha) => {
        const level = LEVELS[this.currentLevelIndex];
        this.renderSystem.render(alpha, {
          levelNumber: level.id,
          fps: this.loop.fps,
          isPaused: this.loop.isPaused,
          tokensCollected: this.tokens.collectedCount,
          tokensTotal: this.tokens.totalCount,
          beamAligned: this.catoptric.isAligned,
          receiversActivated: this.catoptric.activatedReceiverCount,
          receiversTotal: this.catoptric.totalReceiverCount,
          chargingReceiver: this.catoptric.activeChargingReceiver,
          windEnabled: level.windEnabled,
          windState: this.wind.state,
          windDir: this.wind.direction,
          puzzleSolved: this.puzzle.isSolved,
        });
      },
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

  loadLevel(index) {
    this.currentLevelIndex = index;
    const level = LEVELS[index];

    this.environment.loadLevel(level);
    this.catoptric.loadLevel(level.catoptric);
    this.tokens.loadLevel(level.tokens);
    this.interactables.loadLevel(level.interactables);
    this.puzzle.loadLevel(level.puzzle);
    this.tutorial.reset(level.guidedTutorial);
    this.wind.reset();
    this.cleavage.loadLevel(level.cleavagePlanes || []);
    this.player.respawn();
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
