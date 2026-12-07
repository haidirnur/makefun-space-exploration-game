// VOID CHART — keyboard and mouse input. WASD / arrows thrust the ship,
// click sets an autopilot waypoint, R restarts, P pauses, M mutes.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    clickX: null,
    clickY: null,
    clicked: false,
    restart: false,
    pause: false,
    mute: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function onKeyDown(e) {
    if (keyMap[e.code] !== undefined) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'KeyR') input.restart = true;
    if (e.code === 'KeyP') input.pause = true;
    if (e.code === 'KeyM') input.mute = true;
  }

  function onKeyUp(e) {
    if (keyMap[e.code] !== undefined) input[keyMap[e.code]] = false;
  }

  function onMouse(e) {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouse);
  return input;
}

// Edge-triggered flags are consumed once per frame by the game loop.
export function consumeEdges(input) {
  const edges = { restart: input.restart, pause: input.pause, mute: input.mute, clicked: input.clicked };
  input.restart = false;
  input.pause = false;
  input.mute = false;
  input.clicked = false;
  return edges;
}
