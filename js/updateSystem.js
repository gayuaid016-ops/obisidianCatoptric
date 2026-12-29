/**
 * Coordinates fixed-timestep simulation updates and variable-step updates
 * across registered game systems and entities.
 */
export class UpdateSystem {
  constructor() {
    this.fixedSystems = [];
    this.variableSystems = [];
  }

  /**
   * Register a system or entity with a `fixedUpdate(dt)` method.
   * @param {{ fixedUpdate: (dt: number) => void }} system
   */
  addFixed(system) {
    this.fixedSystems.push(system);
  }

  /**
   * Register a system or entity with an `update(dt)` method.
   * @param {{ update: (dt: number) => void }} system
   */
  addVariable(system) {
    this.variableSystems.push(system);
  }

  /**
   * Run all fixed-timestep updates.
   * @param {number} dt
   */
  fixedUpdate(dt) {
    for (const system of this.fixedSystems) {
      system.fixedUpdate(dt);
    }
  }

  /**
   * Run all variable-timestep updates (animations, particles, visual state).
   * @param {number} dt
   */
  update(dt) {
    for (const system of this.variableSystems) {
      system.update(dt);
    }
  }
}
