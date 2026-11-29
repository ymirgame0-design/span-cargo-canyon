// The Verlet physics core. The world is points (joints) and constraints (beams); a step moves each
// free point by its own velocity under gravity, then relaxes the beams a fixed number of times so
// they push/pull their ends toward rest length. Beams record their stretch so the world can snap
// them past a material's break strain, and the cargo is a heavy point the beams must carry.
//
// Deterministic: same joints, same beams, same step count -> same result, which the byte-for-byte
// two-run check and the staged screenshots rely on.

import { BALL_MASS, BALL_RADIUS, BALL_REST, DAMPING, GRAVITY, MATERIALS, NODE_BASE_MASS, SOLVER_ITERATIONS } from './config.js';

let nextNodeId = 1;
let nextBeamId = 1;
export function resetIds() { nextNodeId = 1; nextBeamId = 1; }

export function makeNode(x, y, fixed) {
  return { id: nextNodeId++, x, y, px: x, py: y, fixed: !!fixed, ground: false, r: 4, mass: NODE_BASE_MASS };
}

export function makeBeam(a, b, materialKey) {
  const m = MATERIALS[materialKey];
  const rest = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return {
    id: nextBeamId++, a, b, material: materialKey, rest,
    stiffness: m.stiffness, stretch: 0, broken: false,
    breakStrain: m.breakStrain, tensionOnly: m.tensionOnly, halfThick: m.halfThick,
  };
}

export function createWorld() {
  resetIds();
  return {
    nodes: [], beams: [], segments: [], ball: null,
    goal: { x: 0, y: 0, w: 90 }, budget: { total: 100, spent: 0 }, debris: [],
  };
}

/** Closest point to (px,py) on segment A->B, plus the distance. */
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const len2 = abx * abx + aby * aby || 1;
  let t = ((px - ax) * abx + (py - ay) * aby) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = ax + abx * t, cy = ay + aby * t;
  return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
}

/** Step the world by dt seconds using fixed 1/120 s interior steps. */
export function stepWorld(world, dt) {
  const steps = Math.max(1, Math.round(dt / (1 / 120)));
  const h = dt / steps;
  for (let s = 0; s < steps; s += 1) integrate(world, h);
}

function integrate(world, h) {
  const g = GRAVITY * h * h;

  for (const n of world.nodes) {
    if (n.fixed) { n.px = n.x; n.py = n.y; n.ground = true; continue; }
    const vx = (n.x - n.px) * DAMPING;
    const vy = (n.y - n.py) * DAMPING;
    n.px = n.x; n.py = n.y;
    n.x += vx; n.y += vy + g;
  }

  const ball = world.ball;
  if (ball && !ball.landed) {
    const n = ball.node;
    const vx = (n.x - n.px) * DAMPING, vy = (n.y - n.py) * DAMPING;
    n.px = n.x; n.py = n.y;
    n.x += vx; n.y += vy + g;
  }

  for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
    for (const beam of world.beams) if (!beam.broken) relaxBeam(beam);
  }

  for (const n of world.nodes) {
    if (n.fixed) continue;
    collidePoint(world, n);
    if (n.ground) applyFriction(n);
  }
  if (ball && !ball.landed) {
    collideBall(world, ball);
    if (ball.node.ground) applyFriction(ball.node);
  }

  for (const beam of world.beams) {
    if (beam.broken) continue;
    const len = Math.hypot(beam.b.x - beam.a.x, beam.b.y - beam.a.y) || 1;
    beam.stretch = (len - beam.rest) / beam.rest;
    const strained = beam.tensionOnly ? beam.stretch > beam.breakStrain : Math.abs(beam.stretch) > beam.breakStrain;
    if (strained) { beam.broken = true; world.debris.push({ beam, t: 0 }); }
  }
}

function invMass(n) { return n.fixed ? 0 : 1 / n.mass; }

