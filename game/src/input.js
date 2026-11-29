// Pointer + keyboard, normalized to the canvas coordinate space.
export function attachInput(canvas, view) {
  const state = { x: view.w * 0.5, y: 120, down: false, space: false, keyDrop: false };

  function toCanvas(ev) {
    const rect = canvas.getBoundingClientRect();
    const sx = view.w / rect.width;
    const sy = view.h / rect.height;
    state.x = (ev.clientX - rect.left) * sx;
    state.y = (ev.clientY - rect.top) * sy;
  }

  canvas.addEventListener('pointermove', toCanvas);
  canvas.addEventListener('pointerdown', (ev) => { state.down = true; toCanvas(ev); });
  canvas.addEventListener('pointerup', () => { state.down = false; });
  canvas.addEventListener('pointerleave', () => { state.down = false; });

  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space') { ev.preventDefault(); state.space = true; state.keyDrop = true; }
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') state.space = false;
  });

  return state;
}
