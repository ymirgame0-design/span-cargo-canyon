// The stage: two plateau rims at the same height with a wide canyon between them, anchor joints on
// both rims, and a heavy cargo crate that drops from the sky onto the middle of whatever you build.
// The challenge: spend a fixed credit budget of beams to span the gap with a truss strong enough to
// hold the cargo above the canyon floor. Seeded so a screenshot scene repeats.
import { STAGE, MATERIALS } from './config.js';
import { createWorld, makeNode } from './physics.js';

export const CARGO_RADIUS = 30;
export const CARGO_MASS = 26;

export function buildLevel(seed, world = createWorld()) {
  const r = mulberry(seed);
  world.nodes.length = 0;
  world.beams.length = 0;
  world.segments.length = 0;
  world.debris.length = 0;
  world.polygons = [];
  world.ball = null;

  const rimY = 430;
  const gap = 520 + Math.round(r() * 80); // 520..600
  const center = STAGE.w / 2;
  const leftEdgeX = center - gap / 2;
  const rightEdgeX = center + gap / 2;
  const floorY = STAGE.h;

  // Left + right plateaus.
  world.polygons.push([[0, rimY], [leftEdgeX, rimY], [leftEdgeX, floorY], [0, floorY]]);
  world.segments.push({ x1: 0, y1: rimY, x2: leftEdgeX, y2: rimY });
  world.polygons.push([[rightEdgeX, rimY], [STAGE.w, rimY], [STAGE.w, floorY], [rightEdgeX, floorY]]);
  world.segments.push({ x1: rightEdgeX, y1: rimY, x2: STAGE.w, y2: rimY });

  // Anchor joints along both rims (fixed): the free tie points where a span begins and ends.
  const anchors = [];
  const span = Math.min(150, leftEdgeX - 40);
  for (let i = 0; i < 3; i += 1) anchors.push(mkAnchor(world, leftEdgeX - 30 - i * 55, rimY));
  for (let i = 0; i < 3; i += 1) anchors.push(mkAnchor(world, rightEdgeX + 30 + i * 55, rimY));

  world.anchors = anchors;
  world.leftEdgeX = leftEdgeX;
  world.rightEdgeX = rightEdgeX;
  world.rimY = rimY;
  world.floorY = floorY;
  world.cargoStart = { x: center, y: 90 };

  // The cargo begins parked above the gap, held until the test begins.
  const node = makeNode(center, 90, false);
  node.r = CARGO_RADIUS;
  node.mass = CARGO_MASS;
  world.nodes.push(node);
  world.ball = { node, landed: true, radius: CARGO_RADIUS, mass: CARGO_MASS };

  // Success line: the cargo must come to rest with its centre above this Y (held by the span).
  world.goalY = rimY - 40;
  world.budget = { total: 160, spent: 0 };
  return world;
}

function mkAnchor(world, x, y) {
  const n = makeNode(x, y, true);
  world.nodes.push(n);
  return n;
}

export function beamCost(a, b, materialKey) {
  const m = MATERIALS[materialKey];
  return Math.max(1, Math.round((Math.hypot(b.x - a.x, b.y - a.y) / 40) * m.cost));
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
