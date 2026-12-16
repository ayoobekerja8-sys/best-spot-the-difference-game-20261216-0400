// Pasar Malam Kembar — the night market scene, painted in code. One drawing routine, two panels:
// the left panel paints with an empty variant set (original), the right with every difference
// variant applied (altered). The scene and the hit tests can never disagree.

export const SCENE = { width: 600, height: 330 };

/* ---------------------------------------------------------------- small paint helpers */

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

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.closePath();
}

function fill(ctx, color) {
  ctx.fillStyle = color;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, color, width, cap = 'round') {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function poly(ctx, pts, color) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE.height);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  circle(ctx, x, y, r);
  ctx.fill();
}

function sparkle(ctx, x, y, r, color, time) {
  ctx.save();
  ctx.translate(x, y);
  const rot = (time * 0.3) % (Math.PI * 2);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const radius = i % 2 === 0 ? r : r * 0.35;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function twinklingStar(ctx, x, y, r, baseAlpha, time, seed) {
  const phase = (time * 0.8 + seed * 1.7) % (Math.PI * 2);
  const alpha = baseAlpha * (0.6 + 0.4 * Math.sin(phase));
  ctx.fillStyle = `rgba(255,247,220,${alpha})`;
  circle(ctx, x, y, r);
  ctx.fill();
}

/* ---------------------------------------------------------------- main scene: night market */

function market(ctx, variants, time = 0) {
  // Deep indigo sky gradient
  sky(ctx, [
    [0, '#0d081a'],
    [0.35, '#1a1038'],
    [0.7, '#2d1b4e'],
    [1, '#3a2255'],
  ]);

  // Moon - crescent, can be flipped
  const moonFlip = variants.has('moonFlip');
  const moonX = 520, moonY = 50, moonR = 28;
  const moonColor = '#f5e8c8';
  const moonGlow = 'rgba(245,232,200,0.35)';
  glow(ctx, moonX, moonY, 55, moonGlow);
  ctx.fillStyle = moonColor;
  circle(ctx, moonX, moonY, moonR);
  ctx.fill();
  // Crescent cutout (darker sky color)
  ctx.fillStyle = '#0d081a';
  const offset = moonFlip ? -10 : 10;
  circle(ctx, moonX + offset, moonY, moonR * 0.72);
  ctx.fill();
  // Moon crater detail
  ctx.fillStyle = 'rgba(200,180,140,0.3)';
  circle(ctx, moonX - 6, moonY - 4, 4);
  ctx.fill();
  circle(ctx, moonX + 8, moonY + 6, 3);
  ctx.fill();

  // Stars - some twinkle, one can be missing
  const starPositions = [
    [45, 35, 1.8, 0], [95, 65, 1.4, 1], [160, 28, 2.0, 2], [230, 85, 1.6, 3],
    [285, 32, 2.2, 4], [350, 110, 1.5, 5], [410, 42, 2.0, 6], [480, 95, 1.7, 7],
    [545, 22, 1.9, 8], [380, 160, 1.4, 9], [120, 140, 1.6, 10], [310, 15, 2.1, 11],
  ];
  for (const [x, y, r, seed] of starPositions) {
    if (variants.has('starMissing') && seed === 4) continue; // Level 3: one star missing
    twinklingStar(ctx, x, y, r, 0.9, time, seed);
  }
  // One extra star that appears only in variant
  if (variants.has('extraStar')) sparkle(ctx, 195, 55, 8, '#fff6cf', time);

  // String lights across the top - bulbs can change color
  const lightColors = variants.has('lightBulbColor')
    ? ['#ffd166', '#6ff0c9', '#ff8a5c', '#c9a3f5', '#ffd166', '#6ff0c9', '#ff8a5c', '#c9a3f5']
    : ['#ffd166', '#ffd166', '#ffd166', '#ffd166', '#ffd166', '#ffd166', '#ffd166', '#ffd166'];
  ctx.strokeStyle = 'rgba(232,225,242,0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 55);
  ctx.quadraticCurveTo(180, 85, 350, 65);
  ctx.quadraticCurveTo(480, 40, 580, 55);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const x = 20 + t * 560;
    const y = 55 + Math.sin(t * Math.PI) * 25;
    ctx.fillStyle = lightColors[i];
    circle(ctx, x, y, 4.5);
    ctx.fill();
    // Glow
    const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
    g.addColorStop(0, lightColors[i] + '80');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    circle(ctx, x, y, 10);
    ctx.fill();
  }

  // Ferris wheel silhouette in far background
  ctx.fillStyle = 'rgba(30,20,50,0.85)';
  const fwX = 480, fwY = 165, fwR = 70;
  circle(ctx, fwX, fwY, fwR);
  ctx.fill();
  // Spokes
  ctx.strokeStyle = 'rgba(60,40,80,0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + (time * 0.05) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(fwX, fwY);
    ctx.lineTo(fwX + Math.cos(angle) * fwR * 0.9, fwY + Math.sin(angle) * fwR * 0.9);
    ctx.stroke();
  }
  // Gondolas
  ctx.fillStyle = 'rgba(40,28,60,0.9)';
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + (time * 0.05) % (Math.PI * 2);
    const gx = fwX + Math.cos(angle) * fwR * 0.85;
    const gy = fwY + Math.sin(angle) * fwR * 0.85;
    rr(ctx, gx - 6, gy - 4, 12, 8, 2);
    ctx.fill();
  }
  // Base
  ctx.fillStyle = 'rgba(30,20,50,0.85)';
  poly(ctx, [[fwX - 20, fwY + fwR], [fwX + 20, fwY + fwR], [fwX + 12, fwY + fwR + 20], [fwX - 12, fwY + fwR + 20]], 'rgba(30,20,50,0.85)');

  // Buildings with lit/dark windows in far background
  const buildingData = [
    { x: 10, w: 70, h: 220, baseY: 110, windows: [[18, 130], [18, 160], [18, 190], [18, 220], [18, 250], [48, 130], [48, 160], [48, 190], [48, 220], [48, 250]] },
    { x: 95, w: 55, h: 180, baseY: 150, windows: [[105, 170], [105, 200], [105, 230], [135, 170], [135, 200], [135, 230]] },
    { x: 170, w: 65, h: 200, baseY: 130, windows: [[180, 150], [180, 180], [180, 210], [210, 150], [210, 180], [210, 210]] },
    { x: 260, w: 50, h: 160, baseY: 170, windows: [[270, 190], [270, 220], [270, 250], [295, 190], [295, 220], [295, 250]] },
  ];
  for (let bi = 0; bi < buildingData.length; bi++) {
    const b = buildingData[bi];
    ctx.fillStyle = '#150d28';
    rr(ctx, b.x, b.baseY, b.w, b.h, 4);
    ctx.fill();
    // Windows: deterministic lit pattern from building/window indices, so the
    // original and altered panels agree everywhere except intended variants.
    // (Math.random() here made the two panels differ at random on every paint.)
    for (let wi = 0; wi < b.windows.length; wi++) {
      const [wx, wy] = b.windows[wi];
      // Small integer hash of the indices/coords — stable across panels and frames.
      const hash = ((bi * 73856093) ^ (wi * 19349663) ^ (wx * 83492791) ^ (wy * 2971215073)) >>> 0;
      // The 'windowLit' difference window (180,150) is dark in the base pattern
      // and lit only on the altered panel, so exactly that one window differs.
      const isDifferenceWindow = wx === 180 && wy === 150;
      const lit = isDifferenceWindow
        ? variants.has('windowLit')
        : hash % 100 < 30;
      ctx.fillStyle = lit ? '#ffe8a0' : 'rgba(60,40,80,0.6)';
      rr(ctx, wx, wy, 14, 14, 2);
      ctx.fill();
      if (lit) {
        glow(ctx, wx + 7, wy + 7, 18, 'rgba(255,232,160,0.4)');
      }
    }
  }

  // Ground - cobblestone texture
  ctx.fillStyle = '#1a1230';
  ctx.fillRect(0, 240, SCENE.width, 90);
  // Subtle cobblestone pattern
  ctx.fillStyle = 'rgba(40,30,60,0.3)';
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 12; col++) {
      const offsetX = (row % 2) * 25;
      rr(ctx, 10 + col * 50 + offsetX, 245 + row * 18, 44, 16, 3);
      ctx.fill();
    }
  }

  // Ground reflections (lantern light pools)
  const reflectionPools = [
    { x: 104, y: 280, color: 'rgba(255,138,92,0.18)' },
    { x: 360, y: 280, color: variants.has('lanternColor') ? 'rgba(111,240,201,0.18)' : 'rgba(255,138,92,0.18)' },
    { x: 480, y: 260, color: 'rgba(255,209,102,0.15)' },
  ];
  for (const p of reflectionPools) {
    const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, 55);
    g.addColorStop(0, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ellipse(ctx, p.x, p.y, 55, 18);
    ctx.fill();
  }

  /* ------------------------------------------------------------ Left stall cluster */

  // Stall posts
  ctx.fillStyle = '#191129';
  ctx.fillRect(18, 160, 8, 130);
  ctx.fillRect(258, 160, 8, 130);

  // Striped awning - one stripe can change color
  const awningStripes = [
    '#f6e7c8', '#e8674f', '#f6e7c8', '#e8674f', '#f6e7c8', '#e8674f', '#f6e7c8', '#e8674f',
  ];
  if (variants.has('awningStripe')) awningStripes[3] = '#f0b64a'; // golden stripe instead of red
  for (let i = 0; i < awningStripes.length; i++) {
    ctx.fillStyle = awningStripes[i];
    rr(ctx, 26 + i * 29, 168, 30, 36, 0);
    ctx.fill();
    // Scalloped bottom
    ctx.fillStyle = awningStripes[i];
    ellipse(ctx, 41 + i * 29, 204, 15, 10);
    ctx.fill();
  }

  // Stall front facade
  ctx.fillStyle = '#3a2a55';
  ctx.fillRect(34, 210, 230, 30);
  ctx.fillStyle = '#5c4478';
  ctx.fillRect(34, 210, 230, 8);
  // Support posts
  ctx.fillStyle = '#2a1d3f';
  ctx.fillRect(40, 240, 14, 80);
  ctx.fillRect(244, 240, 14, 80);

  // Price board - number can change
  ctx.fillStyle = '#f2e2b8';
  rr(ctx, 20, 170, 46, 44, 5);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5c3f22';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const priceText = variants.has('priceChanged') ? '8' : '5';
  ctx.fillText(priceText, 43, 186);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText('each', 43, 202);

  // Bowls of food
  const bowl = (x, y, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 9, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ellipse(ctx, x, y, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#e8c27a';
    circle(ctx, x - 5, y - 5, 3);
    ctx.fill();
    circle(ctx, x + 4, y - 6, 2.6);
    ctx.fill();
  };
  bowl(94, 236, '#e8e1f2');
  bowl(200, 236, '#e8e1f2');
  if (!variants.has('bowlMissing')) bowl(150, 236, '#cfe8e1');

  // Hanging lanterns - color can change
  const lantern = (x, y, scale, color, halo) => {
    // String
    line(ctx, x, 50, x, y - 24 * scale, '#2a1c3a', 2);
    // Top cap
    ctx.fillStyle = '#2a1c3a';
    rr(ctx, x - 9 * scale, y - 30 * scale, 18 * scale, 7 * scale, 2);
    ctx.fill();
    // Glow
    glow(ctx, x, y, 42 * scale, halo);
    // Lantern body
    ctx.fillStyle = color;
    rr(ctx, x - 14 * scale, y - 22 * scale, 28 * scale, 34 * scale, 10 * scale);
    ctx.fill();
    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    rr(ctx, x - 8 * scale, y - 18 * scale, 6 * scale, 24 * scale, 3 * scale);
    ctx.fill();
    // Bottom cap
    ctx.fillStyle = '#2a1c3a';
    rr(ctx, x - 9 * scale, y + 10 * scale, 18 * scale, 6 * scale, 2);
    ctx.fill();
    // Tassel
    line(ctx, x, y + 16 * scale, x, y + 26 * scale, '#2a1c3a', 2);
  };
  lantern(104, 120, 1, '#ff8a5c', 'rgba(255,138,92,0.55)');
  const lantern2Color = variants.has('lanternColor') ? '#6ff0c9' : '#ff8a5c';
  const lantern2Halo = variants.has('lanternColor') ? 'rgba(111,240,201,0.5)' : 'rgba(255,138,92,0.55)';
  lantern(360, 120, 1, lantern2Color, lantern2Halo);
  lantern(480, 100, 0.9, '#ffd166', 'rgba(255,209,102,0.5)');

  // Cat - position can change
  const cat = (x, y) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#1b1526';
    ellipse(ctx, 0, 10, 16, 16);
    ctx.fill();
    circle(ctx, 0, -8, 12);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(-11, -14);
    ctx.lineTo(-8, -27);
    ctx.lineTo(-1, -18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -14);
    ctx.lineTo(8, -27);
    ctx.lineTo(1, -18);
    ctx.closePath();
    ctx.fill();
    // Tail
    ctx.strokeStyle = '#1b1526';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 18);
    ctx.quadraticCurveTo(26, 20, 22, 6);
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#ffe28a';
    circle(ctx, -4, -9, 1.8);
    ctx.fill();
    circle(ctx, 4, -9, 1.8);
    ctx.fill();
    ctx.restore();
  };
  const catX = variants.has('catMoved') ? 180 : 505;
  const catY = variants.has('catMoved') ? 200 : 250;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ellipse(ctx, catX, catY + 28, 22, 6);
  ctx.fill();
  cat(catX, catY);

  // Balloons - one can be missing
  const balloon = (x, y, color, shade) => {
    // String
    ctx.strokeStyle = 'rgba(70,70,80,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + 40);
    ctx.quadraticCurveTo(x + 4, y + 20, x - 2, y);
    ctx.stroke();
    // Balloon body
    ctx.fillStyle = color;
    ellipse(ctx, x, y - 12, 24, 30);
    ctx.fill();
    // Highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ellipse(ctx, x - 8, y - 24, 6, 10);
    ctx.fill();
    // Knot
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 18);
    ctx.lineTo(x + 6, y + 18);
    ctx.lineTo(x, y + 26);
    ctx.closePath();
    ctx.fill();
  };
  balloon(530, 180, '#e8674f', '#b8402f');
  balloon(560, 150, '#ffd166', '#c8a332');
  if (!variants.has('balloonMissing')) balloon(590, 170, '#c9a3f5', '#8a6fc8');

  /* ------------------------------------------------------------ Right stall / food cart */

  // Food cart with umbrella
  ctx.fillStyle = '#191129';
  ctx.fillRect(380, 165, 8, 125);
  ctx.fillRect(520, 165, 8, 125);

  // Umbrella stripes - pattern can change
  const umbrellaStripes = ['#f6e7c8', '#e8674f', '#f6e7c8', '#e8674f', '#f6e7c8', '#e8674f'];
  if (variants.has('umbrellaPattern')) {
    // Swap colors: make it teal/cream instead of cream/red
    umbrellaStripes[0] = '#e8e7f8';
    umbrellaStripes[1] = '#6ff0c9';
    umbrellaStripes[2] = '#e8e7f8';
    umbrellaStripes[3] = '#6ff0c9';
    umbrellaStripes[4] = '#e8e7f8';
    umbrellaStripes[5] = '#6ff0c9';
  }
  for (let i = 0; i < umbrellaStripes.length; i++) {
    ctx.fillStyle = umbrellaStripes[i];
    ctx.beginPath();
    ctx.moveTo(384 + i * 23, 173);
    ctx.lineTo(384 + (i + 1) * 23, 173);
    ctx.lineTo(395 + i * 23, 200);
    ctx.lineTo(371 + (i + 1) * 23, 200);
    ctx.closePath();
    ctx.fill();
  }
  // Umbrella scallops
  ctx.fillStyle = '#e8674f';
  for (let i = 0; i < 7; i++) {
    ellipse(ctx, 395 + i * 23, 200, 11.5, 8);
    ctx.fill();
  }

  // Cart body
  ctx.fillStyle = '#3a2a55';
  ctx.fillRect(388, 205, 130, 40);
  ctx.fillStyle = '#5c4478';
  ctx.fillRect(388, 205, 130, 8);
  // Wheels
  ctx.fillStyle = '#2a1d3f';
  circle(ctx, 410, 245, 14);
  ctx.fill();
  circle(ctx, 506, 245, 14);
  ctx.fill();
  ctx.fillStyle = '#4a3660';
  circle(ctx, 410, 245, 6);
  ctx.fill();
  circle(ctx, 506, 245, 6);
  ctx.fill();

  // Price board on cart
  ctx.fillStyle = '#f2e2b8';
  rr(ctx, 410, 175, 78, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#5c3f22';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JARS', 449, 186);

  // Jars on shelf - one can be missing
  const jarColors = ['#e8a33d', '#c9a3f5', '#6ff0c9', '#ff8a5c', '#f2c94c'];
  for (let i = 0; i < 5; i++) {
    if (variants.has('jarMissing') && i === 2) continue; // Third jar missing
    ctx.fillStyle = jarColors[i];
    rr(ctx, 400 + i * 26, 155, 16, 22, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    rr(ctx, 403 + i * 26, 158, 4, 14, 2);
    ctx.fill();
  }

  // Steam from cart
  const steam = (x, y, scale, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#e8e1f2';
    ctx.lineWidth = 5 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 10 * scale, y - 16 * scale, x + 10 * scale, y - 26 * scale, x, y - 44 * scale);
    ctx.stroke();
    ctx.restore();
  };
  steam(430, 200, 0.9, 0.5);
  steam(460, 196, 0.7, 0.35);
  if (variants.has('extraSteam')) steam(445, 180, 0.9, 0.55);

  // Signpost arrow - direction can flip
  const arrowRight = !variants.has('arrowFlipped');
  ctx.save();
  ctx.translate(300, 110);
  ctx.shadowColor = 'rgba(120,240,255,0.9)';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#7af0ff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (arrowRight) {
    ctx.moveTo(-30, 0);
    ctx.lineTo(30, 0);
    ctx.moveTo(12, -16);
    ctx.lineTo(30, 0);
    ctx.lineTo(12, 16);
  } else {
    ctx.moveTo(30, 0);
    ctx.lineTo(-30, 0);
    ctx.moveTo(-12, -16);
    ctx.lineTo(-30, 0);
    ctx.lineTo(-12, 16);
  }
  ctx.stroke();
  ctx.restore();

  // Crates - count can change
  ctx.fillStyle = '#6b4a2e';
  rr(ctx, 300, 250, 42, 42, 4);
  ctx.fill();
  ctx.strokeStyle = '#4a3120';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (variants.has('extraCrate')) {
    ctx.fillStyle = '#7a5535';
    rr(ctx, 340, 240, 40, 40, 4);
    ctx.fill();
    ctx.strokeStyle = '#4a3120';
    ctx.stroke();
  }

  // People (silhouettes) - hat color can change
  const hatColor = variants.has('hatColor') ? '#59c8e8' : '#e8674f';
  const person = (x, y, scale, body, hat) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = body;
    rr(ctx, -16, 0, 32, 64, 10);
    ctx.fill();
    ctx.fillStyle = hat;
    ellipse(ctx, 0, -6, 17, 6);
    ctx.fill();
    ctx.fillStyle = '#2a1d3f';
    circle(ctx, 0, -18, 12);
    ctx.fill();
    ctx.fillStyle = hat;
    rr(ctx, -12, -32, 24, 14, 6);
    ctx.fill();
    ctx.fillStyle = hat;
    rr(ctx, -20, -22, 40, 5, 2);
    ctx.fill();
    ctx.restore();
  };
  person(170, 280, 0.9, '#463266', '#ffd166');
  person(240, 262, 1, '#3a2a55', hatColor);
  person(372, 280, 0.86, '#463266', '#c9a3f5');

  // Bunting between stalls
  ctx.strokeStyle = 'rgba(232,225,242,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(24, 140);
  ctx.quadraticCurveTo(280, 172, 540, 138);
  ctx.stroke();
  const buntingColors = ['#e8674f', '#ffd166', '#6ff0c9', '#c9a3f5', '#ff8a5c'];
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = 24 + t * 516;
    const y = 140 + Math.sin(t * Math.PI) * 30;
    ctx.fillStyle = buntingColors[i % buntingColors.length];
    ctx.beginPath();
    ctx.moveTo(x - 9, y);
    ctx.lineTo(x + 9, y);
    ctx.lineTo(x, y + 17);
    ctx.closePath();
    ctx.fill();
  }

  // Vignette
  const vignette = ctx.createRadialGradient(
    SCENE.width / 2, SCENE.height / 2, SCENE.height * 0.3,
    SCENE.width / 2, SCENE.height / 2, SCENE.height * 0.85
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(8,5,16,0.35)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
}

// All three levels share the one night-market painter; difficulty comes from the
// difference list and radius per level (see differences.js), not from separate art.
// Keys must match the level ids in levels.js ('level1' | 'level2' | 'level3') —
// drawScene() looks the painter up by level id, so a missing key paints nothing.
const PAINTERS = { level1: market, level2: market, level3: market };

/** Paint one panel of a level: every id in `variants` is drawn the altered way. */
export function drawScene(ctx, levelId, variants, time = 0) {
  const painter = PAINTERS[levelId];
  if (!painter) return;
  ctx.save();
  painter(ctx, variants, time);
  ctx.restore();
}