import { CONFIG } from './config.js';

export const GAME_STATES = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  VICTORY: 'victory',
  FAILURE: 'failure',
};

/**
 * Manages high-level game states, victory/failure conditions,
 * player integrity (lives), level progression, and state overlays.
 */
export class GameStateManager {
  constructor() {
    this.state = GAME_STATES.TITLE;
    this.maxIntegrity = 3;
    this.integrity = this.maxIntegrity;
    this.failureReason = '';
    this.isFinalVictory = false;
    this.victoryStats = null;
  }

  resetForLevel() {
    this.integrity = this.maxIntegrity;
    this.failureReason = '';
    this.isFinalVictory = false;
    this.victoryStats = null;
    if (this.state !== GAME_STATES.TITLE) {
      this.state = GAME_STATES.PLAYING;
    }
  }

  startPlaying() {
    this.state = GAME_STATES.PLAYING;
  }

  togglePause() {
    if (this.state === GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PAUSED;
    } else if (this.state === GAME_STATES.PAUSED) {
      this.state = GAME_STATES.PLAYING;
    }
  }

  /**
   * Apply hazard damage; transitions to FAILURE when integrity reaches 0.
   * @param {string} reason
   * @returns {boolean} True if failure state was triggered.
   */
  applyHazardDamage(reason) {
    if (this.state !== GAME_STATES.PLAYING) return false;
    this.integrity = Math.max(0, this.integrity - 1);
    if (this.integrity <= 0) {
      this.state = GAME_STATES.FAILURE;
      this.failureReason = reason;
      return true;
    }
    return false;
  }

  /**
   * Transition to VICTORY state with level completion stats.
   * @param {{ levelId: number, levelName: string, solveTime: number, tokensCollected: number, tokensTotal: number, hasNextLevel: boolean }} stats
   */
  triggerVictory(stats) {
    this.state = GAME_STATES.VICTORY;
    this.isFinalVictory = !stats.hasNextLevel;
    this.victoryStats = stats;
  }

  /**
   * Render modal overlays for TITLE, PAUSED, VICTORY, and FAILURE states.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.state === GAME_STATES.PLAYING) return;

    const w = CONFIG.WORLD_WIDTH;
    const h = CONFIG.WORLD_HEIGHT;
    const cx = w / 2;
    const cy = h / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 7, 10, 0.72)';
    ctx.fillRect(0, 0, w, h);

    if (this.state === GAME_STATES.TITLE) {
      this._renderCard(ctx, cx, cy, 520, 210, '#6ee7f9', [
        { text: 'OBSIDIAN CATOPTRIC', font: 'bold 26px system-ui, sans-serif', color: '#e6e9f0', dy: -56 },
        { text: 'Volcanic Glass Quarry & Optical Reflection Puzzle', font: '13px system-ui, sans-serif', color: '#6ee7f9', dy: -22 },
        { text: 'Align parabolic reflectors to channel sunbeams into Solar Receivers.', font: '12px system-ui, sans-serif', color: 'rgba(230,233,240,0.8)', dy: 14 },
        { text: 'Press [Enter] or [Space] to Begin  |  [1]/[2] Select Level', font: 'bold 12px ui-monospace, monospace', color: '#ffe2a8', dy: 58 },
      ]);
    } else if (this.state === GAME_STATES.PAUSED) {
      this._renderCard(ctx, cx, cy, 420, 160, '#6ee7f9', [
        { text: 'PAUSED', font: 'bold 24px system-ui, sans-serif', color: '#e6e9f0', dy: -36 },
        { text: 'Press [P] or [Esc] to Resume', font: '13px ui-monospace, monospace', color: '#6ee7f9', dy: 6 },
        { text: 'Press [Backspace] for Instant Restart', font: '12px ui-monospace, monospace', color: 'rgba(230,233,240,0.75)', dy: 36 },
      ]);
    } else if (this.state === GAME_STATES.FAILURE) {
      this._renderCard(ctx, cx, cy, 460, 180, '#ff5a26', [
        { text: 'EXPEDITION FAILED', font: 'bold 24px system-ui, sans-serif', color: '#ff8a65', dy: -46 },
        { text: this.failureReason || 'Resonance Integrity Depleted', font: '13px system-ui, sans-serif', color: 'rgba(230,233,240,0.88)', dy: -10 },
        { text: 'Press [Enter] or [Backspace] for Instant Restart', font: 'bold 12px ui-monospace, monospace', color: '#ffe2a8', dy: 38 },
      ]);
    } else if (this.state === GAME_STATES.VICTORY && this.victoryStats) {
      const s = this.victoryStats;
      const title = this.isFinalVictory
        ? 'EXPEDITION COMPLETE — ALL LEVELS CLEARED'
        : `LEVEL ${s.levelId} COMPLETE`;
      const actionLine = s.hasNextLevel
        ? 'Press [Enter] for Next Level  |  [Backspace] Replay'
        : 'Press [Enter] to Replay from Level 1  |  [Backspace] Restart Level';

      this._renderCard(ctx, cx, cy, 520, 195, '#ffb347', [
        { text: title, font: 'bold 21px system-ui, sans-serif', color: '#ffe2a8', dy: -50 },
        { text: s.levelName, font: '13px system-ui, sans-serif', color: '#6ee7f9', dy: -20 },
        {
          text: `Time: ${s.solveTime.toFixed(1)}s   |   Light Shards: ${s.tokensCollected}/${s.tokensTotal}`,
          font: '13px ui-monospace, monospace',
          color: '#e6e9f0',
          dy: 14,
        },
        { text: actionLine, font: 'bold 12px ui-monospace, monospace', color: '#9ff6c8', dy: 52 },
      ]);
    }

    ctx.restore();
  }

  _renderCard(ctx, cx, cy, w, h, borderColor, lines) {
    ctx.fillStyle = 'rgba(11, 14, 22, 0.92)';
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - w / 2 + 0.5, cy - h / 2 + 0.5, w - 1, h - 1);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const line of lines) {
      ctx.font = line.font;
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, cx, cy + line.dy);
    }
  }
}
