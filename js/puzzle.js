/**
 * Evaluates multi-condition puzzle state for the Obsidian Catoptric quarry:
 * - Multiple Solar Receivers activated via reflected sunbeams
 * - Apex Resonance Shrine attuned
 * Tracks solve time, completion status, and bonus light shards.
 */
export class PuzzleManager {
  constructor() {
    this.elapsedTime = 0;
    this.solveTime = null;
    this.isSolved = false;
    this.requireShrine = true;
    this.conditions = [];
  }

  loadLevel(puzzleConfig) {
    this.requireShrine = Boolean(puzzleConfig?.requireShrine);
    this.reset();
  }

  reset() {
    this.elapsedTime = 0;
    this.solveTime = null;
    this.isSolved = false;
    this.conditions = [];
  }

  /**
   * Evaluate all puzzle activation conditions.
   * @param {number} dt
   * @param {object} state
   * @param {number} state.activatedReceivers
   * @param {number} state.totalReceivers
   * @param {boolean} state.shrineActivated
   * @param {number} state.tokensCollected
   * @param {number} state.tokensTotal
   */
  update(dt, state) {
    if (!this.isSolved) {
      this.elapsedTime += dt;
    }

    const receiversMet =
      state.totalReceivers > 0 && state.activatedReceivers >= state.totalReceivers;
    const shrineMet = !this.requireShrine || Boolean(state.shrineActivated);

    this.conditions = [
      {
        id: 'receivers',
        label: `Solar Receivers (${state.activatedReceivers}/${state.totalReceivers})`,
        met: receiversMet,
      },
    ];
    if (this.requireShrine) {
      this.conditions.push({
        id: 'shrine',
        label: 'Attune Apex Shrine',
        met: shrineMet,
      });
    }

    if (!this.isSolved && receiversMet && shrineMet) {
      this.isSolved = true;
      this.solveTime = this.elapsedTime;
    }
  }

  /**
   * Render compact objective checklist and Puzzle Solved overlay.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this._renderObjectivesPanel(ctx);
    if (this.isSolved && this.requireShrine) {
      this._renderSolvedBanner(ctx);
    }
  }

  _renderObjectivesPanel(ctx) {
    const x = 1018;
    const y = 14;
    const w = 246;
    const h = 28 + this.conditions.length * 22;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 9, 12, 0.72)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = this.isSolved
      ? 'rgba(255, 179, 71, 0.75)'
      : 'rgba(110, 231, 249, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = this.isSolved ? '#ffb347' : '#6ee7f9';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.isSolved ? 'QUARRY ATTUNEMENT: COMPLETE' : 'QUARRY OBJECTIVES', x + 12, y + 14);

    for (let i = 0; i < this.conditions.length; i++) {
      const cond = this.conditions[i];
      const rowY = y + 34 + i * 22;
      const mark = cond.met ? '[✓]' : '[ ]';
      ctx.fillStyle = cond.met ? '#9ff6c8' : 'rgba(230, 233, 240, 0.78)';
      ctx.fillText(`${mark} ${cond.label}`, x + 12, rowY);
    }

    ctx.restore();
  }

  _renderSolvedBanner(ctx) {
    const cx = 640;
    const cy = 104;
    const w = 420;
    const h = 68;
    const timeStr = (this.solveTime ?? this.elapsedTime).toFixed(1);

    ctx.save();
    ctx.fillStyle = 'rgba(8, 9, 12, 0.86)';
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - w / 2 + 0.5, cy - h / 2 + 0.5, w - 1, h - 1);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe2a8';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('CATOPTRIC ASSEMBLY SOLVED', cx, cy - 12);

    ctx.fillStyle = 'rgba(230, 233, 240, 0.82)';
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(`Solved in ${timeStr}s  |  Press [Backspace] to Reset`, cx, cy + 14);
    ctx.restore();
  }
}
