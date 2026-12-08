// input.js — keyboard and mouse controls for NEON NIGHTS.
// Keys: Z / Left = left flipper, Slash / Right = right flipper,
// Space / Down = hold to charge the plunger, release to launch,
// X = nudge, R = restart, P = pause. The mouse mirrors the flippers
// (click left/right half) and the plunger (click the lane).
export function createInput() {
  return {
    leftFlipper: false,
    rightFlipper: false,
    launchHeld: false,
    launchPower: 0,
    launchReleased: false,
    launchPowerAtRelease: 0,
    nudgeX: 0,
    nudgeY: 0,
    nudgeCooldown: 0,
    restartQueued: false,
    pauseQueued: false,
    muteQueued: false,
    interacted: false,
  };
}

const LEFT_KEYS = new Set(['KeyZ', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['Slash', 'ArrowRight']);
const LAUNCH_KEYS = new Set(['Space', 'ArrowDown']);

// Wire the listeners onto the window and the canvas. Returns a
// cleanup function (not needed in the game, kept for completeness).
export function attachInput(input, canvas, launchChargeSeconds = 0.9) {
  function markInteracted() {
    input.interacted = true;
  }

  function onKeyDown(event) {
    if (LEFT_KEYS.has(event.code)) {
      input.leftFlipper = true;
      event.preventDefault();
    } else if (RIGHT_KEYS.has(event.code)) {
      input.rightFlipper = true;
      event.preventDefault();
    } else if (LAUNCH_KEYS.has(event.code)) {
      if (!input.launchHeld) {
        input.launchHeld = true;
        input.launchPower = 0;
      }
      event.preventDefault();
    } else if (event.code === 'KeyX') {
      tryNudge(input, 1);
    } else if (event.code === 'KeyR') {
      input.restartQueued = true;
    } else if (event.code === 'KeyP') {
      input.pauseQueued = true;
    } else if (event.code === 'KeyM') {
      input.muteQueued = true;
    }
    markInteracted();
  }

  function onKeyUp(event) {
    if (LEFT_KEYS.has(event.code)) {
      input.leftFlipper = false;
    } else if (RIGHT_KEYS.has(event.code)) {
      input.rightFlipper = false;
    } else if (LAUNCH_KEYS.has(event.code)) {
      if (input.launchHeld) {
        input.launchHeld = false;
        input.launchReleased = true;
        input.launchPowerAtRelease = input.launchPower;
        input.launchPower = 0;
      }
    }
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onMouseDown(event) {
    markInteracted();
    const point = canvasPoint(event);
    // The plunger lane is the right strip of the table.
    if (point.x > 650) {
      input.launchHeld = true;
      input.launchPower = 0;
      return;
    }
    if (point.x < canvas.width / 2) {
      input.leftFlipper = true;
    } else {
      input.rightFlipper = true;
    }
  }

  function onMouseUp(event) {
    const point = canvasPoint(event);
    if (input.launchHeld && point.x > 650) {
      input.launchHeld = false;
      input.launchReleased = true;
      input.launchPowerAtRelease = input.launchPower;
      input.launchPower = 0;
    }
    input.leftFlipper = false;
    input.rightFlipper = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
  };
}

// Charge the plunger while it is held. Call once per frame.
export function updateInput(input, dt, launchChargeSeconds = 0.9) {
  if (input.launchHeld) {
    input.launchPower = Math.min(1, input.launchPower + dt / launchChargeSeconds);
  }
  if (input.nudgeCooldown > 0) {
    input.nudgeCooldown -= dt;
  }
}

// A nudge shoves every live ball sideways a little. It has a one
// second cooldown so it can save a ball, not steer it forever.
export function tryNudge(input, direction = 1) {
  if (input.nudgeCooldown > 0) return false;
  input.nudgeCooldown = 1;
  input.nudgeX = 170 * direction;
  input.nudgeY = -60;
  return true;
}

// Take the pending nudge impulse, if any (consumed by the game loop).
export function consumeNudge(input) {
  if (input.nudgeX === 0 && input.nudgeY === 0) return null;
  const impulse = { x: input.nudgeX, y: input.nudgeY };
  input.nudgeX = 0;
  input.nudgeY = 0;
  return impulse;
}

// Take a queued launch release, if any (consumed by the game loop).
export function consumeLaunch(input) {
  if (!input.launchReleased) return null;
  input.launchReleased = false;
  return input.launchPowerAtRelease;
}

// Take a queued restart request, if any.
export function consumeRestart(input) {
  if (!input.restartQueued) return false;
  input.restartQueued = false;
  return true;
}

// Take a queued pause request, if any.
export function consumePause(input) {
  if (!input.pauseQueued) return false;
  input.pauseQueued = false;
  return true;
}

// Take a queued mute toggle, if any.
export function consumeMute(input) {
  if (!input.muteQueued) return false;
  input.muteQueued = false;
  return true;
}
