// Tunables for SPAN: Truss & Tumble. The stage is a fixed 1280x720 logical canvas, scaled to the
// window, so the game renders the same on every screen and every screenshot frame is predictable.
export const STAGE = { w: 1280, h: 720 };

// Simulated seconds per physics step and how many solver iterations each step runs. The loop feeds
// real time in fixed STEP slices, so the sim never drifts with frame rate.
export const STEP = 1 / 120;
export const SUBSTEPS = 2;
export const SOLVER_ITERATIONS = 12;
export const GRAVITY = 1500; // px / s^2 downward
export const DAMPING = 0.999; // velocity retained per Verlet step
export const MAX_FRAME = 0.25; // a hidden tab is not replayed

// Building rules
export const SNAP = 22; // px: a press within this of a joint connects to it instead of making one
export const MIN_BEAM = 26; // px: shorter drags are ignored
export const COST_UNIT = 40; // px of beam length per 1 credit of the material's cost
export const NODE_BASE_MASS = 3.0; // every joint weighs something, so free joints have inertia

// Cargo
export const BALL_RADIUS = 16;
export const BALL_MASS = 7;
export const BALL_REST = 0.55; // energy kept on a hard landing

// Build material catalogue. `cost` is credits per COST_UNIT of length; `density` is mass per px of
// beam (split across its two joints); `breakStrain` is the fraction a beam may stretch/compress
// before it snaps; `halfThick` is drawn and collided half-width.
export const MATERIALS = {
  wood: { key: 'wood', name: 'Wood', cost: 1.0, density: 0.020, stiffness: 1.0, breakStrain: 0.16, halfThick: 6, tensionOnly: false, color: '#9c6b3f', color2: '#6f4a2a', accent: '#c9a06a' },
  steel: { key: 'steel', name: 'Steel', cost: 2.4, density: 0.055, stiffness: 1.0, breakStrain: 0.28, halfThick: 5, tensionOnly: false, color: '#8794a3', color2: '#556170', accent: '#c3ccd8' },
  rope: { key: 'rope', name: 'Rope', cost: 0.5, density: 0.008, stiffness: 0.85, breakStrain: 0.42, halfThick: 3, tensionOnly: true, color: '#c9ad73', color2: '#8f7a4c', accent: '#e8d6a8' },
};
export const MATERIAL_ORDER = ['wood', 'steel', 'rope'];

export const SCREEN_TITLE = 'title';
export const SCREEN_BUILD = 'build';
export const SCREEN_TEST = 'test';
export const SCREEN_WIN = 'win';
export const SCREEN_FAIL = 'fail';
