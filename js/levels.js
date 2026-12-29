import { CONFIG } from './config.js';

function computeBisectorNormal(inX, inY, hitX, hitY, outX, outY) {
  const vInX = inX - hitX;
  const vInY = inY - hitY;
  const lenIn = Math.hypot(vInX, vInY) || 1;

  const vOutX = outX - hitX;
  const vOutY = outY - hitY;
  const lenOut = Math.hypot(vOutX, vOutY) || 1;

  return Math.atan2(vInY / lenIn + vOutY / lenOut, vInX / lenIn + vOutX / lenOut);
}

export const LEVELS = [
  {
    id: 1,
    name: 'Level 1: Sunlit Quarry Terrace',
    subtitle: 'Calm Environment & Guided Reflector Basics',
    windEnabled: false,
    cleavageEnabled: false,
    cleavagePlanes: [],
    hasMagmaHazard: false,
    platforms: [
      // Continuous calm quarry floor (no lethal fissure)
      { id: 'floor-calm', x: 0, y: 630, width: 1280, height: 90, kind: 'ground' },
      { id: 'plat-step-1', x: 260, y: 555, width: 170, height: 26, kind: 'platform' },
      { id: 'plat-central', x: 470, y: 495, width: 220, height: 28, kind: 'platform' },
      { id: 'plat-receiver', x: 760, y: 430, width: 230, height: 28, kind: 'platform' },
      { id: 'ledge-west', x: 60, y: 465, width: 130, height: 18, kind: 'ledge' },
      { id: 'ledge-east', x: 1050, y: 365, width: 150, height: 18, kind: 'ledge' },
    ],
    catoptric: {
      emitter: {
        x: 150,
        y: 630,
        pivotY: 602,
        angle: Math.atan2(463 - 602, 580 - 150),
      },
      reflectors: [
        {
          id: 'l1-parabolic-1',
          x: 580,
          y: 495,
          pivotY: 463,
          aperture: 26,
          interactRadius: 68,
          presetAngles: [
            -Math.PI * 0.72,
            computeBisectorNormal(150, 602, 580, 463, 875, 380),
            -Math.PI * 0.35,
          ],
        },
      ],
      receivers: [
        {
          x: 875,
          y: 430,
          coreY: 380,
          radius: 26,
          chargeTime: 0.75,
        },
      ],
    },
    tokens: [
      { id: 'l1-t1', x: 345, y: 525, phase: 0.0 },
      { id: 'l1-t2', x: 520, y: 465, phase: 0.7 },
      { id: 'l1-t3', x: 640, y: 465, phase: 1.4 },
      { id: 'l1-t4', x: 815, y: 400, phase: 2.1 },
      { id: 'l1-t5', x: 1120, y: 335, phase: 2.8 },
    ],
    interactables: [],
    puzzle: {
      requireShrine: false,
    },
    guidedTutorial: true,
  },
  {
    id: 2,
    name: 'Level 2: Obsidian Resonance',
    subtitle: 'Full Quarry, Wind Gusts & Cleavage Hazards',
    windEnabled: true,
    cleavageEnabled: true,
    cleavagePlanes: [
      {
        id: 'cleavage-chasm',
        x: 525,
        y: 625,
        width: 130,
        height: 16,
        warningDuration: 0.95,
        shatterDuration: 0.3,
        respawnDuration: 2.8,
      },
      {
        id: 'cleavage-west',
        x: 355,
        y: 425,
        width: 110,
        height: 16,
        warningDuration: 0.85,
        shatterDuration: 0.3,
        respawnDuration: 2.6,
      },
      {
        id: 'cleavage-east',
        x: 965,
        y: 375,
        width: 120,
        height: 16,
        warningDuration: 0.85,
        shatterDuration: 0.3,
        respawnDuration: 2.6,
      },
      {
        id: 'cleavage-apex-step',
        x: 750,
        y: 295,
        width: 105,
        height: 16,
        warningDuration: 0.8,
        shatterDuration: 0.3,
        respawnDuration: 2.6,
      },
    ],
    hasMagmaHazard: true,
    platforms: [
      { id: 'floor-left', x: 0, y: 630, width: 520, height: 90, kind: 'ground' },
      { id: 'floor-right', x: 660, y: 610, width: 620, height: 110, kind: 'ground' },
      { id: 'central-slab', x: 495, y: 555, width: 190, height: 28, kind: 'platform' },
      { id: 'plat-west-low', x: 140, y: 490, width: 210, height: 30, kind: 'platform' },
      { id: 'plat-east-mid', x: 760, y: 465, width: 230, height: 30, kind: 'platform' },
      { id: 'plat-center-high', x: 430, y: 365, width: 260, height: 32, kind: 'platform' },
      { id: 'plat-apex', x: 540, y: 215, width: 200, height: 28, kind: 'platform' },
      { id: 'ledge-west-wall-1', x: 0, y: 390, width: 115, height: 18, kind: 'ledge' },
      { id: 'ledge-west-wall-2', x: 0, y: 255, width: 145, height: 18, kind: 'ledge' },
      { id: 'ledge-west-high', x: 220, y: 290, width: 130, height: 18, kind: 'ledge' },
      { id: 'ledge-east-wall-1', x: 1135, y: 500, width: 145, height: 18, kind: 'ledge' },
      { id: 'ledge-east-wall-2', x: 1110, y: 350, width: 170, height: 18, kind: 'ledge' },
      { id: 'ledge-east-high', x: 880, y: 275, width: 140, height: 18, kind: 'ledge' },
    ],
    catoptric: {
      emitter: {
        x: 165,
        y: 630,
        pivotY: 602,
        angle: Math.atan2(523 - 602, 545 - 165),
      },
      reflectors: [
        {
          id: 'parabolic-a',
          x: 545,
          y: 555,
          pivotY: 523,
          aperture: 24,
          interactRadius: 64,
          presetAngles: [
            -Math.PI * 0.48,
            computeBisectorNormal(165, 602, 545, 523, 840, 433),
            computeBisectorNormal(165, 602, 545, 523, 245, 458),
            -Math.PI * 0.72,
          ],
        },
        {
          id: 'parabolic-b',
          x: 840,
          y: 465,
          pivotY: 433,
          aperture: 24,
          interactRadius: 64,
          presetAngles: [
            -Math.PI * 0.65,
            computeBisectorNormal(545, 523, 840, 433, 650, 315),
            computeBisectorNormal(545, 523, 840, 433, 640, 165),
            -Math.PI * 0.42,
          ],
        },
        {
          id: 'parabolic-c',
          x: 245,
          y: 490,
          pivotY: 458,
          aperture: 24,
          interactRadius: 64,
          presetAngles: [
            -Math.PI * 0.35,
            computeBisectorNormal(545, 523, 245, 458, 265, 240),
            -Math.PI * 0.55,
          ],
        },
      ],
      receivers: [
        { x: 650, y: 365, coreY: 315, radius: 24, chargeTime: 0.95 },
        { x: 640, y: 215, coreY: 165, radius: 24, chargeTime: 0.95 },
        { x: 265, y: 290, coreY: 240, radius: 22, chargeTime: 0.95 },
      ],
    },
    tokens: [
      { id: 't1', x: 185, y: 462, phase: 0.0 },
      { id: 't2', x: 300, y: 462, phase: 0.8 },
      { id: 't3', x: 55, y: 362, phase: 1.4 },
      { id: 't4', x: 285, y: 262, phase: 2.1 },
      { id: 't5', x: 590, y: 525, phase: 0.5 },
      { id: 't6', x: 560, y: 335, phase: 1.9 },
      { id: 't7', x: 875, y: 435, phase: 2.7 },
      { id: 't8', x: 950, y: 245, phase: 1.1 },
      { id: 't9', x: 1185, y: 320, phase: 3.0 },
      { id: 't10', x: 640, y: 182, phase: 0.3 },
    ],
    interactables: [
      {
        id: 'mirror-west',
        kind: 'mirror',
        x: 340,
        y: 630,
        interactRadius: 56,
        angles: [-Math.PI / 4, -Math.PI / 2, -Math.PI * 0.72],
        angleIndex: 0,
        label: '[E] Rotate Mirror',
      },
      {
        id: 'mirror-east',
        kind: 'mirror',
        x: 920,
        y: 610,
        interactRadius: 56,
        angles: [-Math.PI * 0.75, -Math.PI / 2, -Math.PI / 4],
        angleIndex: 0,
        label: '[E] Rotate Mirror',
      },
      {
        id: 'shrine-apex',
        kind: 'shrine',
        x: 640,
        y: 215,
        interactRadius: 62,
        activated: false,
        label: '[E] Attune Shrine',
      },
    ],
    puzzle: {
      requireShrine: true,
    },
    guidedTutorial: false,
  },
];

