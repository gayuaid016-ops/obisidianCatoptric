/**
 * Lightweight collectible light-shard tokens scattered across quarry platforms and ledges.
 */
export class TokenManager {
  constructor() {
    this.time = 0;
    this.tokens = [
      { id: 't1', x: 185, y: 462, collected: false, phase: 0.0 },
      { id: 't2', x: 300, y: 462, collected: false, phase: 0.8 },
      { id: 't3', x: 55, y: 362, collected: false, phase: 1.4 },
      { id: 't4', x: 285, y: 262, collected: false, phase: 2.1 },
      { id: 't5', x: 590, y: 525, collected: false, phase: 0.5 },
      { id: 't6', x: 560, y: 335, collected: false, phase: 1.9 },
      { id: 't7', x: 875, y: 435, collected: false, phase: 2.7 },
      { id: 't8', x: 950, y: 245, collected: false, phase: 1.1 },
      { id: 't9', x: 1185, y: 320, collected: false, phase: 3.0 },
      { id: 't10', x: 640, y: 182, collected: false, phase: 0.3 },
    ];
    this.radius = 9;
  }

  get totalCount() {
    return this.tokens.length;
  }

  get collectedCount() {
    let count = 0;
    for (const token of this.tokens) {
      if (token.collected) count += 1;
    }
    return count;
  }

  /**
   * @param {number} dt
   * @param {{ x: number, y: number, width: number, height: number }} [playerBounds]
   */
  update(dt, playerBounds) {
    this.time += dt;

    if (!playerBounds) return;

    const pickupRadius = this.radius + 14;
    const px = playerBounds.x + playerBounds.width / 2;
    const py = playerBounds.y + playerBounds.height / 2;

    for (const token of this.tokens) {
      if (token.collected) continue;
      const dx = px - token.x;
      const dy = py - token.y;
      if (dx * dx + dy * dy <= pickupRadius * pickupRadius) {
        token.collected = true;
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (const token of this.tokens) {
      if (token.collected) continue;

      const bobY = token.y + Math.sin(this.time * 3.5 + token.phase) * 4;
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 5 + token.phase);

      ctx.save();
      ctx.translate(token.x, bobY);

      // Soft outer glow
      ctx.fillStyle = `rgba(110, 231, 249, ${0.2 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Lightweight diamond shard
      ctx.fillStyle = `rgba(110, 231, 249, ${0.9 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(0, -this.radius);
      ctx.lineTo(this.radius * 0.65, 0);
      ctx.lineTo(0, this.radius);
      ctx.lineTo(-this.radius * 0.65, 0);
      ctx.closePath();
      ctx.fill();

      // Inner bright core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
}
