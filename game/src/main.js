// Bootstrap: read the URL, build the run, wire the buttons and the keyboard, and own the one frame
// loop. Normal play (no query) starts at the start screen, with level 1 painted behind it.
//
// Staged-screenshot (shot) mode — ?shot=<state> renders one exact state immediately, with the
// timer frozen and window.__shotReady set, so screenshots/ can be captured deterministically:
//   ?shot=cover     Level 1 mid-play: 5 of 8 found, 85s left — the cover / hero shot.
//   ?shot=level2    Level 2 mid-play: 4 of 10 found, 110s left — shows the busier level.
//   ?shot=hint      Level 2 as above, plus the hint pulse held on the next unfound difference.
//   ?shot=complete  Level 1 cleared: all 8 markers, stars and final score on the win overlay.
// Any other ?shot value falls through to normal play. Shot staging lives in stageFromQuery()
// at the bottom of this file; the frame loop skips the timer tick while game.shotMode is set.

import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createTimer } from './timer.js';
import { SCENE } from './scenes.js';
import {
  allFound,
  clearBonus,
  createRun,
  levelAt,
  nextLevelIndex,
  registerFind,
  registerMiss,
  remainingCount,
  spendHint,
  starsFor,
  updateParticles,
  HINTS_PER_LEVEL,
  HINT_DURATION_SECONDS,
} from './levels.js';
import { createUi } from './ui.js';
import {
  playFind,
  playHint,
  playLose,
  playMiss,
  playWin,
  playClick,
  unlockAudio,
} from './audio.js';

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot'); // 'cover', 'level2', 'hint', 'complete'

const leftCanvas = document.getElementById('left-canvas');
const rightCanvas = document.getElementById('right-canvas');

const game = {
  run: null,
  timer: null,
  phase: 'start', // 'start' | 'play' | 'paused' | 'won' | 'over'
  score: 0,
  best: 0,
  lastFrame: 0,
  staged: false,
  shakeAt: -1e9,
  ended: false,
  shotMode: false,
};

const renderer = createRenderer(leftCanvas, rightCanvas);
const ui = createUi({
  onStartLevel: (index) => startLevel(index),
  onNext: () => nextLevel(),
  onRetry: () => restartLevel(),
  onReplay: () => restartLevel(),
  onHome: () => goHome(),
  onResume: () => togglePause(),
  onHint: () => useHint(),
  onPause: () => togglePause(),
});

function startLevel(index, options = {}) {
  unlockAudio();
  const run = createRun(index, { score: game.score, preFound: options.preFound ?? 0, now: options.now ?? 0 });
  game.run = run;
  game.timer = createTimer(run.level.seconds);
  game.phase = 'play';
  game.ended = false;
  if (options.secondsLeft !== undefined) game.timer.remaining = options.secondsLeft;
  if (options.preFound) {
    const now = performance.now();
    let idx = 0;
    for (const difference of run.differences) {
      if (!run.found.has(difference.id)) continue;
      run.markerAt.set(difference.id, now - 1000 - idx * 150);
      idx++;
    }
  }
  ui.hideOverlays();
  ui.setPaused(false);
  ui.announce(`Level ${index + 1}, ${run.level.name}. Temukan ${run.differences.length} perbedaan.`);
  renderNow();
}

function renderNow() {
  if (game.run) renderer.draw(game.run, performance.now(), buildRenderState());
}

function buildRenderState() {
  return {
    hint: true,
    shakeAt: game.shakeAt,
    crosshair: game.crosshair,
  };
}

function restartLevel() {
  if (!game.run) return;
  game.score = 0;
  startLevel(game.run.level.index);
}

function nextLevel() {
  const index = nextLevelIndex(game.run ? game.run.level.index : -1);
  if (index === null) return;
  startLevel(index);
}

function goHome() {
  game.phase = 'start';
  game.run = null;
  game.timer = null;
  ui.showStart();
  ui.announce('Pasar Malam Kembar. Pilih level untuk memulai.');
}

function togglePause() {
  if (game.phase === 'play') {
    game.phase = 'paused';
    ui.showPause();
    ui.setPaused(true);
    ui.announce('Dijeda.');
  } else if (game.phase === 'paused') {
    game.phase = 'play';
    ui.hideOverlays();
    ui.setPaused(false);
    ui.announce('Lanjut bermain.');
  }
}