function relaxBeam(beam) {
  const { a, b } = beam;
  const wa = invMass(a), wb = invMass(b), wsum = wa + wb;
  if (wsum === 0) return;
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  let diff = (len - beam.rest) / len;
  if (beam.tensionOnly && diff < 0) return;
  diff *= 0.5 * beam.stiffness;
  const ox = dx * diff, oy = dy * diff;
  a.x += ox * (wa / wsum); a.y += oy * (wa / wsum);
  b.x -= ox * (wb / wsum); b.y -= oy * (wb / wsum);
}

function collidePoint(world, n) {
  n.ground = false;
  for (const seg of world.segments) {
    const c = closestOnSegment(n.x, n.y, seg.x1, seg.y1, seg.x2, seg.y2);
    if (c.dist < n.r) {
      const nx = (n.x - c.x) / (c.dist || 1), ny = (n.y - c.y) / (c.dist || 1);
      n.x = c.x + nx * n.r; n.y = c.y + ny * n.r;
      if (ny < -0.2) n.ground = true;
    }
  }
}

function collideBall(world, ball) {
  const n = ball.node;
  n.ground = false;
  n.mass = BALL_MASS;
  const invBall = 1 / BALL_MASS;

  // Terrain: treat as immovable (infinite mass), just push the ball out.
  for (const seg of world.segments) {
    const c = closestOnSegment(n.x, n.y, seg.x1, seg.y1, seg.x2, seg.y2);
    if (c.dist < n.r) {
      const nx = (n.x - c.x) / (c.dist || 1), ny = (n.y - c.y) / (c.dist || 1);
      n.x = c.x + nx * n.r; n.y = c.y + ny * n.r;
      bounce(n, nx, ny);
      if (ny < -0.3) n.ground = true;
    }
  }

  // Beams: the deck carries the ball, so the correction is shared by inverse mass. A heavy ball sinks
  // the joints under it (and, past a material's strain, snaps a beam) instead of passing through.
  for (const beam of world.beams) {
    if (beam.broken) continue;
    const { a, b } = beam;
    const c = closestOnSegment(n.x, n.y, a.x, a.y, b.x, b.y);
    const rad = n.r + beam.halfThick;
    if (c.dist >= rad) continue;
    const pen = rad - c.dist;
    const dx = n.x - c.x, dy = n.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = dx / d, ny = dy / d;
    // Contact sits between the ball and the two ends of the beam; split by inverse mass.
    const wa = a.fixed ? 0 : 1 / a.mass;
    const wb = b.fixed ? 0 : 1 / b.mass;
    // The contact point's barycentric position along the beam weights each end.
    const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const tA = closestOnSegment(c.x, c.y, a.x, a.y, b.x, b.y); // == c
    const along = Math.hypot(c.x - a.x, c.y - a.y) / segLen;
    const wA = wa * (1 - along), wB = wb * along;
    const wSum = invBall + wA + wB;
    if (wSum <= 0) continue;
    const share = pen / wSum;
    n.x += nx * share * invBall; n.y += ny * share * invBall;
    if (!a.fixed) { a.x -= nx * share * wA; a.y -= ny * share * wA; }
    if (!b.fixed) { b.x -= nx * share * wB; b.y -= ny * share * wB; }
    bounce(n, nx, ny);
    if (ny < -0.3) n.ground = true;
  }
}

/** Reflect the ball's inward normal velocity, keeping a little energy so landings read as impacts. */
function bounce(n, nx, ny) {
  const vx = n.x - n.px, vy = n.y - n.py;
  const vn = vx * nx + vy * ny;
  if (vn < 0) {
    n.px = n.x - (vx - (1 + BALL_REST) * vn * nx);
    n.py = n.y - (vy - (1 + BALL_REST) * vn * ny);
  }
}

function applyFriction(n) {
  // Rolling/sliding loss. Joints bite hard so trusses hold; the ball keeps most of its speed so it
  // actually rolls down a ramp instead of sticking to it.
  const keep = n.r === BALL_RADIUS ? 0.985 : 0.5;
  const dx = n.x - n.px, dy = n.y - n.py;
  n.px = n.x - dx * keep; n.py = n.y - dy * keep;
}
