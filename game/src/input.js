// Pointer and keyboard input. The build screen wants a press, a drag and a release; the test
// screen wants one-shot keys. Everything is in stage coordinates (the canvas may be scaled).
import { STAGE } from './config.js';

export function createInput(canvas) {
  const pointer = { x: 0, y: 0, down: false };
  let pressedAt = null;
  let released = null;
  const keys = new Set();
  const oneShots = new Set();

  function toStage(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: (clientX - rect.left) * (STAGE.w / rect.width), y: (clientY - rect.top) * (STAGE.h / rect.height) };
  }

  canvas.addEventListener('pointerdown', (ev) => {
    try { canvas.setPointerCapture(ev.pointerId); } catch { /* some browsers refuse; harmless */ }
    const p = toStage(ev.clientX, ev.clientY);
    pointer.x = p.x; pointer.y = p.y; pointer.down = true;
    pressedAt = p;
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = toStage(ev.clientX, ev.clientY);
    pointer.x = p.x; pointer.y = p.y;
  });
  canvas.addEventListener('pointerup', (ev) => {
    const p = toStage(ev.clientX, ev.clientY);
    pointer.x = p.x; pointer.y = p.y; pointer.down = false;
    if (pressedAt) released = { from: pressedAt, to: p };
    pressedAt = null;
  });
  canvas.addEventListener('pointercancel', () => { pressedAt = null; pointer.down = false; });

  window.addEventListener('keydown', (ev) => {
    if (!keys.has(ev.key)) oneShots.add(ev.key);
    keys.add(ev.key);
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.key)) ev.preventDefault();
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.key));

  return {
    pointer,
    get pressed() { return pressedAt; },
    takeDrag() { const r = released; released = null; return r; },
    takeKey() { const k = oneShots.size ? [...oneShots][0] : null; oneShots.clear(); return k; },
    keys,
  };
}
