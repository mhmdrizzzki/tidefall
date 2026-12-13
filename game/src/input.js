// input.js — keyboard and mouse, gathered in one place and read as intent. A module asks for a click
// or a held key once a frame; nothing here knows what a click means, so the screens stay in charge.

/**
 * Wires the canvas for pointer and key events and returns a reader. The reader holds the live pointer
 * position, a queue of clicks since the last read, and the keys currently held.
 */
export function createInput(canvas) {
  const state = {
    pointer: { x: 0, y: 0, inside: false },
    clicks: [],
    keys: new Set(),
    pressed: new Set(),
    mouseDown: false,
  };

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    state.pointer.x = p.x;
    state.pointer.y = p.y;
    state.pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    state.pointer.inside = false;
    state.mouseDown = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    state.pointer.x = p.x;
    state.pointer.y = p.y;
    state.pointer.inside = true;
    state.mouseDown = true;
    state.clicks.push({ x: p.x, y: p.y });
  });
  canvas.addEventListener('pointerup', () => {
    state.mouseDown = false;
  });
  window.addEventListener('pointerup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    const key = event.key === ' ' ? 'space' : event.key.toLowerCase();
    if (['space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (!state.keys.has(key)) state.pressed.add(key);
    state.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key === ' ' ? 'space' : event.key.toLowerCase();
    state.keys.delete(key);
  });

  return {
    /** The pointer in field coordinates. */
    pointer() {
      return { ...state.pointer };
    },
    /** Whether the pointer is over the canvas. */
    inside() {
      return state.pointer.inside;
    },
    /** Whether a key is held right now. */
    down(key) {
      return state.keys.has(key);
    },
    /** True once for a key that was pressed since the last read. */
    justPressed(key) {
      if (state.pressed.has(key)) {
        state.pressed.delete(key);
        return true;
      }
      return false;
    },
    /** True when any of the given keys is held (space or a mouse-hold reads the same). */
    anyHeld(keys) {
      return keys.some((k) => state.keys.has(k));
    },
    /** Whether a reel/charge input is held: Space, or the mouse button down on the canvas. */
    hold() {
      return state.keys.has('space') || state.mouseDown === true;
    },
    /** The click points since the last read, and clears them. */
    readClicks() {
      const out = state.clicks;
      state.clicks = [];
      return out;
    },
    /** Any action: a left-click, space, or Enter. */
    action() {
      if (state.clicks.length > 0) {
        state.clicks = [];
        return true;
      }
      if (state.pressed.has('space')) { state.pressed.delete('space'); return true; }
      if (state.pressed.has('enter')) { state.pressed.delete('enter'); return true; }
      return false;
    },
  };
}

/** True when a point lies inside a rectangle {x, y, w, h}. */
export function inRect(p, rect) {
  return p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}