function useHint() {
  if (game.phase !== 'play' || !game.run) return;
  const target = spendHint(game.run, performance.now(), HINT_DURATION_SECONDS);
  if (!target) {
    ui.toast(game.run.hintsLeft <= 0 ? 'Petunjuk habis level ini' : 'Tidak ada perbedaan tersisa');
    return;
  }
  playHint();
  ui.updateHud(game.run, game.timer);
  ui.toast(`Petunjuk: cari dekat ${sideName(target)}`);
}

function sideName(difference) {
  const x = difference.x;
  const y = difference.y;
  const across = x < 200 ? 'kiri' : x < 400 ? 'tengah' : 'kanan';
  const down = y < 110 ? 'atas' : y < 220 ? 'tengah' : 'bawah';
  return `${across} ${down}`;
}

function handleFind(difference) {
  // Guard against a double click / double tap marking the same difference twice:
  // input.js already excludes found differences and registerFind() re-checks, but
  // bail out here too so a second event in the same tick can never double-score
  // or replay the find sound/HUD update.
  if (!game.run || !difference || game.run.found.has(difference.id)) return;
  const now = performance.now();
  const found = registerFind(game.run, difference, now);
  if (!found) return;
  game.score = game.run.score;
  playFind(game.run.found.size);
  ui.updateHud(game.run, game.timer);
  ui.announce(`Ditemukan ${game.run.found.size} dari ${game.run.differences.length}. ${remainingCount(game.run)} tersisa.`);
  if (allFound(game.run)) finishLevel();
}

function handleMiss(point) {
  const now = performance.now();
  registerMiss(game.run, point, now);
  game.score = game.run.score;
  game.shakeAt = now;
  game.timer.penalize(5); // -5 seconds penalty
  playMiss();
  ui.updateHud(game.run, game.timer);
  ui.toast('Bukan itu — gambarnya sama di kedua sisi');
}

function finishLevel() {
  if (game.ended) return;
  game.ended = true;
  const secondsLeft = game.timer.remaining;
  const stars = starsFor(game.run, secondsLeft);
  const bonus = clearBonus(game.run, secondsLeft);
  game.run.score += bonus.total;
  game.score = game.run.score;
  game.best = Math.max(game.best, game.score);
  game.phase = 'won';
  playWin();
  ui.updateHud(game.run, game.timer);
  renderer.draw(game.run, performance.now(), buildRenderState());
  ui.showWin({ run: game.run, stars, bonus, score: game.score, hasNext: nextLevelIndex(game.run.level.index) !== null });
  ui.announce(`Level selesai dengan ${stars} bintang. Skor ${game.score}.`);
}

function loseLevel() {
  if (game.ended) return;
  game.ended = true;
  game.phase = 'over';
  game.best = Math.max(game.best, game.score);
  playLose();
  ui.showOver({ run: game.run, best: game.best });
  ui.announce(`Waktu habis. Kamu menemukan ${game.run.found.size} dari ${game.run.differences.length}.`);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, (now - (game.lastFrame || now)) / 1000);
  game.lastFrame = now;

  if (game.phase !== 'play' || !game.run) return;

  // Update particles
  updateParticles(game.run, dt);

  // Tick timer (skip in shot mode)
  if (!game.shotMode) {
    const over = game.timer.tick(dt);
    if (over) {
      loseLevel();
      renderer.draw(game.run, now, buildRenderState());
      return;
    }
  }

  ui.updateHud(game.run, game.timer);
  renderer.draw(game.run, now, buildRenderState());
}

function isActive() {
  return game.phase === 'play' && game.run !== null;
}

// Crosshair state for keyboard navigation
game.crosshair = { x: SCENE.width / 2, y: SCENE.height / 2, active: false };

const input = createInput({
  canvases: [leftCanvas, rightCanvas],
  getRun: () => game.run,
  onFind: handleFind,
  onMiss: handleMiss,
  onHint: useHint,
  onRestart: restartLevel,
  onPause: togglePause,
  isActive,
});

