// Canvas drawing: both panels of the scene, the found markers with their pop-in rings,
// the hint pulse, particle bursts, crosshair cursor, and the feedback for a wrong click.
// Everything is painted from the run's state, so a staged screenshot renders exactly like a played one.

import { drawScene, SCENE } from './scenes.js';

/** The canvases' backing store is 2x the scene, so the art stays sharp when scaled up. */
const BACKING = 2;
const MARK_LIFE = 1000;
const MISS_LIFE = 700;
const PARTICLE_LIFE = 1.0;

function ring(ctx, x, y, radius, width, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function checkMark(ctx, x, y, size, color, width) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.moveTo(x - size, y);
  ctx.lineTo(x - size * 0.2, y + size * 0.72);
  ctx.lineTo(x + size, y - size * 0.62);
  ctx.stroke();
}

function easeOutBack(t) {
  const c = 1.70158;
  const p = t - 1;
  return 1 + (c + 1) * p * p * p + c * p * p;
}

/** Draw a found marker: pulsing gold ring + checkmark. */
function drawMarker(ctx, difference, now, foundAt) {
  const age = Math.max(0, now - foundAt);
  const pop = Math.min(1, age / 280);
  const settle = easeOutBack(pop);
  const breathe = 1 + Math.sin(age / 350) * 0.04;
  const radius = Math.max(16, difference.r * 0.9) * (0.55 + 0.45 * settle) * breathe;

  ctx.save();
  ctx.globalAlpha = 0.92;

  // Dark backing disc for contrast
  ctx.beginPath();
  ctx.arc(difference.x, difference.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(18, 12, 28, 0.38)';
  ctx.fill();
  ctx.globalAlpha = 1;

  // Outer glow
  const glow = ctx.createRadialGradient(difference.x, difference.y, radius * 0.5, difference.x, difference.y, radius * 1.6);
  glow.addColorStop(0, 'rgba(255, 207, 122, 0.0)');
  glow.addColorStop(0.55, 'rgba(255, 207, 122, 0.38)');
  glow.addColorStop(1, 'rgba(255, 207, 122, 0.0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(difference.x, difference.y, radius * 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Dark backing ring
  ring(ctx, difference.x, difference.y, radius, 7, 'rgba(24, 14, 34, 0.75)');
  // Gold ring
  ring(ctx, difference.x, difference.y, radius, 3.5, '#ffd88a');
  // Outer accent rings
  ring(ctx, difference.x, difference.y, radius + 7, 1.5, 'rgba(24, 14, 34, 0.48)');
  ring(ctx, difference.x, difference.y, radius + 6, 1.3, 'rgba(255, 216, 138, 0.75)');

  // Expanding burst on fresh find
  if (age < MARK_LIFE) {
    const t = age / MARK_LIFE;
    const burst = radius + 8 + t * 40;
    ctx.globalAlpha = (1 - t) * 0.8;
    ring(ctx, difference.x, difference.y, burst, 3.8 * (1 - t) + 0.8, '#fff3cf');
    ctx.globalAlpha = 1;
  }

  // Checkmark
  checkMark(ctx, difference.x, difference.y, 8.5, '#fff8e8', 3.5);
  ctx.restore();
}

/** Draw the hint pulse: a soft glowing rounded rectangle region around the difference. */
function drawHintPulse(ctx, difference, now, until) {
  const left = until - now;
  if (left <= 0) return;
  const fade = Math.min(1, left / 300);
  const phase = (now % 1000) / 1000;
  const pad = 18;
  const w = (difference.r + pad) * 2;
  const h = (difference.r + pad) * 2;
  const x = difference.x - w / 2;
  const y = difference.y - h / 2;
  const r = 14;

  ctx.save();
  for (let i = 0; i < 3; i++) {
    const t = (phase + i / 3) % 1;
    const expand = 1 + t * 0.35;
    const alpha = (1 - t) * 0.55 * fade;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#8ef0d0';
    ctx.lineWidth = 3 - t * 1.5;
    rr(ctx, x - (w * (expand - 1)) / 2, y - (h * (expand - 1)) / 2, w * expand, h * expand, r * expand);
    ctx.stroke();
  }
  // Dashed inner ring
  ctx.globalAlpha = 0.5 * fade;
  ctx.setLineDash([8, 10]);
  ctx.strokeStyle = 'rgba(142, 240, 208, 0.9)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** Draw the miss flash: red screen flash + red X at miss point. */
function drawMissFlash(ctx, miss, now) {
  const age = now - miss.at;
  if (age < 0 || age > MISS_LIFE) return;
  const t = age / MISS_LIFE;
  ctx.save();
  // Screen flash
  ctx.globalAlpha = (1 - t) * 0.5;
  ctx.fillStyle = '#ff5a5a';
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  ctx.globalAlpha = 1 - t;
  // Red X
  const s = 16;
  ctx.strokeStyle = '#ffe0dc';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(miss.x - s, miss.y - s);
  ctx.lineTo(miss.x + s, miss.y + s);
  ctx.moveTo(miss.x + s, miss.y - s);
  ctx.lineTo(miss.x - s, miss.y + s);
  ctx.stroke();
  ctx.restore();
}

/** Draw particle bursts. */
function drawParticles(ctx, particles, now) {
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.life));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * Math.max(0.3, alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Draw crosshair cursor for keyboard navigation. */
function drawCrosshair(ctx, x, y, active) {
  if (!active) return;
  const size = 22;
  const gap = 8;
  ctx.save();
  ctx.strokeStyle = '#7af0ff';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(122,240,255,0.8)';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x - gap, y);
  ctx.moveTo(x + gap, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y - gap);
  ctx.moveTo(x, y + gap);
  ctx.lineTo(x, y + size);
  ctx.stroke();
  // Center dot
  ctx.fillStyle = '#7af0ff';
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Screen shake transform. */
function applyShake(ctx, now, shakeAt) {
  const shakeAge = now - (shakeAt ?? -1e9);
  if (shakeAge >= 0 && shakeAge < 350) {
    const amp = 7 * (1 - shakeAge / 350);
    ctx.translate(Math.sin(shakeAge / 24) * amp, Math.cos(shakeAge / 19) * amp * 0.6);
  }
}

/** Rounded rect path helper. */
function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Paint one panel (left or right). */
function paintPanel(ctx, run, now, variants, state) {
  ctx.setTransform(BACKING, 0, 0, BACKING, 0, 0);
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);

  applyShake(ctx, now, state.shakeAt);

  drawScene(ctx, run.level.id, variants, now * 0.001);

  // Found markers
  for (const difference of run.differences) {
    if (!run.found.has(difference.id)) continue;
    drawMarker(ctx, difference, now, run.markerAt.get(difference.id) ?? now);
  }

  // Hint pulse
  if (state.hint && run.hintTarget && now < run.hintUntil) {
    drawHintPulse(ctx, run.hintTarget, now, run.hintUntil);
  }

  // Miss flash
  if (run.miss) drawMissFlash(ctx, run.miss, now);

  // Particles
  if (run.particles && run.particles.length > 0) {
    drawParticles(ctx, run.particles, now);
  }

  // Crosshair
  if (state.crosshair) {
    drawCrosshair(ctx, state.crosshair.x, state.crosshair.y, state.crosshair.active);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

export function createRenderer(leftCanvas, rightCanvas) {
  for (const canvas of [leftCanvas, rightCanvas]) {
    canvas.width = SCENE.width * BACKING;
    canvas.height = SCENE.height * BACKING;
  }
  const leftCtx = leftCanvas.getContext('2d');
  const rightCtx = rightCanvas.getContext('2d');
  const allVariants = new Set();

  function draw(run, now, state) {
    allVariants.clear();
    for (const difference of run.differences) allVariants.add(difference.id);
    paintPanel(leftCtx, run, now, new Set(), state);
    paintPanel(rightCtx, run, now, allVariants, state);
  }

  return { draw };
}

/** Paint a level thumbnail into a small canvas for the start screen. */
export function paintPreview(canvas, levelId) {
  const ctx = canvas.getContext('2d');
  canvas.width = SCENE.width;
  canvas.height = SCENE.height;
  ctx.clearRect(0, 0, SCENE.width, SCENE.height);
  drawScene(ctx, levelId, new Set(), 0);
  // Vignette
  const shade = ctx.createLinearGradient(0, SCENE.height * 0.55, 0, SCENE.height);
  shade.addColorStop(0, 'rgba(12,8,22,0)');
  shade.addColorStop(1, 'rgba(12,8,22,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
}