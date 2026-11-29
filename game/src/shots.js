// Screenshot staging: ?shot=build|test|win freezes the sim in a scripted state and
// sets window.__shotReady so the capture harness knows the frame is stable.
import { STEP } from './config.js';

export function parseShot() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  const seed = parseInt(q.get('seed') || '1', 10) || 1;
  return { shot, seed };
}

// Run the sim headlessly for n fixed steps with a scripted input generator.
export function simulate(game, steps, driver) {
  for (let i = 0; i < steps; i++) {
    if (driver) driver(game, i);
    game.update(STEP);
  }
}

// Scripted scenes matching shots.json: build = title-ish empty board,
// test = a few drops mid-flight, win = target filled past the goal.
export function stage(game, name, seed) {
  if (name === 'build') {
    simulate(game, 30, null);
    return 'SPAN · CARGO CANYON';
  }
  if (name === 'test') {
    let dropped = 0;
    simulate(game, 160, (g, i) => {
      if (i % 26 === 0 && dropped < 5) {
        g.dropAt(220 + ((dropped * 173) % 840), 70);
        dropped++;
      }
    });
    return null;
  }
  if (name === 'win') {
    let dropped = 0;
    simulate(game, 520, (g, i) => {
      if (i % 22 === 0 && dropped < 22) {
        const spread = 600 + Math.sin(seed + dropped) * 70;
        g.dropAt(spread, 70);
        dropped++;
      }
    });
    return 'CARGO SETTLED — TARGET MET';
  }
  return null;
}
