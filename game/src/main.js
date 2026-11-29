// SPAN — Cargo Canyon: drop cargo bundles into the canyon and settle them into the tray.
// Plain ES module, no library. Boots the canvas, runs a fixed-step loop, stages screenshots.
import { VIEW, STEP, MAX_STEPS, GOAL_FILL, DROP_COOLDOWN } from './config.js';
import { makeRng } from './random.js';
import { attachInput } from './input.js';
import { buildLevel } from './level.js';
import { World, Point } from './physics.js';
import { drawSky, drawTerrain, drawTarget, drawCargo, drawCursor, drawHud, drawBanner } from './render.js';
import { parseShot, stage } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const { shot, seed } = parseShot();
const rng = makeRng(seed);

const level = buildLevel(rng, VIEW);
const world = new World(level.terrain);
const input = attachInput(canvas, VIEW);

let drops = 0;
let settled = 0;
let cooldown = 0;
let elapsed = 0;
let banner = null;

function spawnBundle(x, y) {
  // a small verlet bundle: 3 points linked in a triangle so cargo tumbles
  const r = 9;
  const a = world.add(new Point(x - r, y, false, r, 'cargo'));
  const b = world.add(new Point(x + r, y, false, r, 'cargo'));
  const c = world.add(new Point(x, y + r * 1.6, false, r, 'cargo'));
  world.link(a, b, r * 2, 0.9);
  world.link(b, c, r * 1.8, 0.9);
  world.link(c, a, r * 1.8, 0.9);
  return [a, b, c];
}

function outOfBounds(p) {
  return p.y > VIEW.h + 200 || p.x < -200 || p.x > VIEW.w + 200;
}

function measureFill() {
  // Fill is the share of the tray's area the settled cargo covers: a point fully
  // inside counts once, a point on the lip counts half, so spill-over does not
  // inflate the gauge and the win lands where the tray actually looks full.
  const t = level.target;
  let weight = 0;
  for (const p of world.points) {
    const insideX = p.x > t.x + 2 && p.x < t.x + t.w - 2;
    const insideY = p.y > t.y - 2 && p.y < t.y + t.h + 10;
    if (insideX && insideY) weight += 1;
    else if (p.x > t.x - 12 && p.x < t.x + t.w + 12 && p.y > t.y - 12 && p.y < t.y + t.h + 16) weight += 0.5;
  }
  // ~3 stacked layers of a 3-point bundle fill the tray; 44 is the tuned cap.
  return Math.min(1, weight / 44);
}

function dropAt(x, y) {
  if (cooldown > 0) return false;
  cooldown = DROP_COOLDOWN;
  spawnBundle(Math.max(120, Math.min(VIEW.w - 120, x)), y);
  drops++;
  return true;
}

const game = {
  update(dt) {
    world.step(dt);
    cooldown = Math.max(0, cooldown - dt);
    elapsed += dt;

    // cull runaway points and count settled cargo
    for (let i = world.points.length - 1; i >= 0; i--) {
      if (outOfBounds(world.points[i])) world.points.splice(i, 1);
    }
    settled = world.points.length;
    const fill = measureFill();
    if (fill >= GOAL_FILL && !banner) {
      banner = { text: 'CARGO SETTLED — TARGET MET', tone: 'win' };
      // hold the moment briefly, then clear so the player can keep stacking
      setTimeout(() => { banner = null; }, 2600);
    }
  },
  dropAt,
  get fill() { return measureFill(); },
};

function render() {
  drawSky(ctx, elapsed);
  drawTerrain(ctx, level);
  drawTarget(ctx, level, game.fill);
  drawCargo(ctx, world.points);
  drawCursor(ctx, input, cooldown <= 0);
  drawHud(ctx, { drops, settled, fill: game.fill });
  if (banner) drawBanner(ctx, banner.text, banner.tone);
}

// Screenshot mode: freeze a staged frame and mark ready, no rAF loop.
if (shot) {
  const text = stage(game, shot, seed);
  if (text && shot === 'build') drawBanner(ctx, text, 'info');
  else if (text) banner = { text, tone: 'win' };
  render();
  window.__shotReady = true;
} else {
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;

    if (input.down || input.space) dropAt(input.x, input.y);
    input.keyDrop = false;

    let steps = 0;
    while (acc >= STEP && steps < MAX_STEPS) {
      game.update(STEP);
      acc -= STEP;
      steps++;
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
