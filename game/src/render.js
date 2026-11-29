// Canvas renderer for SPAN. It draws a layered dusk canyon (parallax ridges, gradient sky, sun), the
// terrain posts, the player's beams coloured by material and tinted red as they strain, the joints,
// the cargo ball with a highlight, the goal cup, and a compact HUD with the credit meter. Every
// screen (title, build, test, win, fail) draws over the same world so the scene never jumps.
import { MATERIALS, MATERIAL_ORDER, SCREEN_BUILD, SCREEN_FAIL, SCREEN_TEST, SCREEN_TITLE, SCREEN_WIN, STAGE } from './config.js';


export { SCREEN_BUILD, SCREEN_FAIL, SCREEN_TEST, SCREEN_TITLE, SCREEN_WIN };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(STAGE.w * dpr);
    canvas.height = Math.round(STAGE.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    draw(world, ui) {
      drawSky(ctx, ui.time || 0);
      drawTerrain(ctx, world);
      drawGoal(ctx, world, ui.goalPulse || 0);
      drawBeams(ctx, world, ui.hover);
      drawBall(ctx, world);
      drawCursor(ctx, ui);
      drawHud(ctx, world, ui);
      drawOverlay(ctx, world, ui);
    },
  };
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE.h);
  g.addColorStop(0, '#1b2440');
  g.addColorStop(0.45, '#3a3556');
  g.addColorStop(0.75, '#7a4a5a');
  g.addColorStop(1, '#c77b5a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);

  // Sun low on the horizon, a soft disk.
  const sunY = 300;
  const rg = ctx.createRadialGradient(900, sunY, 10, 900, sunY, 220);
  rg.addColorStop(0, 'rgba(255,214,150,0.9)');
  rg.addColorStop(0.25, 'rgba(255,180,120,0.35)');
  rg.addColorStop(1, 'rgba(255,180,120,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  ctx.beginPath();
  ctx.arc(900, sunY, 54, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,236,196,0.95)';
  ctx.fill();

  // Three parallax ridges.
  ridge(ctx, 470, '#2b2f4a', 0.5, t);
  ridge(ctx, 540, '#232741', 0.9, t * 1.4);
  ridge(ctx, 610, '#1b1e33', 1.3, t * 1.9);
}

function ridge(ctx, baseY, color, freq, phase) {
  ctx.beginPath();
  ctx.moveTo(0, STAGE.h);
  for (let x = 0; x <= STAGE.w; x += 40) {
    const y = baseY + Math.sin((x * 0.004 * freq) + phase) * 26 + Math.sin(x * 0.011 * freq + phase * 2) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(STAGE.w, STAGE.h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawTerrain(ctx, world) {
  const polys = world.polygons || [];
  for (const pts of polys) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    const top = pts.reduce((m, p) => Math.min(m, p[1]), Infinity);
    const g = ctx.createLinearGradient(0, top, 0, STAGE.h);
    g.addColorStop(0, '#3c3350');
    g.addColorStop(0.15, '#2f2942');
    g.addColorStop(1, '#16121f');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(150,120,180,0.5)';
    ctx.stroke();
    // Grass/moss cap on the top edge.
    ctx.beginPath();
    const sorted = [...pts].slice(0, 2);
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(120,170,120,0.55)';
    ctx.stroke();
  }

  // Anchor rings.
  for (const n of world.anchors || []) {
    ctx.beginPath();
    ctx.arc(n.x, n.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,16,28,0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d9b46a';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(n.x, n.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#f4dca0';
    ctx.fill();
  }
}

function beamColor(materialKey, strain) {
  const m = MATERIALS[materialKey];
  if (strain > 0.72) return { body: '#e2564a', edge: '#a5302a' };
  if (strain > 0.4) return { body: '#e7a24a', edge: '#b4722a' };
  return { body: m.color, edge: m.color2 };
}

function drawBeams(ctx, world, hover) {
  for (const beam of world.beams) {
    if (beam.broken) continue;
    const { a, b } = beam;
    const strain = Math.min(1, Math.abs(beam.stretch) / (beam.breakStrain || 0.2));
    const col = beamColor(beam.material, strain);
    ctx.lineCap = 'round';
    ctx.lineWidth = beam.halfThick * 2 + 2;
    ctx.strokeStyle = col.edge;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.lineWidth = beam.halfThick * 2;
    ctx.strokeStyle = col.body;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Highlight along the top for a little roundness.
    ctx.lineWidth = Math.max(1, beam.halfThick * 0.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - beam.halfThick * 0.4);
    ctx.lineTo(b.x, b.y - beam.halfThick * 0.4);
    ctx.stroke();
  }

  // Joints on the free ends (anchors already drawn by terrain).
  for (const n of world.nodes) {
    if (n.fixed) continue;
    ctx.beginPath();
    ctx.arc(n.x, n.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#241d10';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e9cd8a';
    ctx.stroke();
  }

  // Ghost preview of the drag in progress.
  if (hover && hover.from && hover.to) {
    const m = MATERIALS[hover.material] || MATERIALS.wood;
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = m.halfThick * 2;
    ctx.strokeStyle = hover.ok ? 'rgba(160,220,150,0.8)' : 'rgba(226,86,74,0.8)';
    ctx.beginPath();
    ctx.moveTo(hover.from.x, hover.from.y);
    ctx.lineTo(hover.to.x, hover.to.y);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(`${hover.cost} cr`, hover.to.x + 10, hover.to.y - 10);
  }
}

function drawBall(ctx, world) {
  const ball = world.ball;
  if (!ball) return;
  const n = ball.node;
  const R = ball.radius || 30;
  // A wooden crate the cargo rides in, with iron banding and a highlight — reads as heavy.
  const half = R;
  ctx.save();
  ctx.translate(n.x, n.y);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(0, half + 8, half * 0.9, 7, 0, 0, Math.PI * 2); ctx.fill();
  // body
  const g = ctx.createLinearGradient(-half, -half, half, half);
  g.addColorStop(0, '#b07a41'); g.addColorStop(0.5, '#8a5a2c'); g.addColorStop(1, '#5f3d1c');
  ctx.fillStyle = g;
  roundRect(ctx, -half, -half, half * 2, half * 2, 6); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3c2712'; ctx.stroke();
  // plank lines
  ctx.strokeStyle = 'rgba(60,39,18,0.55)'; ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.moveTo(-half, i * half * 0.5); ctx.lineTo(half, i * half * 0.5); ctx.stroke(); }
  // iron bands
  ctx.strokeStyle = '#3b4149'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-half + 8, -half); ctx.lineTo(-half + 8, half); ctx.moveTo(half - 8, -half); ctx.lineTo(half - 8, half); ctx.stroke();
  // "CRATE" stencil
  ctx.fillStyle = 'rgba(255,236,196,0.7)'; ctx.font = '700 11px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CARGO', 0, 4);
  ctx.restore();
}

function drawGoal(ctx, world, pulse) {
  // A dashed success line across the gap at goalY: keep the cargo above this and the span holds.
  const y = world.goalY || 390;
  const L = world.leftEdgeX, R = world.rightEdgeX;
  ctx.save();
  ctx.globalAlpha = 0.6 + Math.sin(pulse) * 0.2;
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#79e39a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(121,227,154,0.9)';
  ctx.font = '700 13px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEEP CARGO ABOVE THIS LINE', (L + R) / 2, y - 10);
  ctx.restore();
}

function drawCursor(ctx, ui) {
  if (!ui.hover || !ui.hover.pointer) return;
  const p = ui.hover.pointer;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawHud(ctx, world, ui) {
  ctx.save();
  ctx.font = '700 20px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4ecd8';
  ctx.fillText('SPAN', 28, 44);
  ctx.font = '500 13px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244,236,216,0.6)';
  ctx.fillText('Cargo Canyon — span the gap, hold the drop', 28, 64);

  // Credit meter.
  const spent = world.budget.spent, total = world.budget.total;
  const left = Math.max(0, total - spent);
  const mx = 28, my = 84, mw = 240, mh = 14;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, mx, my, mw, mh, 7); ctx.fill();
  const frac = Math.min(1, left / total);
  const g = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  g.addColorStop(0, frac > 0.3 ? '#7ce39a' : '#e2564a');
  g.addColorStop(1, frac > 0.3 ? '#3fb56a' : '#a5302a');
  ctx.fillStyle = g;
  roundRect(ctx, mx, my, mw * frac, mh, 7); ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`${left} / ${total} cr`, mx + mw + 14, my + 12);

  // Material picker.
  MATERIAL_ORDER.forEach((key, i) => {
    const m = MATERIALS[key];
    const bx = 28 + i * 96;
    const by = 112;
    const sel = (ui.material || 'wood') === key;
    ctx.globalAlpha = sel ? 1 : 0.6;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, bx, by, 88, 30, 8); ctx.fill();
    ctx.fillStyle = m.color;
    roundRect(ctx, bx + 6, by + 8, 20, 14, 3); ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${m.name}`, bx + 32, by + 19);
    ctx.font = '500 10px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(244,236,216,0.55)';
    ctx.fillText(`${m.cost.toFixed(1)}×`, bx + 32, by + 30);
    ctx.globalAlpha = 1;
  });
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawOverlay(ctx, world, ui) {
  const screen = ui.screen;
  if (screen === SCREEN_TITLE) {
    scrim(ctx, 0.55);
    centerText(ctx, 'SPAN', 'Cargo Canyon', 'Drag between joints to build a truss across the canyon. When you drop the cargo, keep it above the green line — or the whole span snaps.', 'Click or press Space to build', '#f4ecd8');
    return;
  }
  if (screen === SCREEN_WIN) {
    scrim(ctx, 0.32);
    centerTextTop(ctx, 'NICE SPAN', 'Cargo held', `You spent ${world.budget.spent} of ${world.budget.total} credits. Press R to build again.`, 'R — rebuild   ·   N — new canyon', '#9cf0b4');
    return;
  }
  if (screen === SCREEN_FAIL) {
    scrim(ctx, 0.32);
    centerTextTop(ctx, 'SNAP', 'The truss gave way', ui.failReason || 'The cargo never held. Press R to try again.', 'R — rebuild   ·   N — new canyon', '#f0a09c');
    return;
  }
  if (screen === SCREEN_TEST) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, STAGE.w / 2 - 130, STAGE.h - 54, 260, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.font = '600 15px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Testing… click or press R to stop', STAGE.w / 2, STAGE.h - 32);
    ctx.restore();
    return;
  }
  // SCREEN_BUILD: a small hint line at the bottom.
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  roundRect(ctx, STAGE.w / 2 - 210, STAGE.h - 50, 420, 32, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,236,216,0.9)';
  ctx.font = '500 13px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Drag to build  ·  Right-click a beam to delete  ·  Space to test', STAGE.w / 2, STAGE.h - 29);
  ctx.restore();
}

function scrim(ctx, a) {
  ctx.fillStyle = `rgba(10,8,16,${a})`;
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
}

function centerText(ctx, big, sub, body, foot, color) {
  ctx.textAlign = 'center';
  ctx.fillStyle = color || '#f4ecd8';
  ctx.font = '800 78px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(big, STAGE.w / 2, STAGE.h / 2 - 70);
  ctx.font = '600 26px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#f4ecd8';
  ctx.fillText(sub, STAGE.w / 2, STAGE.h / 2 - 26);
  ctx.font = '500 17px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244,236,216,0.8)';
  wrapText(ctx, body, STAGE.w / 2, STAGE.h / 2 + 16, 560, 24);
  ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244,236,216,0.95)';
  ctx.fillText(foot, STAGE.w / 2, STAGE.h / 2 + 96);
}

// A banner near the top, so the world (the cargo on the span) stays visible below.
function centerTextTop(ctx, big, sub, body, foot, color) {
  ctx.textAlign = 'center';
  ctx.fillStyle = color || '#f4ecd8';
  ctx.font = '800 64px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(big, STAGE.w / 2, 150);
  ctx.font = '700 24px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#f4ecd8';
  ctx.fillText(sub, STAGE.w / 2, 188);
  ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244,236,216,0.82)';
  wrapText(ctx, body, STAGE.w / 2, 220, 560, 22);
  ctx.font = '600 15px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = 'rgba(244,236,216,0.95)';
  ctx.fillText(foot, STAGE.w / 2, 268);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w; y += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
