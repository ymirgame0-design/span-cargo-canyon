// Level: a canyon of stacked rock ledges with a cargo target pit at the bottom.
// terrain rects are static and the only collision surface; the target sits in a notch.
import { range, pick } from './random.js';

export function buildLevel(rng, view) {
  const terrain = [];
  const floorY = view.h - 46;

  // floor slab split around a target pit so cargo can settle into it
  const pitW = 190;
  const pitX = Math.round(view.w * 0.5 - pitW / 2);
  terrain.push({ x: 0, y: floorY, w: pitX - 40, h: 46 });
  terrain.push({ x: pitX + pitW + 40, y: floorY, w: view.w - (pitX + pitW + 40), h: 46 });

  // target floor: a shallow tray the cargo falls into
  terrain.push({ x: pitX, y: floorY + 20, w: pitW, h: 26 });

  // side walls funnel the drops toward the pit
  terrain.push({ x: 60, y: 190, w: 24, h: 360, lean: 1 });
  terrain.push({ x: view.w - 84, y: 190, w: 24, h: 360, lean: -1 });

  // mid ledges at varied heights, alternating sides, so cargo bounces naturally
  let y = 240;
  let side = 0;
  const ledges = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < ledges; i++) {
    const w = range(rng, 120, 210);
    const x = side === 0 ? range(rng, 130, view.w * 0.44) : range(rng, view.w * 0.5, view.w - 200);
    terrain.push({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: 22 });
    y += range(rng, 78, 118);
    side = side === 0 ? 1 : 0;
    if (y > floorY - 90) break;
  }

  // decorative pegs: small blocks that add chaos without blocking the pit
  const pegs = [];
  for (let i = 0; i < 4; i++) {
    pegs.push({
      x: range(rng, 150, view.w - 150),
      y: range(rng, 150, floorY - 120),
      r: range(rng, 8, 15),
    });
  }

  return {
    terrain,
    pegs,
    target: { x: pitX + 18, y: floorY - 26, w: pitW - 36, h: 30 },
    floorY,
    spawnY: 46,
    palette: pick(rng, ['dusk', 'rust', 'slate']),
  };
}
