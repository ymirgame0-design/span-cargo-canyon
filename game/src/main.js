// Boot and the one loop. Build screen turns drags into beams; test screen drops the cargo onto the
// span and runs the real Verlet sim until the cargo settles (held = win, fell = fail). Screens:
// title, build, test, win/fail. Stepped in fixed 1/120 s slices from a seeded canyon, so a staged
// screenshot reproduces byte for byte.
//
// ?seed=N fixes the canyon. ?shot=build|test|win stages that scene, paints twice, sets __shotReady.
import { MATERIAL_ORDER, SCREEN_BUILD, SCREEN_FAIL, SCREEN_TEST, SCREEN_TITLE, SCREEN_WIN, SNAP, STEP } from './config.js';
import { buildLevel, beamCost } from './level.js';
import { makeBeam, makeNode, stepWorld } from './physics.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function freshGame(screen = SCREEN_TITLE) {
  return { world: buildLevel(seed), screen, material: 'wood', time: 0, goalPulse: 0, failReason: '', hover: null, hasDropped: false };
}

let game = freshGame();
function announce(msg) { status.textContent = msg; }

function jointNear(world, p, snap) {
  let best = null, bd = snap;
  for (const n of world.nodes) {
    if (world.ball && n === world.ball.node) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function enroll(world, p, fixed = false) { const n = makeNode(p.x, p.y, fixed); world.nodes.push(n); return n; }
function matKey(k) { return MATERIAL_ORDER.includes(k) ? k : 'wood'; }

function tryBuild(world, from, to, material) {
  const a = jointNear(world, from, SNAP) || enroll(world, from);
  const b = jointNear(world, to, SNAP) || enroll(world, to);
  if (a === b) return false;
  if (Math.hypot(a.x - b.x, a.y - b.y) < 26) return false;
  const cost = beamCost(a, b, material);
  if (world.budget.spent + cost > world.budget.total) return false;
  world.beams.push(makeBeam(a, b, matKey(material)));
  world.budget.spent += cost;
  return true;
}

function beamAt(world, p) {
  let hit = null, bd = 12;
  for (const beam of world.beams) {
    if (beam.broken) continue;
    const d = distSeg(p.x, p.y, beam.a.x, beam.a.y, beam.b.x, beam.b.y);
    if (d < bd) { bd = d; hit = beam; }
  }
  return hit;
}
function distSeg(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const l2 = abx * abx + aby * aby || 1;
  let t = ((px - ax) * abx + (py - ay) * aby) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

/** Win when the cargo has settled above the rim (the span is holding it); fail when it fell in. */
function cargoOutcome(world, hasDropped) {
  const n = world.ball.node;
  if (!hasDropped) return null;
  if (n.y > world.rimY + 90) return SCREEN_FAIL;
  const still = Math.abs(n.x - n.px) < 0.5 && Math.abs(n.y - n.py) < 0.5;
  if (still && n.y < world.goalY) return SCREEN_WIN;
  return null;
}

function rebuildKeepBeams() {
  const beams = game.world.beams.map((b) => ({ ax: b.a.x, ay: b.a.y, af: b.a.fixed, bx: b.b.x, by: b.b.y, bf: b.b.fixed, material: b.material }));
  const budget = { ...game.world.budget };
  const screen = game.screen, material = game.material;
  game = freshGame(screen);
  game.material = material;
  for (const b of beams) {
    const a = enroll(game.world, { x: b.ax, y: b.ay }, b.af);
    const c = enroll(game.world, { x: b.bx, y: b.by }, b.bf);
    game.world.beams.push(makeBeam(a, c, b.material));
  }
  game.world.budget = budget;
}

function ui() {
  return { screen: game.screen, material: game.material, time: game.time, goalPulse: game.goalPulse, failReason: game.failReason, hover: game.hover, cargo: game.world.ball.node, goalY: game.world.goalY };
}

function runShot(name) {
  const scene = stageShot(name, game);
  game.screen = scene.screen;
  let painted = 0;
  (function paint() {
    renderer.draw(game.world, ui());
    if (++painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    if (game.screen !== SCREEN_BUILD) return;
    const beam = beamAt(game.world, input.pointer);
    if (beam) {
      beam.broken = true;
      game.world.budget.spent = Math.max(0, game.world.budget.spent - beamCost(beam.a, beam.b, beam.material));
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    game.time += dt;
    game.goalPulse += dt * 3;

    const key = input.takeKey();
    const drag = input.takeDrag();

    if (key === 'n' || key === 'N') { game = freshGame(SCREEN_BUILD); announce('New canyon. Drag to build.'); }
    else if (key === 'r' || key === 'R') { rebuildKeepBeams(); announce('Reset the cargo to the sky.'); }

    if (game.screen === SCREEN_TITLE) {
      if (key === ' ' || drag) { game.screen = SCREEN_BUILD; announce('Build: drag between joints to place beams. Space drops the cargo.'); }
    } else if (game.screen === SCREEN_BUILD) {
      if (key === '1') game.material = MATERIAL_ORDER[0];
      if (key === '2') game.material = MATERIAL_ORDER[1];
      if (key === '3') game.material = MATERIAL_ORDER[2];
      if (drag) { if (!tryBuild(game.world, drag.from, drag.to, game.material)) announce('Cannot place that beam (too short or over budget).'); }
      if (key === ' ') {
        // Put the cargo back up top and drop it: the test.
        game.world.ball.node.x = game.world.cargoStart.x; game.world.ball.node.y = game.world.cargoStart.y;
        game.world.ball.node.px = game.world.ball.node.x; game.world.ball.node.py = game.world.ball.node.y;
        game.world.ball.landed = false; game.hasDropped = false;
        game.screen = SCREEN_TEST; announce('Dropping the cargo…');
      }
      game.hover = (input.pointer.down && input.pressed)
        ? { from: input.pressed, to: input.pointer, material: game.material, ok: true, pointer: input.pointer }
        : null;
    } else if (game.screen === SCREEN_TEST) {
      accumulator += dt;
      let guard = 0;
      while (accumulator >= STEP && guard < 8) { stepWorld(game.world, STEP); accumulator -= STEP; guard += 1; }
      if (game.world.ball.node.y > 120) game.hasDropped = true;
      const out = cargoOutcome(game.world, game.hasDropped);
      if (out === SCREEN_WIN) { game.screen = SCREEN_WIN; announce('Held! The span carried the cargo.'); }
      else if (out === SCREEN_FAIL) { game.screen = SCREEN_FAIL; game.failReason = 'The span gave way — the cargo fell into the canyon.'; announce('The span failed.'); }
      if (key === ' ' || drag) { rebuildKeepBeams(); announce('Back to build.'); }
    } else { // WIN or FAIL
      if (key === ' ' || drag) { game = freshGame(SCREEN_BUILD); announce('Build again.'); }
    }

    renderer.draw(game.world, ui());
  }

  announce('SPAN. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
