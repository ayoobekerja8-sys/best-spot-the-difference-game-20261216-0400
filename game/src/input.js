// Input handling: mouse, touch, and keyboard. A click/tap on either panel is mapped from the
// canvas's on-screen box back into scene coordinates, then tested against every unfound difference.
// Keyboard: arrows move a crosshair cursor across both panels, Enter/Space marks, H hints, R restarts.

import { SCENE } from './scenes.js';

const SLOP = 12;
const CURSOR_SPEED = 420; // pixels per second in scene coords

/** Convert a pointer event to scene coordinates. */
function toScene(canvas, event) {
  const box = canvas.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return null;
  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  const clientY = event.touches ? event.touches[0].clientY : event.clientY;
  return {
    x: ((clientX - box.left) / box.width) * SCENE.width,
    y: ((clientY - box.top) / box.height) * SCENE.height,
  };
}

/** Find the nearest difference whose circle holds the point (found or not). */
function nearest(run, point) {
  let best = null;
  let bestDistance = Infinity;
  for (const difference of run.differences) {
    const reach = Math.max(24, difference.r) + SLOP;
    // Primary spot, plus the alternate spot for 'moved' differences (altX/altY,
    // e.g. catMoved): clicking where the cat is on either panel counts.
    const spots = [{ x: difference.x, y: difference.y }];
    if (typeof difference.altX === 'number' && typeof difference.altY === 'number') {
      spots.push({ x: difference.altX, y: difference.altY });
    }
    for (const spot of spots) {
      const distance = Math.hypot(point.x - spot.x, point.y - spot.y);
      if (distance <= reach && distance < bestDistance) {
        best = difference;
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Find the nearest UNFOUND difference whose circle holds the point. */
function hitTest(run, point) {
  const difference = nearest(run, point);
  return difference && !run.found.has(difference.id) ? difference : null;
}

/** Clamp cursor to scene bounds. */
function clampCursor(x, y) {
  return {
    x: Math.max(0, Math.min(SCENE.width, x)),
    y: Math.max(0, Math.min(SCENE.height, y)),
  };
}

/** The cursor can move across both panels: virtual coordinate space is two panels wide. */
const VIRTUAL_WIDTH = SCENE.width * 2;

function virtualToPanel(vx, vy) {
  const panel = vx < SCENE.width ? 0 : 1;
  return {
    panel,
    x: panel === 0 ? vx : vx - SCENE.width,
    y: vy,
  };
}

function panelToVirtual(panel, x, y) {
  return { x: panel * SCENE.width + x, y };
}

export function createInput({ canvases, getRun, onFind, onMiss, onHint, onRestart, onPause, isActive }) {
  const handlers = [];
  let virtualCursor = { x: SCENE.width / 2, y: SCENE.height / 2 }; // Start in left panel center
  let lastMoveTime = 0;

  // --- Pointer (mouse/touch) ---
  for (let ci = 0; ci < canvases.length; ci++) {
    const canvas = canvases[ci];
    const handler = (event) => {
      if (!isActive()) return;
      const run = getRun();
      if (!run) return;
      event.preventDefault();
      const point = toScene(canvas, event);
      if (!point) return;
      // Map point to virtual space
      const vx = ci * SCENE.width + point.x;
      const vy = point.y;
      virtualCursor = { x: vx, y: vy };
      lastMoveTime = performance.now();

      const difference = hitTest(run, point);
      if (difference) onFind(difference);
      else if (nearest(run, point)) return; // Clicked near a found difference - no penalty
      else onMiss(point);
    };
    canvas.addEventListener('pointerdown', handler);
    handlers.push(() => canvas.removeEventListener('pointerdown', handler));
  }

  // --- Keyboard ---
  const keyHandler = (event) => {
    if (!isActive()) return;
    const run = getRun();
    if (!run) return;
    const key = event.key.toLowerCase();

    // Movement keys
    const movementKeys = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
    if (movementKeys.includes(key)) {
      event.preventDefault();
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastMoveTime) / 1000);
      lastMoveTime = now;
      let dx = 0, dy = 0;
      if (key === 'arrowup' || key === 'w') dy = -1;
      if (key === 'arrowdown' || key === 's') dy = 1;
      if (key === 'arrowleft' || key === 'a') dx = -1;
      if (key === 'arrowright' || key === 'd') dx = 1;
      const dist = CURSOR_SPEED * dt;
      virtualCursor.x = Math.max(0, Math.min(VIRTUAL_WIDTH - 1, virtualCursor.x + dx * dist));
      virtualCursor.y = Math.max(0, Math.min(SCENE.height - 1, virtualCursor.y + dy * dist));
      return;
    }

    // Action keys
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      // Mark at cursor position
      const { panel, x, y } = virtualToPanel(virtualCursor.x, virtualCursor.y);
      const difference = hitTest(run, { x, y });
      if (difference) onFind(difference);
      else if (nearest(run, { x, y })) return;
      else onMiss({ x, y });
      return;
    }

    if (key === 'h') {
      event.preventDefault();
      onHint();
      return;
    }

    if (key === 'r') {
      event.preventDefault();
      onRestart();
      return;
    }

    if (key === 'p' || key === 'escape') {
      event.preventDefault();
      onPause();
      return;
    }

    if (key === 'tab') {
      event.preventDefault();
      // Jump to other panel center
      const { panel } = virtualToPanel(virtualCursor.x, virtualCursor.y);
      const newPanel = panel === 0 ? 1 : 0;
      const v = panelToVirtual(newPanel, SCENE.width / 2, SCENE.height / 2);
      virtualCursor = v;
      return;
    }
  };

  window.addEventListener('keydown', keyHandler);
  handlers.push(() => window.removeEventListener('keydown', keyHandler));

  // --- Public API ---
  return {
    hitTest,
    toScene,
    getVirtualCursor: () => ({ ...virtualCursor }),
    getPanelCursor: () => virtualToPanel(virtualCursor.x, virtualCursor.y),
    detach() {
      for (const off of handlers) off();
      handlers.length = 0;
    },
  };
}