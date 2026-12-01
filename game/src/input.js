// Keyboard + mouse, in field coordinates. The game reads this, never the DOM
// events directly, so the autopilot in shots.js can drive the same input.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 480, y: 200, down: false, moved: false },
    pressed: new Set(),
  };

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 960, rect.height / 540);
    const ox = (rect.width - 960 * scale) / 2;
    const oy = (rect.height - 540 * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toField(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.moved = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toField(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.moved = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  return input;
}

export function axis(input, negative, positive) {
  const left = input.keys.has(negative) ? 1 : 0;
  const right = input.keys.has(positive) ? 1 : 0;
  return right - left;
}

export function consumePress(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}

export function clearPresses(input) {
  input.pressed.clear();
}
