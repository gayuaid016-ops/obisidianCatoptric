const KEY_BINDINGS = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  jump: ['ArrowUp', 'KeyW', 'Space'],
  interact: ['KeyE', 'KeyF'],
  rotateCCW: ['KeyQ', 'BracketLeft'],
  rotateCW: ['KeyR', 'BracketRight'],
  tiltUp: ['KeyT', 'PageUp'],
  tiltDown: ['KeyG', 'PageDown'],
  reset: ['Backspace'],
  toggleBounds: ['KeyB'],
  nextLevel: ['Enter'],
  pause: ['KeyP', 'Escape'],
  level1: ['Digit1'],
  level2: ['Digit2'],
};

/**
 * Tracks keyboard and mouse input state with edge-triggered press detection
 * and world-space pointer coordinates.
 */
export class InputManager {
  /**
   * @param {HTMLCanvasElement} [canvas]
   * @param {(clientX: number, clientY: number) => { x: number, y: number }} [screenToWorld]
   */
  constructor(canvas = null, screenToWorld = null) {
    this.canvas = canvas;
    this.screenToWorld = screenToWorld;

    this.heldKeys = new Set();
    this.justPressedKeys = new Set();

    // Mouse state in logical world coordinates
    this.mouseWorld = { x: 0, y: 0 };
    this.mouseDown = false;
    this.mouseJustPressed = false;
    this.mouseJustReleased = false;
    this.wheelDelta = 0;

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown'].includes(e.code)) {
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

    this._onMouseMove = (e) => {
      this._updateMouseWorld(e.clientX, e.clientY);
    };

    this._onMouseDown = (e) => {
      if (e.button !== 0) return;
      this._updateMouseWorld(e.clientX, e.clientY);
      if (!this.mouseDown) {
        this.mouseJustPressed = true;
      }
      this.mouseDown = true;
    };

    this._onMouseUp = (e) => {
      if (e.button !== 0) return;
      this._updateMouseWorld(e.clientX, e.clientY);
      if (this.mouseDown) {
        this.mouseJustReleased = true;
      }
      this.mouseDown = false;
    };

    this._onWheel = (e) => {
      e.preventDefault();
      this._updateMouseWorld(e.clientX, e.clientY);
      this.wheelDelta += Math.sign(e.deltaY);
    };

    this._onBlur = () => {
      this.heldKeys.clear();
      this.justPressedKeys.clear();
      this.mouseDown = false;
      this.mouseJustPressed = false;
      this.mouseJustReleased = false;
      this.wheelDelta = 0;
    };
  }

  _updateMouseWorld(clientX, clientY) {
    if (this.screenToWorld) {
      this.mouseWorld = this.screenToWorld(clientX, clientY);
    }
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    const target = this.canvas || window;
    target.addEventListener('mousemove', this._onMouseMove);
    target.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    target.addEventListener('wheel', this._onWheel, { passive: false });
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);

    const target = this.canvas || window;
    target.removeEventListener('mousemove', this._onMouseMove);
    target.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    target.removeEventListener('wheel', this._onWheel);
  }

  /**
   * Clear single-frame edge presses and wheel accumulation at the end of a tick.
   */
  endFrame() {
    this.justPressedKeys.clear();
    this.mouseJustPressed = false;
    this.mouseJustReleased = false;
    this.wheelDelta = 0;
  }

  /**
   * @param {keyof KEY_BINDINGS} action
   * @returns {boolean}
   */
  isDown(action) {
    const codes = KEY_BINDINGS[action];
    return codes ? codes.some((code) => this.heldKeys.has(code)) : false;
  }

  /**
   * @param {keyof KEY_BINDINGS} action
   * @returns {boolean}
   */
  wasJustPressed(action) {
    const codes = KEY_BINDINGS[action];
    return codes ? codes.some((code) => this.justPressedKeys.has(code)) : false;
  }
}