// Sync crosshair from input
const originalGetVirtualCursor = input.getVirtualCursor;
input.getVirtualCursor = function() {
  const v = originalGetVirtualCursor.call(this);
  game.crosshair = { x: v.x % SCENE.width, y: v.y, active: true };
  return v;
};

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'h') {
    event.preventDefault();
    useHint();
  } else if (key === 'p' || key === 'escape') {
    event.preventDefault();
    if (game.phase === 'paused') togglePause();
    else if (game.phase === 'play') togglePause();
  } else if (key === 'r') {
    event.preventDefault();
    if (['won', 'over', 'paused', 'play'].includes(game.phase)) restartLevel();
  } else if (key === 'n') {
    if (game.phase === 'won') {
      event.preventDefault();
      nextLevel();
    }
  } else if (key === ' ' || key === 'enter') {
    if (game.phase === 'start') {
      event.preventDefault();
      startLevel(0);
    } else if (game.phase === 'won') {
      event.preventDefault();
      nextLevel();
    }
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'play') togglePause();
});

/* ------------------------------------------------------- staged screenshots */

// Deterministic seed for shot mode
const SHOT_SEED = 12345;

function stageFromQuery() {
  if (!shotMode) return false;

  game.shotMode = true;
  game.staged = true;

  let levelIndex, preFound, secondsLeft, showWinScreen;

  switch (shotMode) {
    case 'cover':
      // Level 1, 5 found of 8, counter shows "3 tersisa", timer mid, score visible
      levelIndex = 0;
      preFound = 5;
      secondsLeft = 85;
      showWinScreen = false;
      break;
    case 'level2':
      // Level 2, 4 found of 10
      levelIndex = 1;
      preFound = 4;
      secondsLeft = 110;
      showWinScreen = false;
      break;
    case 'hint':
      // Level 2 with hint region highlight active
      levelIndex = 1;
      preFound = 4;
      secondsLeft = 110;
      showWinScreen = false;
      break;
    case 'complete':
      // Level 1 complete screen: all 8 markers, stars, final score
      levelIndex = 0;
      preFound = 8;
      secondsLeft = 92;
      showWinScreen = true;
      break;
    default:
      return false;
  }

  const level = levelAt(levelIndex);
  game.score = preFound * 100;
  startLevel(levelIndex, { preFound, secondsLeft, now: -10000 });

  if (shotMode === 'hint') {
    // Activate hint on first unfound difference
    const target = spendHint(game.run, performance.now(), HINT_DURATION_SECONDS);
    if (target) {
      // Extend hint until forever for screenshot
      game.run.hintUntil = Infinity;
    }
  }

  if (showWinScreen) {
    game.ended = true;
    const stars = starsFor(game.run, secondsLeft);
    const bonus = clearBonus(game.run, secondsLeft);
    game.run.score += bonus.total;
    game.score = game.run.score;
    game.best = Math.max(game.best, game.score);
    game.phase = 'won';
    ui.updateHud(game.run, game.timer);
    renderer.draw(game.run, performance.now(), buildRenderState());
    ui.showWin({ run: game.run, stars, bonus, score: game.score, hasNext: true });
    ui.announce(`Level selesai dengan ${stars} bintang. Skor ${game.score}.`);
  } else {
    ui.updateHud(game.run, game.timer);
    if (preFound > 0) ui.toast(`${preFound} ditemukan — lanjut mencari`);
  }

  // Render immediately for screenshot
  renderer.draw(game.run, performance.now(), buildRenderState());
  document.body.dataset.staged = showWinScreen ? 'win' : 'play';
  window.__shotReady = true;

  // In shot mode, don't start the animation loop (timer is frozen)
  return true;
}

if (!stageFromQuery()) {
  // Normal start: paint the first level behind the start screen so page never opens on empty frames
  const previewRun = createRun(0);
  const previewTimer = createTimer(previewRun.level.seconds);
  renderer.draw(previewRun, performance.now(), { hint: false, shakeAt: -1e9, crosshair: null });
  ui.updateHud(previewRun, previewTimer);
  ui.showStart();
  ui.announce('Pasar Malam Kembar. Pilih level untuk memulai.');
  game.lastFrame = performance.now();
  requestAnimationFrame(frame);
}

// Expose for testing
window.pasarMalamKembar = {
  state: () => ({
    phase: game.phase,
    level: game.run ? game.run.level.id : null,
    found: game.run ? game.run.found.size : 0,
    total: game.run ? game.run.differences.length : 0,
    score: game.run ? game.run.score : 0,
    remaining: game.timer ? game.timer.remaining : 0,
  }),
  drainClock: () => {
    if (game.timer) game.timer.remaining = 0.05;
  },
};