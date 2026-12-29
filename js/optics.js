/**
 * 2D Vector & Optical Reflection Math Utilities.
 * Implements exact vector operations, ray-segment, ray-AABB,
 * and ray-parabola intersections with local surface normals.
 */

export const Vec2 = {
  create(x = 0, y = 0) {
    return { x, y };
  },

  add(a, b) {
    return { x: a.x + b.x, y: a.y + b.y };
  },

  sub(a, b) {
    return { x: a.x - b.x, y: a.y - b.y };
  },

  scale(v, s) {
    return { x: v.x * s, y: v.y * s };
  },

  dot(a, b) {
    return a.x * b.x + a.y * b.y;
  },

  cross(a, b) {
    return a.x * b.y - a.y * b.x;
  },

  length(v) {
    return Math.hypot(v.x, v.y);
  },

  normalize(v) {
    const len = Math.hypot(v.x, v.y) || 1;
    return { x: v.x / len, y: v.y / len };
  },

  fromAngle(rad) {
    return { x: Math.cos(rad), y: Math.sin(rad) };
  },

  toAngle(v) {
    return Math.atan2(v.y, v.x);
  },

  rotate(v, rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return {
      x: v.x * c - v.y * s,
      y: v.x * s + v.y * c,
    };
  },

  /**
   * Law of Reflection: r = d - 2 * (d · n) * n
   * @param {{ x: number, y: number }} incident - Unit incident direction vector.
   * @param {{ x: number, y: number }} normal - Unit surface normal vector.
   * @returns {{ x: number, y: number }} Unit reflected direction vector.
   */
  reflect(incident, normal) {
    const dDotN = incident.x * normal.x + incident.y * normal.y;
    return Vec2.normalize({
      x: incident.x - 2 * dDotN * normal.x,
      y: incident.y - 2 * dDotN * normal.y,
    });
  },

  /**
   * Angle of incidence (radians, [0, PI/2]) between -incident and normal.
   */
  incidenceAngle(incident, normal) {
    const cosTheta = Math.max(-1, Math.min(1, -(incident.x * normal.x + incident.y * normal.y)));
    return Math.acos(cosTheta);
  },
};

/**
 * Ray-vs-AABB intersection.
 * @returns {{ t: number, point: { x: number, y: number }, normal: { x: number, y: number } } | null}
 */
export function intersectRayAABB(origin, dir, rect) {
  const invDx = dir.x !== 0 ? 1 / dir.x : Infinity;
  const invDy = dir.y !== 0 ? 1 / dir.y : Infinity;

  const t1 = (rect.x - origin.x) * invDx;
  const t2 = (rect.x + rect.width - origin.x) * invDx;
  const t3 = (rect.y - origin.y) * invDy;
  const t4 = (rect.y + rect.height - origin.y) * invDy;

  const tMinX = Math.min(t1, t2);
  const tMaxX = Math.max(t1, t2);
  const tMinY = Math.min(t3, t4);
  const tMaxY = Math.max(t3, t4);

  const tmin = Math.max(tMinX, tMinY);
  const tmax = Math.min(tMaxX, tMaxY);

  if (tmax < 0 || tmin > tmax) return null;
  const t = tmin >= 0 ? tmin : tmax;
  if (t <= 2) return null;

  let normal;
  if (tMinX > tMinY) {
    normal = { x: dir.x > 0 ? -1 : 1, y: 0 };
  } else {
    normal = { x: 0, y: dir.y > 0 ? -1 : 1 };
  }

  return {
    t,
    point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
    normal,
  };
}

/**
 * Ray-vs-circle intersection.
 * @returns {number | null}
 */
export function intersectRayCircle(origin, dir, cx, cy, r) {
  const fx = origin.x - cx;
  const fy = origin.y - cy;
  const b = 2 * (fx * dir.x + fy * dir.y);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / 2;
  const t2 = (-b + sqrtDisc) / 2;
  if (t1 > 2) return t1;
  if (t2 > 2) return t2;
  return null;
}

/**
 * Ray-vs-2D-line-segment intersection.
 * @returns {{ t: number, u: number, point: { x: number, y: number } } | null}
 */
export function intersectRaySegment(origin, dir, p1, p2) {
  const segX = p2.x - p1.x;
  const segY = p2.y - p1.y;
  const denom = dir.x * segY - dir.y * segX;
  if (Math.abs(denom) < 1e-7) return null;

  const qpx = p1.x - origin.x;
  const qpy = p1.y - origin.y;

  const t = (qpx * segY - qpy * segX) / denom;
  const u = (qpx * dir.y - qpy * dir.x) / denom;

  if (t > 2 && u >= 0 && u <= 1) {
    return {
      t,
      u,
      point: { x: origin.x + dir.x * t, y: origin.y + dir.y * t },
    };
  }
  return null;
}

/**
 * Ray-vs-Parabolic-Reflector intersection in local reflector space.
 * Models the concave dish as x_local = vertexX - curvature * y_local^2,
 * for y_local in [-aperture, +aperture], and computes the exact local normal
 * via calculus: n_local = normalize(1, 2 * curvature * y_local).
 *
 * @param {{ x: number, y: number }} origin
 * @param {{ x: number, y: number }} dir
 * @param {{ x: number, y: number, angle: number, aperture: number, curvature: number }} dish
 * @returns {{ t: number, point: { x: number, y: number }, normal: { x: number, y: number } } | null}
 */
export function intersectRayParabola(origin, dir, dish) {
  // Transform ray into dish local space (dish normal points along +X_local)
  const relOrigin = Vec2.sub(origin, { x: dish.x, y: dish.y });
  const localO = Vec2.rotate(relOrigin, -dish.angle);
  const localD = Vec2.rotate(dir, -dish.angle);

  const c = dish.curvature; // positive = concave toward +X_local
  const vertexX = 3; // slight forward vertex offset matching rendered curve

  // Solve: (localO.x + t * localD.x) = vertexX - c * (localO.y + t * localD.y)^2
  // => (c * dy^2) * t^2 + (2 * c * oy * dy + dx) * t + (ox - vertexX + c * oy^2) = 0
  const A = c * localD.y * localD.y;
  const B = 2 * c * localO.y * localD.y + localD.x;
  const C = localO.x - vertexX + c * localO.y * localO.y;

  const candidates = [];
  if (Math.abs(A) < 1e-7) {
    if (Math.abs(B) > 1e-7) {
      candidates.push(-C / B);
    }
  } else {
    const disc = B * B - 4 * A * C;
    if (disc >= 0) {
      const sqrtDisc = Math.sqrt(disc);
      candidates.push((-B - sqrtDisc) / (2 * A));
      candidates.push((-B + sqrtDisc) / (2 * A));
    }
  }

  let bestT = Infinity;
  let bestLocalY = 0;

  for (const t of candidates) {
    if (t <= 2) continue;
    const hitY = localO.y + t * localD.y;
    if (Math.abs(hitY) <= dish.aperture && t < bestT) {
      bestT = t;
      bestLocalY = hitY;
    }
  }

  if (!Number.isFinite(bestT)) return null;

  // Local normal from derivative dx/dy = -2*c*y => inward normal (1, 2*c*y)
  const localNormal = Vec2.normalize({ x: 1, y: 2 * c * bestLocalY });
  const worldNormal = Vec2.rotate(localNormal, dish.angle);
  const worldPoint = {
    x: origin.x + dir.x * bestT,
    y: origin.y + dir.y * bestT,
  };

  return { t: bestT, point: worldPoint, normal: worldNormal };
}
