// Level progression and scoring: three levels with rising difficulty, their clocks, what a find
// is worth, what a mistake costs, and how a cleared level turns into stars. No drawing and no DOM.

import { differencesFor } from './differences.js';

export const LEVELS = [
  { index: 0, id: 'level1', name: 'Level 1 — Malam Tenang', seconds: 150, blurb: 'A quiet night, 8 differences to find' },
  { index: 1, id: 'level2', name: 'Level 2 — Malam Ramai', seconds: 180, blurb: 'Busier stalls, 10 differences hide' },
  { index: 2, id: 'level3', name: 'Level 3 — Malam Puncak', seconds: 210, blurb: 'Busiest market, 12 subtle differences' },
];

export const POINTS = { find: 100, miss: -25, hint: -100, perfect: 500, perSecond: 10 };
export const HINTS_PER_LEVEL = 3;
export const HINT_DURATION_SECONDS = 1.5;
export const HINT_COOLDOWN_SECONDS = 5;

export function levelAt(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}

/** A fresh run of one level. `preFound` stages a screenshot: that many differences start marked. */
export function createRun(index, options = {}) {
  const level = levelAt(index);
  const differences = differencesFor(level.id);
  const preFound = Math.max(0, Math.min(differences.length, options.preFound ?? 0));
  const found = new Set();
  const markerAt = new Map();
  for (let i = 0; i < preFound; i++) {
    found.add(differences[i].id);
    markerAt.set(differences[i].id, options.now ?? 0);
  }
  return {
    level,
    differences,
    found,
    markerAt,
    score: options.score ?? 0,
    runScore: preFound * POINTS.find,
    hintsLeft: HINTS_PER_LEVEL,
    misses: 0,
    hintsUsed: 0,
    hintTarget: null,
    hintUntil: 0,
    miss: null,
    elapsed: options.elapsed ?? 0,
    particles: [],
    shakeAt: 0,
  };
}

export function remainingCount(run) {
  return run.differences.length - run.found.size;
}

export function allFound(run) {
  return run.found.size >= run.differences.length;
}

/** Mark one difference found; returns the difference, or null when it was already marked. */
export function registerFind(run, difference, now) {
  if (!difference || run.found.has(difference.id)) return null;
  run.found.add(difference.id);
  run.markerAt.set(difference.id, now);
  run.score += POINTS.find;
  run.runScore += POINTS.find;
  run.hintTarget = null;
  // Spawn particles at the difference location
  spawnParticles(run, difference.x, difference.y);
  return difference;
}

function spawnParticles(run, x, y) {
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
    const speed = 1.5 + Math.random() * 1.5;
    run.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 1.0,
      decay: 0.015 + Math.random() * 0.01,
      color: ['#ffd88a', '#fff3cf', '#ffe8a0'][Math.floor(Math.random() * 3)],
      size: 3 + Math.random() * 3,
    });
  }
}

export function registerMiss(run, point, now) {
  run.misses++;
  run.score = Math.max(0, run.score + POINTS.miss);
  run.runScore = Math.max(0, run.runScore + POINTS.miss);
  run.miss = { x: point.x, y: point.y, at: now };
  run.shakeAt = now;
  return POINTS.miss;
}

/** Spend a hint on the first difference still unfound; returns it, or null when none is left. */
export function spendHint(run, now) {
  if (run.hintsLeft <= 0) return null;
  const target = run.differences.find((difference) => !run.found.has(difference.id));
  if (!target) return null;
  run.hintsLeft--;
  run.hintsUsed++;
  run.hintTarget = target;
  run.hintUntil = now + HINT_DURATION_SECONDS * 1000;
  run.score = Math.max(0, run.score + POINTS.hint);
  run.runScore = Math.max(0, run.runScore + POINTS.hint);
  return target;
}

/** Update particles each frame. */
export function updateParticles(run, dt) {
  for (let i = run.particles.length - 1; i >= 0; i--) {
    const p = run.particles[i];
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.vy += 0.08 * dt * 60; // gravity
    p.life -= p.decay * dt * 60;
    if (p.life <= 0) run.particles.splice(i, 1);
  }
}

/** Stars for a cleared level: three when most of the clock is left, two when some, one otherwise. */
export function starsFor(run, secondsLeft) {
  const fraction = secondsLeft / run.level.seconds;
  if (fraction >= 0.55) return 3;
  if (fraction >= 0.25) return 2;
  return 1;
}

/** The bonus a cleared level pays: time left, plus a clean sweep with no hints and no misses. */
export function clearBonus(run, secondsLeft) {
  const time = Math.round(secondsLeft) * POINTS.perSecond;
  const clean = run.misses === 0 && run.hintsUsed === 0 ? POINTS.perfect : 0;
  return { time, clean, total: time + clean };
}

export function nextLevelIndex(index) {
  return index + 1 < LEVELS.length ? index + 1 : null;
}