// Keyboard input for two players on one keyboard, plus the shared menu keys.
// Each frame the game reads a snapshot: held directions and edge-triggered
// presses (a press is true only on the frame its key went down).

// Player 1 (Koba): A/D move, W jump, S block, F punch, G kick, H special.
// Player 2 (Sira): arrows move/jump/block, Comma punch, Period kick, Slash special.
const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const state = {
    p1: blankPad(),
    p2: blankPad(),
    anyKey: false,
    pause: false,
    rematch: false,
    mute: false,
    help: false,
  };

  function blankPad() {
    return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  }

  function fill(pad, map) {
    pad.left = held.has(map.left);
    pad.right = held.has(map.right);
    pad.jump = pressed.has(map.jump);
    pad.block = held.has(map.block);
    pad.punch = pressed.has(map.punch);
    pad.kick = pressed.has(map.kick);
    pad.special = pressed.has(map.special);
  }

  return {
    state,
    attach() {
      window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
        if (!e.repeat) pressed.add(e.code);
        held.add(e.code);
        state.anyKey = true;
        if (e.code === 'Escape') state.pause = true;
        if (e.code === 'KeyR') state.rematch = true;
        if (e.code === 'KeyM') state.mute = true;
        if (e.code === 'KeyH') state.help = true;
      });
      window.addEventListener('keyup', (e) => held.delete(e.code));
      window.addEventListener('blur', () => held.clear());
    },
    // Read this frame's snapshot, then clear the edge-triggered presses.
    poll() {
      fill(state.p1, P1_KEYS);
      fill(state.p2, P2_KEYS);
      pressed.clear();
      return state;
    },
    // Clear one-shot menu flags after the game has acted on them.
    clearMenuFlags() {
      state.anyKey = false;
      state.pause = false;
      state.rematch = false;
      state.mute = false;
      state.help = false;
    },
  };
}
