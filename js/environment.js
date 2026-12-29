import { CONFIG } from './config.js';

/**
 * Represents the Volcanic Glass Quarry environment:
 * layered cavern/caldera background, ambient embers, platforms, and ledges.
 */
export class QuarryEnvironment {
  constructor() {
    this.width = CONFIG.WORLD_WIDTH;
    this.height = CONFIG.WORLD_HEIGHT;
    this.time = 0;

    // Static collision/visual geometry for the quarry
    this.platforms = [
      // Main stepped quarry floor (left & right terraces separated by a magma fissure)
      { id: 'floor-left', x: 0, y: 630, width: 520, height: 90, kind: 'ground' },
      { id: 'floor-right', x: 660, y: 610, width: 620, height: 110, kind: 'ground' },

      // Quarry bridge / central obsidian slab over the fissure
      { id: 'central-slab', x: 495, y: 555, width: 190, height: 28, kind: 'platform' },

      // Mid-tier carved obsidian platforms
      { id: 'plat-west-low', x: 140, y: 490, width: 210, height: 30, kind: 'platform' },
      { id: 'plat-east-mid', x: 760, y: 465, width: 230, height: 30, kind: 'platform' },
      { id: 'plat-center-high', x: 430, y: 365, width: 260, height: 32, kind: 'platform' },

      // Upper quarry crown platform
      { id: 'plat-apex', x: 540, y: 215, width: 200, height: 28, kind: 'platform' },

      // Jutting volcanic glass ledges anchored to walls & columns
      { id: 'ledge-west-wall-1', x: 0, y: 390, width: 115, height: 18, kind: 'ledge' },
      { id: 'ledge-west-wall-2', x: 0, y: 255, width: 145, height: 18, kind: 'ledge' },
      { id: 'ledge-west-high', x: 220, y: 290, width: 130, height: 18, kind: 'ledge' },
      { id: 'ledge-east-wall-1', x: 1135, y: 500, width: 145, height: 18, kind: 'ledge' },
      { id: 'ledge-east-wall-2', x: 1110, y: 350, width: 170, height: 18, kind: 'ledge' },
      { id: 'ledge-east-high', x: 880, y: 275, width: 140, height: 18, kind: 'ledge' },
    ];

    // Ambient floating ash/ember particles
    this.embers = Array.from({ length: 38 }, (_, i) => ({
      x: ((i * 197) % this.width),
      y: ((i * 113) % this.height),
      radius: 1 + (i % 3) * 0.65,
      speedY: 14 + (i % 5) * 6,
      driftPhase: i * 0.7,
      alpha: 0.25 + (i % 4) * 0.15,
      isHot: i % 3 === 0,
    }));
  }

  /**
   * Return all solid surfaces (ground, platforms, ledges) for future physics/collision.
   */
  getSurfaces() {
    return this.platforms;
  }

  /**
   * Return all environment collision boundaries including cliff walls and magma hazard.
   */
  getColliders() {
    return [
      ...this.platforms,
      { id: 'wall-left', x: 0, y: 0, width: 32, height: 630, kind: 'wall' },
      { id: 'wall-right', x: this.width - 32, y: 0, width: 32, height: 610, kind: 'wall' },
      { id: 'magma-hazard', x: 520, y: 668, width: 140, height: 52, kind: 'hazard' },
    ];
  }

  /**
   * Update ambient quarry animations (embers, magma pulse).
   * @param {number} dt
   */
  update(dt) {
    this.time += dt;
    for (const ember of this.embers) {
      ember.y -= ember.speedY * dt;
      ember.x += Math.sin(this.time * 1.4 + ember.driftPhase) * 10 * dt;

      if (ember.y < -10) {
        ember.y = this.height + 10;
      }
      if (ember.x < -10) ember.x = this.width + 10;
      if (ember.x > this.width + 10) ember.x = -10;
    }
  }

