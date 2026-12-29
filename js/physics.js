/**
 * 2D Sprite Collision Detection, Object Boundaries, and Movement Physics.
 */

/**
 * Axis-aligned bounding box overlap test.
 * @param {{ x: number, y: number, width: number, height: number }} a
 * @param {{ x: number, y: number, width: number, height: number }} b
 * @returns {boolean}
 */
export function overlapsAABB(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Circle vs AABB overlap test (used for token & trigger sprite collisions).
 * @param {{ x: number, y: number, radius: number }} circle
 * @param {{ x: number, y: number, width: number, height: number }} rect
 * @returns {boolean}
 */
export function overlapsCircleAABB(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Clamp an entity's position within world horizontal/vertical boundaries.
 * @param {{ x: number, y: number, width: number, height: number, vx: number }} body
 * @param {number} worldWidth
 */
export function clampToWorldBounds(body, worldWidth) {
  if (body.x < 0) {
    body.x = 0;
    if (body.vx < 0) body.vx = 0;
  } else if (body.x + body.width > worldWidth) {
    body.x = worldWidth - body.width;
    if (body.vx > 0) body.vx = 0;
  }
}

/**
 * Resolve horizontal AABB collisions against solid boundaries.
 * @param {{ x: number, y: number, width: number, height: number, vx: number }} body
 * @param {Array<{ x: number, y: number, width: number, height: number, kind?: string }>} colliders
 */
export function resolveHorizontalCollisions(body, colliders) {
  for (const c of colliders) {
    if (c.kind === 'ledge' || c.kind === 'hazard' || c.kind === 'oneway') continue;
    if (!overlapsAABB(body, c)) continue;

    if (body.vx > 0) {
      body.x = c.x - body.width;
      body.vx = 0;
    } else if (body.vx < 0) {
      body.x = c.x + c.width;
      body.vx = 0;
    }
  }
}

/**
 * Resolve vertical AABB collisions against solid and one-way boundaries.
 * Returns `{ onGround: boolean, hitHazard: boolean }`.
 * @param {{ x: number, y: number, width: number, height: number, vy: number }} body
 * @param {number} previousBottom
 * @param {Array<{ x: number, y: number, width: number, height: number, kind?: string }>} colliders
 */
export function resolveVerticalCollisions(body, previousBottom, colliders) {
  let onGround = false;
  let hitHazard = false;

  for (const c of colliders) {
    if (!overlapsAABB(body, c)) continue;

    if (c.kind === 'hazard') {
      hitHazard = true;
      continue;
    }

    if (c.kind === 'ledge' || c.kind === 'oneway') {
      if (body.vy >= 0 && previousBottom <= c.y + 6) {
        body.y = c.y - body.height;
        body.vy = 0;
        onGround = true;
      }
      continue;
    }

    if (body.vy > 0) {
      body.y = c.y - body.height;
      body.vy = 0;
      onGround = true;
    } else if (body.vy < 0) {
      body.y = c.y + c.height;
      body.vy = 0;
    }
  }

  return { onGround, hitHazard };
}

/**
 * Render debug wireframe boundaries for terrain, object colliders, triggers, and player.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} data
 * @param {Array<{ x: number, y: number, width: number, height: number, kind?: string }>} data.terrain
 * @param {Array<{ x: number, y: number, width: number, height: number, kind?: string }>} data.objects
 * @param {Array<{ x: number, y: number, radius: number, collected?: boolean }>} data.tokens
 * @param {{ x: number, y: number, width: number, height: number }} data.player
 */
export function renderCollisionDebug(ctx, { terrain, objects, tokens, player }) {
  ctx.save();
  ctx.lineWidth = 1;

  for (const s of terrain) {
    ctx.strokeStyle =
      s.kind === 'hazard'
        ? 'rgba(255, 90, 38, 0.85)'
        : s.kind === 'ledge'
          ? 'rgba(157, 124, 255, 0.7)'
          : 'rgba(90, 235, 140, 0.65)';
    ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.width - 1, s.height - 1);
  }

  for (const obj of objects) {
    ctx.strokeStyle =
      obj.kind === 'hazard' ? 'rgba(255, 90, 38, 0.9)' : 'rgba(110, 231, 249, 0.8)';
    ctx.strokeRect(obj.x + 0.5, obj.y + 0.5, obj.width - 1, obj.height - 1);
  }

  for (const tok of tokens) {
    if (tok.collected) continue;
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.75)';
    ctx.beginPath();
    ctx.arc(tok.x, tok.y, tok.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (player) {
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(player.x + 0.5, player.y + 0.5, player.width - 1, player.height - 1);
  }

  ctx.restore();
}
