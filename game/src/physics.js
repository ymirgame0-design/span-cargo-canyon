// Verlet physics core: points, distance constraints, and a world that
// resolves contacts against static terrain. No library, plain ES module.

export class Point {
  constructor(x, y, pinned = false, radius = 6, kind = 'block') {
    this.x = x; this.y = y;
    this.px = x; this.py = y;
    this.ax = 0; this.ay = 0;
    this.pinned = pinned;
    this.radius = radius;
    this.kind = kind;
    this.mass = radius * radius * 0.02 + 1;
  }
  integrate(dt) {
    if (this.pinned) return;
    const vx = (this.x - this.px) * 0.999;
    const vy = (this.y - this.py) * 0.999;
    this.px = this.x; this.py = this.y;
    this.x += vx + this.ax * dt * dt;
    this.y += vy + (this.ay + GRAVITY) * dt * dt;
    this.ax = 0; this.ay = 0;
  }
}

export const GRAVITY = 1400;

export class Constraint {
  constructor(a, b, rest = null, stiff = 1) {
    this.a = a; this.b = b;
    this.stiff = stiff;
    this.rest = rest === null ? Math.hypot(a.x - b.x, a.y - b.y) : rest;
  }
  solve() {
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    const diff = ((dist - this.rest) / dist) * 0.5 * this.stiff;
    const ox = dx * diff, oy = dy * diff;
    if (!this.a.pinned) { this.a.x += ox; this.a.y += oy; }
    if (!this.b.pinned) { this.b.x -= ox; this.b.y -= oy; }
  }
}

export class World {
  constructor(terrain) {
    this.points = [];
    this.constraints = [];
    this.terrain = terrain || []; // [{x,y,w,h}]
    this.contacts = 0;
  }
  add(p) { this.points.push(p); return p; }
  link(a, b, rest, stiff) { this.constraints.push(new Constraint(a, b, rest, stiff)); return this; }
  step(dt) {
    this.contacts = 0;
    for (const p of this.points) p.integrate(dt);
    for (let i = 0; i < 3; i++) {
      for (const c of this.constraints) c.solve();
      this.resolveTerrain();
    }
  }
  resolveTerrain() {
    for (const p of this.points) {
      if (p.pinned) continue;
      for (const r of this.terrain) {
        const nx = Math.max(r.x, Math.min(p.x, r.x + r.w));
        const ny = Math.max(r.y, Math.min(p.y, r.y + r.h));
        const dx = p.x - nx, dy = p.y - ny;
        const d2 = dx * dx + dy * dy;
        if (d2 < p.radius * p.radius) {
          const d = Math.sqrt(d2) || 0.0001;
          if (d2 === 0) { p.y = r.y - p.radius; continue; }
          const push = (p.radius - d);
          p.x += (dx / d) * push;
          p.y += (dy / d) * push;
          // friction: bleed horizontal velocity on resting contact
          p.px += (p.x - p.px) * 0.12;
          this.contacts++;
        }
      }
    }
  }
}