  /**
   * Render the full quarry environment in logical world coordinates.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this._renderBackdrop(ctx);
    this._renderDistantRidges(ctx);
    this._renderQuarryWalls(ctx);
    this._renderMagmaFissure(ctx);
    this._renderEmbers(ctx);
    this._renderSurfaces(ctx);
  }

  _renderBackdrop(ctx) {
    const { PALETTE } = CONFIG;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.62, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyHorizon);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle volcanic haze glow near the bottom fissure
    const glow = ctx.createRadialGradient(590, 690, 20, 590, 690, 460);
    glow.addColorStop(0, 'rgba(255, 90, 38, 0.22)');
    glow.addColorStop(0.5, 'rgba(157, 124, 255, 0.06)');
    glow.addColorStop(1, 'rgba(8, 9, 12, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 220, this.width, 500);
  }

  _renderDistantRidges(ctx) {
    const { PALETTE } = CONFIG;

    // Far jagged obsidian peaks
    ctx.fillStyle = PALETTE.farRidge;
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, 430);
    ctx.lineTo(130, 310);
    ctx.lineTo(250, 385);
    ctx.lineTo(390, 230);
    ctx.lineTo(520, 340);
    ctx.lineTo(660, 195);
    ctx.lineTo(790, 320);
    ctx.lineTo(950, 210);
    ctx.lineTo(1120, 340);
    ctx.lineTo(1280, 260);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Mid-ground stepped quarry excavation silhouettes
    ctx.fillStyle = PALETTE.midQuarry;
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, 470);
    ctx.lineTo(160, 470);
    ctx.lineTo(210, 415);
    ctx.lineTo(360, 415);
    ctx.lineTo(420, 510);
    ctx.lineTo(770, 510);
    ctx.lineTo(840, 395);
    ctx.lineTo(1040, 395);
    ctx.lineTo(1100, 455);
    ctx.lineTo(1280, 455);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Faint catoptric crystal veins in the mid-ground quarry face
    ctx.strokeStyle = 'rgba(110, 231, 249, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(230, 415);
    ctx.lineTo(265, 510);
    ctx.moveTo(870, 395);
    ctx.lineTo(820, 510);
    ctx.moveTo(960, 395);
    ctx.lineTo(995, 520);
    ctx.stroke();
  }

  _renderQuarryWalls(ctx) {
    // Left and right framed quarry cliff walls
    ctx.fillStyle = '#0b0d14';

    // Left cliff face
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(46, 0);
    ctx.lineTo(34, 180);
    ctx.lineTo(52, 320);
    ctx.lineTo(28, 480);
    ctx.lineTo(44, 630);
    ctx.lineTo(0, 630);
    ctx.closePath();
    ctx.fill();

    // Right cliff face
    ctx.beginPath();
    ctx.moveTo(this.width, 0);
    ctx.lineTo(this.width - 48, 0);
    ctx.lineTo(this.width - 32, 210);
    ctx.lineTo(this.width - 54, 370);
    ctx.lineTo(this.width - 30, 510);
    ctx.lineTo(this.width - 46, 610);
    ctx.lineTo(this.width, 610);
    ctx.closePath();
    ctx.fill();

    // Support pillars under key platforms for grounded quarry architecture
    this._renderPillar(ctx, 215, 520, 44, 110);
    this._renderPillar(ctx, 855, 495, 48, 115);
  }

  _renderPillar(ctx, x, y, w, h) {
    ctx.fillStyle = '#0d1019';
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = 'rgba(29, 34, 51, 0.7)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.45, y);
    ctx.lineTo(x + w * 0.35, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(110, 231, 249, 0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  _renderMagmaFissure(ctx) {
    const pulse = 0.78 + 0.22 * Math.sin(this.time * 2.8);
    const fissureX = 520;
    const fissureW = 140;
    const magmaY = 668;

    // Radiant pit glow
    const pitGlow = ctx.createLinearGradient(0, 610, 0, this.height);
    pitGlow.addColorStop(0, 'rgba(255, 90, 38, 0)');
    pitGlow.addColorStop(0.5, `rgba(255, 90, 38, ${0.22 * pulse})`);
    pitGlow.addColorStop(1, `rgba(255, 179, 71, ${0.55 * pulse})`);
    ctx.fillStyle = pitGlow;
    ctx.fillRect(fissureX, 610, fissureW, this.height - 610);

    // Molten surface line
    ctx.fillStyle = `rgba(255, 145, 56, ${0.85 * pulse})`;
    ctx.fillRect(fissureX, magmaY, fissureW, this.height - magmaY);

    ctx.fillStyle = `rgba(255, 224, 140, ${0.75 * pulse})`;
    ctx.fillRect(fissureX + 16, magmaY + 4, fissureW - 32, 6);
  }

  _renderEmbers(ctx) {
    for (const ember of this.embers) {
      ctx.fillStyle = ember.isHot
        ? `rgba(255, 138, 61, ${ember.alpha})`
        : `rgba(110, 231, 249, ${ember.alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _renderSurfaces(ctx) {
    for (const surface of this.platforms) {
      if (surface.kind === 'ledge') {
        this._renderLedge(ctx, surface);
      } else {
        this._renderObsidianBlock(ctx, surface);
      }
    }
  }

  _renderObsidianBlock(ctx, block) {
    const { x, y, width, height, kind } = block;
    const { PALETTE } = CONFIG;

    // Main volcanic glass body
    const bodyGrad = ctx.createLinearGradient(x, y, x, y + height);
    bodyGrad.addColorStop(0, PALETTE.obsidianFacet);
    bodyGrad.addColorStop(0.35, PALETTE.obsidianBase);
    bodyGrad.addColorStop(1, PALETTE.obsidianDark);
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(x, y, width, height);

    // Diagonal glassy facet planes
    ctx.fillStyle = 'rgba(110, 231, 249, 0.05)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width * 0.42, y);
    ctx.lineTo(x + width * 0.28, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(157, 124, 255, 0.045)';
    ctx.beginPath();
    ctx.moveTo(x + width * 0.58, y);
    ctx.lineTo(x + width * 0.85, y);
    ctx.lineTo(x + width * 0.72, y + height);
    ctx.lineTo(x + width * 0.46, y + height);
    ctx.closePath();
    ctx.fill();

    // Crisp catoptric top bevel highlight
    ctx.fillStyle = kind === 'ground' ? 'rgba(110, 231, 249, 0.35)' : 'rgba(110, 231, 249, 0.55)';
    ctx.fillRect(x, y, width, 2);

    // Subtle dark outline
    ctx.strokeStyle = 'rgba(110, 231, 249, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  }

  _renderLedge(ctx, ledge) {
    const { x, y, width, height } = ledge;

    // Tapered volcanic glass shelf
    ctx.fillStyle = '#171c2b';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width, y);
    ctx.lineTo(x + width - 10, y + height);
    ctx.lineTo(x + 10, y + height);
    ctx.closePath();
    ctx.fill();

    // Specular prism edge on top of ledge
    ctx.fillStyle = 'rgba(110, 231, 249, 0.65)';
    ctx.fillRect(x, y, width, 2);

    // Subtle violet underside reflection
    ctx.strokeStyle = 'rgba(157, 124, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + height - 0.5);
    ctx.lineTo(x + width - 10, y + height - 0.5);
    ctx.stroke();
  }
}
