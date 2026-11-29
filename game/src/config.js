// Tunables kept in one place so the render pass, the level and the loop agree.
export const VIEW = { w: 1280, h: 720 };

export const COLORS = {
  sky: '#0e1a24',
  skyLow: '#16303c',
  rock: '#3a2c22',
  rockLit: '#5a4433',
  crate: '#c98b4b',
  crateEdge: '#7a4f24',
  cargo: '#e8c07a',
  target: '#47d18a',
  targetDim: '#1d5c3c',
  hud: '#e7f0f5',
  warn: '#f2b649',
  danger: '#e0563f',
};

// Physics feel.
export const STEP = 1 / 60;
export const MAX_STEPS = 5;
export const GOAL_FILL = 0.72;   // fraction of target volume to win
export const DROP_COOLDOWN = 0.22;
