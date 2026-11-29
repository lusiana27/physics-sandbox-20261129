// Input: mouse + keyboard, translated into game actions. The canvas keeps
// the pointer in world coordinates; the game decides what a click means
// based on the active tool. Dragging a plank previews its angle live.
export function createInput(canvas) {
  const input = {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    downX: 0,
    downY: 0,
    dragging: false,
    wheelSize: 1,
    keys: new Set(),
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toWorld(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    if (input.mouseDown) input.dragging = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toWorld(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.downX = p.x;
    input.downY = p.y;
    input.mouseDown = true;
    input.dragging = false;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    const p = toWorld(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const dir = event.deltaY > 0 ? 0.88 : 1.14;
    input.wheelSize = Math.max(0.5, Math.min(2.2, input.wheelSize * dir));
  }, { passive: false });
  window.addEventListener('keydown', (event) => {
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  return input;
}

export function dragAngle(input) {
  return Math.atan2(input.mouseY - input.downY, input.mouseX - input.downX);
}

export function dragLength(input) {
  const dx = input.mouseX - input.downX;
  const dy = input.mouseY - input.downY;
  return Math.sqrt(dx * dx + dy * dy);
}