/**
 * Renders step-by-step guided instructions for Level 1.
 */
export class GuidedTutorial {
  constructor() {
    this.enabled = true;
    this.hasMoved = false;
    this.hasJumped = false;
    this.hasCollectedShard = false;
    this.hasAlignedBeam = false;
  }

  reset(enabled) {
    this.enabled = enabled;
    this.hasMoved = false;
    this.hasJumped = false;
    this.hasCollectedShard = false;
    this.hasAlignedBeam = false;
  }

  update(state) {
    if (!this.enabled) return;
    if (state.playerMoved) this.hasMoved = true;
    if (state.playerJumped) this.hasJumped = true;
    if (state.tokensCollected > 0) this.hasCollectedShard = true;
    if (state.puzzleSolved) this.hasAlignedBeam = true;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.enabled) return;

    let stepTitle = 'GUIDED STEP 1/3 — MOVEMENT';
    let instruction = 'Use [A / D] or [Left / Right] to move, and [Space / W] to jump onto the obsidian steps.';

    if (this.hasMoved && this.hasJumped && !this.hasCollectedShard) {
      stepTitle = 'GUIDED STEP 2/3 — LIGHT SHARDS';
      instruction = 'Climb the central terrace and walk through a glowing Light Shard to collect it.';
    } else if (this.hasCollectedShard && !this.hasAlignedBeam) {
      stepTitle = 'GUIDED STEP 3/3 — REFLECTOR AIM';
      instruction =
        'Stand by the Parabolic Dish (or click & drag it) and press [E] or [Q / R] to bounce the sunbeam into the Solar Receiver.';
    } else if (this.hasAlignedBeam) {
      stepTitle = 'LEVEL 1 COMPLETE — SUNLIT TERRACE ATTUNED';
      instruction = 'Well done! Press [Enter] to advance to Level 2 (Full Quarry), or [Backspace] to replay.';
    }

    const cx = CONFIG.WORLD_WIDTH / 2;
    const y = 84;
    const w = 720;
    const h = 48;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 9, 12, 0.78)';
    ctx.fillRect(cx - w / 2, y - h / 2, w, h);
    ctx.strokeStyle = this.hasAlignedBeam
      ? 'rgba(255, 179, 71, 0.8)'
      : 'rgba(110, 231, 249, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - w / 2 + 0.5, y - h / 2 + 0.5, w - 1, h - 1);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.hasAlignedBeam ? '#ffe2a8' : '#6ee7f9';
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(stepTitle, cx, y - 10);

    ctx.fillStyle = 'rgba(230, 233, 240, 0.88)';
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.fillText(instruction, cx, y + 10);
    ctx.restore();
  }
}
