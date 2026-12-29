const KEY_BINDINGS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['ArrowUp', 'KeyW', 'Space'],
  interact: ['KeyE', 'KeyF'],
};

/**
 * Tracks keyboard input state with edge-triggered press detection.
 */
export class InputManager {
  constructor() {
    this.heldKeys = new Set();
    this.justPressedKeys = new Set();

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.heldKeys.has(e.code)) {
        this.justPressedKeys.add(e.code);
      }
      this.heldKeys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.heldKeys.delete(e.code);
    };

    this._onBlur = () => {
      this.heldKeys.clear();
      this.justPressedKeys.clear();
    };
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }

  /**
   * Clear single-frame edge presses at the end of a fixed/update tick.
   */
  endFrame() {
    this.justPressedKeys.clear();
  }

  /**
   * @param {'left'|'right'|'jump'|'interact'} action
   * @returns {boolean}
   */
  isDown(action) {
    const codes = KEY_BINDINGS[action];
    return codes ? codes.some((code) => this.heldKeys.has(code)) : false;
  }

  /**
   * @param {'left'|'right'|'jump'|'interact'} action
   * @returns {boolean}
   */
  wasJustPressed(action) {
    const codes = KEY_BINDINGS[action];
    return codes ? codes.some((code) => this.justPressedKeys.has(code)) : false;
  }
}
