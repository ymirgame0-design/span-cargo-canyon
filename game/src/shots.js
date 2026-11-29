// Stage the screenshots against the cargo-drop challenge: 'build' shows a half-built truss over the
// canyon, 'test' shows the cargo just landing on the deck, 'win' shows the cargo held by a completed
// span. Same determinism rule as the sim: fixed seed, fixed steps, fixed scripted beams.
import { SCREEN_BUILD, SCREEN_TEST, SCREEN_WIN, STEP } from './config.js';
import { beamCost } from './level.js';
import { makeBeam, makeNode, stepWorld } from './physics.js';

function enroll(world, x, y) { const n = makeNode(x, y, false); world.nodes.push(n); return n; }
function tie(world, a, b, key) {
  const cost = beamCost(a, b, key);
  if (world.budget.spent + cost > world.budget.total) return false;
  world.beams.push(makeBeam(a, b, key));
  world.budget.spent += cost;
  return true;
}

/**
 * Build a Howe-style truss across the canyon: bottom chord, arched top chord, verticals and
 * diagonals, tied into the rim anchors. `modules` limits how many bays are finished (left to right)
 * so the 'build' shot can show a span under construction; omit for the full truss.
 */
export function buildSolution(world, { modules = null } = {}) {
  const Y = world.rimY;
  const nSeg = 6;
  const bottom = [];
  const top = [];
  const x0 = world.leftEdgeX - 20, x1 = world.rightEdgeX + 20;
  for (let i = 0; i <= nSeg; i += 1) {
    const t = i / nSeg;
    const x = x0 + (x1 - x0) * t;
    bottom.push(enroll(world, x, Y - 16)); // a touch above the rim so the chord reads as a deck
    top.push(enroll(world, x, Y - 16 - 72 - Math.sin(t * Math.PI) * 74));
  }
  // Always lay the full bottom chord (the deck the cargo lands on).
  for (let i = 0; i < nSeg; i += 1) tie(world, bottom[i], bottom[i + 1], 'steel');

  const bays = modules == null ? nSeg : modules;
  // Verticals, top chord and diagonals, bay by bay from the left.
  for (let i = 0; i <= bays; i += 1) {
    tie(world, bottom[i], top[i], 'wood');
    if (i < bays) {
      tie(world, top[i], top[i + 1], 'wood');
      if (i < nSeg / 2) tie(world, bottom[i], top[i + 1], 'rope');
      else tie(world, top[i], bottom[i + 1], 'rope');
    }
  }
  // Anchor ties at whichever ends are finished.
  const aL = world.anchors.slice(0, 3), aR = world.anchors.slice(3, 6);
  tie(world, aL[0], bottom[0], 'steel'); tie(world, aL[1], bottom[0], 'rope'); tie(world, aL[2], top[0], 'wood');
  if (bays >= nSeg) {
    tie(world, aR[0], bottom[nSeg], 'steel'); tie(world, aR[1], bottom[nSeg], 'rope'); tie(world, aR[2], top[nSeg], 'wood');
  } else {
    // A bare rope from the far anchor to the unfinished deck end, hinting the work ahead.
    tie(world, aR[1], bottom[nSeg], 'rope');
  }
  return world;
}

/** Stage a named scene. */
export function stageShot(name, game) {
  const world = game.world;
  if (name === 'build') {
    buildSolution(world, { modules: 3 }); // half-built: left three bays standing
    return { screen: SCREEN_BUILD };
  }
  if (name === 'test') {
    buildSolution(world);
    world.ball.landed = false;
    for (let i = 0; i < 2.0 / STEP; i += 1) stepWorld(world, STEP);
    return { screen: SCREEN_TEST };
  }
  // 'win': solve, drop, run until the cargo settles on the span.
  buildSolution(world);
  world.ball.landed = false;
  let dropped = false;
  for (let i = 0; i < 10 / STEP; i += 1) {
    stepWorld(world, STEP);
    const n = world.ball.node;
    if (n.y > 120) dropped = true;
    const still = Math.abs(n.x - n.px) < 0.4 && Math.abs(n.y - n.py) < 0.4;
    if (dropped && still) break;
  }
  return { screen: SCREEN_WIN };
}
