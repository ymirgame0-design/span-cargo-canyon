// Canvas renderer: draws sky, terrain, cargo points, the drop cursor and target gauge.
import { COLORS, VIEW } from './config.js';

function rounded(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, COLORS.sky);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // slow dust motes for depth
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#9fd6ff';
  for (let i = 0; i < 40; i++) {
    const x = (i * 137 + t * 12) % VIEW.w;
    const y = (i * 89 + Math.sin(t * 0.4 + i) * 20 + 120) % (VIEW.h - 120);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

export function drawTerrain(ctx, level) {
  for (const r of level.terrain) {
    ctx.fillStyle = COLORS.rock;
    rounded(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.fillStyle = COLORS.rockLit;
    ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, 4);
  }
  for (const p of level.pegs) {
    ctx.fillStyle = COLORS.rockLit;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTarget(ctx, level, fillFrac) {
  const t = level.target;
  const full = fillFrac >= 0.72;

  // tray backdrop, lifted off the rock so it reads at a glance
  ctx.save();
  ctx.fillStyle = full ? 'rgba(71,209,138,0.20)' : 'rgba(29,92,60,0.24)';
  rounded(ctx, t.x - 6, t.y - 6, t.w + 12, t.h + 12, 10);
  ctx.fill();
  ctx.restore();

  // fill gauge rises from the tray floor
  const h = Math.max(0, Math.min(1, fillFrac)) * t.h;
  if (h > 1) {
    ctx.fillStyle = COLORS.target;
    ctx.globalAlpha = 0.55;
    rounded(ctx, t.x, t.y + (t.h - h), t.w, h, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // bright rim, thicker when the goal is met
  ctx.strokeStyle = full ? COLORS.target : COLORS.warn;
  ctx.lineWidth = full ? 2.5 : 1.5;
  ctx.globalAlpha = 0.9;
  rounded(ctx, t.x - 6, t.y - 6, t.w + 12, t.h + 12, 10);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // goal ticks: three marks showing where 72% sits
  ctx.fillStyle = COLORS.target;
  ctx.globalAlpha = 0.5;
  for (let i = 1; i <= 3; i++) {
    const ty = t.y + t.h - (t.h * (i / 4));
    ctx.fillRect(t.x + t.w - 14, ty, 10, 1);
  }
  ctx.globalAlpha = 1;
}

export function drawCargo(ctx, points) {
  for (const p of points) {
    if (p.kind === 'anchor') {
      ctx.fillStyle = COLORS.crateEdge;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.fillStyle = COLORS.cargo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.crateEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawCursor(ctx, input, ready) {
  ctx.strokeStyle = ready ? COLORS.hud : COLORS.warn;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(input.x - 14, input.y);
  ctx.lineTo(input.x + 14, input.y);
  ctx.moveTo(input.x, input.y - 14);
  ctx.lineTo(input.x, input.y + 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(input.x, input.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, hud) {
  ctx.fillStyle = COLORS.hud;
  ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SPAN · CARGO CANYON`, 28, 40);

  ctx.font = '400 15px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = COLORS.hud;
  ctx.fillText(`drops ${hud.drops}   settled ${hud.settled}   fill ${Math.round(hud.fill * 100)}%`, 28, 66);

  ctx.textAlign = 'right';
  ctx.fillStyle = hud.fill >= 0.72 ? COLORS.target : COLORS.warn;
  ctx.font = '700 18px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(hud.fill >= 0.72 ? 'TARGET MET' : `goal ${Math.round(hud.fill * 100)} / 72%`, VIEW.w - 28, 40);
  ctx.textAlign = 'left';
}

export function drawBanner(ctx, text, tone) {
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(8,14,20,0.8)';
  rounded(ctx, VIEW.w / 2 - 260, VIEW.h / 2 - 60, 520, 120, 16);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = tone === 'win' ? COLORS.target : COLORS.hud;
  ctx.font = '700 34px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.w / 2, VIEW.h / 2 + 10);
  ctx.textAlign = 'left';
  ctx.restore();
}
