// scene-painter.js — paints one Twin Moons Night Market panel procedurally.
// The same painter draws both panels; the right panel receives the set of
// active difference anchors and quietly alters exactly those features, so a
// difference is always a real, fair visual change at its catalogued spot.

import { PANEL_W, PANEL_H } from './difference-forge.js';

// Per-scene look: sky, roofs, awnings, what the stalls sell, stall signage.
export const SCENE_LOOKS = [
  { sky: ['#1b2350', '#4a2c6d'], roof: '#2c2150', wall: '#4b3566', awning: ['#c73e54', '#f2d8a7'],
    ground: '#33254d', accent: '#ffb84d', goods: 'bottle', words: ['TEA', 'LANTERNS', 'SWEETS'] },
  { sky: ['#241243', '#123c4a'], roof: '#1d2b4a', wall: '#2e4356', awning: ['#1f8a8c', '#e8f3d8'],
    ground: '#22303f', accent: '#7ef0c9', goods: 'potion', words: ['ELIXIRS', 'POTIONS', 'HERBS'] },
  { sky: ['#0e2a52', '#175263'], roof: '#173a5e', wall: '#2b4a63', awning: ['#e0654a', '#f7e3b0'],
    ground: '#274b57', accent: '#ffd166', goods: 'fruit', words: ['FRUIT', 'TEA', 'TOYS'], canal: true },
  { sky: ['#2a2148', '#54406e'], roof: '#33284f', wall: '#4a3a5e', awning: ['#d9a441', '#f4ead2'],
    ground: '#3a2f4a', accent: '#ffe29a', goods: 'book', words: ['BOOKS', 'CLOCKS', 'MAPS'] },
  { sky: ['#3d1533', '#7a2e35'], roof: '#47203c', wall: '#5e3049', awning: ['#e07b39', '#f6dfae'],
    ground: '#472a3d', accent: '#ffcf6e', goods: 'spice', words: ['SPICES', 'SAFFRON', 'TEA'] },
  { sky: ['#0f3340', '#1d5c4d'], roof: '#17403a', wall: '#2c5548', awning: ['#3f9e63', '#f2e8b5'],
    ground: '#26473c', accent: '#ffe08a', goods: 'plant', words: ['BLOOMS', 'SEEDS', 'HONEY'] },
  { sky: ['#0a2e3f', '#14505a'], roof: '#123a44', wall: '#26505a', awning: ['#2a9db8', '#eaf6c8'],
    ground: '#1e4049', accent: '#b8ff9e', goods: 'toy', words: ['TOYS', 'LANTERNS', 'KITES'] },
  { sky: ['#2b1042', '#6d2450'], roof: '#3a1a4a', wall: '#55305e', awning: ['#d94f7a', '#ffe3b3'],
    ground: '#40284a', accent: '#ffd166', goods: 'cake', words: ['CAKES', 'PRIZES', 'TEA'] },
];

const STALLS = [
  { x: 30, w: 160 }, { x: 212, w: 160 }, { x: 394, w: 160 },
];
const LANTERN_SPOTS = [
  { x: 70, y: 145 }, { x: 150, y: 165 }, { x: 230, y: 176 },
  { x: 354, y: 176 }, { x: 434, y: 165 }, { x: 514, y: 145 },
];
const WARE_COLORS = ['#e4572e', '#2a9d8f', '#e9c46a', '#9b5de5', '#ef476f', '#4cc9f0', '#f15bb5', '#80ed99'];

// Deterministic little RNG so both panels (and every repaint) match exactly.
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rotation = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function crescent(ctx, x, y, r, color, cutColor) {
  circle(ctx, x, y, r, color);
  circle(ctx, x + r * 0.45, y - r * 0.2, r * 0.82, cutColor);
}
function starGlyph(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

// Pick the bold trick early, the subtler one once the market gets sneaky.
function trickColor(sceneIndex, normal, boldAlt, subtleAlt) {
  return sceneIndex >= 5 ? subtleAlt : boldAlt;
}

function paintSkyAndMoons(ctx, sceneIndex, look, active, rand) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, look.sky[0]); grad.addColorStop(0.62, look.sky[1]); grad.addColorStop(1, look.ground);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  for (let i = 0; i < 110; i++) {
    const x = rand() * PANEL_W, y = rand() * 240, r = 0.6 + rand() * 1.5;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    circle(ctx, x, y, r, '#fff7dd');
  }
  ctx.globalAlpha = 1;
  if (active.has('starCluster')) {
    const spots = [[188, 40], [205, 30], [222, 44], [196, 58], [216, 62]];
    for (const [x, y] of spots) {
      circle(ctx, x, y, 2.6, '#ffffff');
      ctx.strokeStyle = 'rgba(255,244,190,0.9)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
  }

  // The twin moons themselves: one grand, one small and ringed.
  glow(ctx, 490, 78, 95, 'rgba(255,230,170,0.35)');
  circle(ctx, 490, 78, 38, '#f7e7bd');
  circle(ctx, 476, 66, 7, '#e3cd9c'); circle(ctx, 500, 92, 5.5, '#e3cd9c'); circle(ctx, 472, 92, 4, '#e8d5a8');
  if (active.has('moonCrater')) circle(ctx, 500, 68, 8.5, '#d9bf8a');
  ctx.strokeStyle = 'rgba(190,160,105,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(490, 78, 38, 0, Math.PI * 2); ctx.stroke();

  glow(ctx, 92, 62, 62, 'rgba(190,225,255,0.30)');
  circle(ctx, 92, 62, 24, '#dfeef7');
  circle(ctx, 84, 55, 4.5, '#bcd4e4'); circle(ctx, 100, 70, 3.5, '#c4dbea');
  if (!active.has('smallMoonRing')) {
    ctx.save(); ctx.translate(92, 62); ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(255,214,150,0.95)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 47, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function paintRoofscape(ctx, sceneIndex, look, active, rand) {
  // Far rooftops, a dark skyline behind everything.
  ctx.fillStyle = 'rgba(16,14,38,0.75)';
  let x = -10;
  while (x < PANEL_W) {
    const w = 46 + rand() * 60, top = 222 + rand() * 36;
    ctx.fillRect(x, top, w, 300 - top);
    ctx.beginPath();
    ctx.moveTo(x - 4, top); ctx.lineTo(x + w / 2, top - 22 - rand() * 16); ctx.lineTo(x + w + 4, top);
    ctx.closePath(); ctx.fill();
    x += w + 6;
  }
  for (let i = 0; i < 26; i++) {
    ctx.globalAlpha = 0.5 + rand() * 0.5;
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(rand() * PANEL_W, 238 + rand() * 52, 4, 6);
  }
  ctx.globalAlpha = 1;

  // Side buildings with tiled roofs.
  for (const side of [0, 1]) {
    const bx = side === 0 ? -14 : 414, bw = 184;
    ctx.fillStyle = look.wall; ctx.fillRect(bx, 208, bw, 238);
    ctx.fillStyle = look.roof;
    ctx.beginPath();
    ctx.moveTo(bx - 8, 214); ctx.lineTo(bx + bw / 2, 164); ctx.lineTo(bx + bw + 8, 214);
    ctx.closePath(); ctx.fill();
    // Moonlit rim along the roof slopes so silhouettes read against the sky.
    ctx.strokeStyle = 'rgba(255,233,189,0.4)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx - 8, 214); ctx.lineTo(bx + bw / 2, 164); ctx.lineTo(bx + bw + 8, 214);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(bx + (bw / 2) * (1 - i / 5) - 4, 214 - i * 10);
      ctx.lineTo(bx + bw - (bw / 2) * (1 - i / 5) + 4, 214 - i * 10);
      ctx.stroke();
    }
    // Brick speckle so walls reward a close look.
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 40; i++) ctx.fillRect(bx + rand() * bw, 220 + rand() * 210, 9, 3);
  }

  // Centre tower with the round clock-window.
  ctx.fillStyle = look.wall; ctx.fillRect(248, 166, 88, 280);
  ctx.fillStyle = look.roof;
  ctx.beginPath();
  ctx.moveTo(238, 172); ctx.lineTo(292, 102); ctx.lineTo(346, 172);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,189,0.45)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(238, 172); ctx.lineTo(292, 102); ctx.lineTo(346, 172);
  ctx.stroke();
  circle(ctx, 292, 100, 5, look.accent);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(292 - i * 9, 172 - i * 11.5); ctx.lineTo(292 + i * 9, 172 - i * 11.5);
    ctx.stroke();
  }
  glow(ctx, 292, 198, 44, 'rgba(255,220,150,0.28)');
  circle(ctx, 292, 198, 22, '#f9e3ae');
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(292, 198, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(122,74,33,0.7)';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(292 + Math.cos(a) * 17, 198 + Math.sin(a) * 17);
    ctx.lineTo(292 + Math.cos(a) * 20, 198 + Math.sin(a) * 20);
    ctx.stroke();
  }
  const moved = active.has('roundWindow');
  ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(292, 198);
  ctx.lineTo(292 + (moved ? 11 : -4), 198 + (moved ? 7 : -13)); ctx.stroke();
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(292, 198);
  ctx.lineTo(292 + (moved ? -13 : 12), 198 + (moved ? -5 : 6)); ctx.stroke();
  circle(ctx, 292, 198, 3, '#4a2c14');

  // Side windows: one may go dark, the other may light up.
  paintWindow(ctx, 72, 244, active.has('leftWindow'));
  paintWindow(ctx, 500, 244, !active.has('windowLit'));

  // Chimney and its smoke puffs on the right roof.
  ctx.fillStyle = '#5a3a4a'; ctx.fillRect(536, 156, 20, 52);
  ctx.fillStyle = '#6e475a'; ctx.fillRect(532, 150, 28, 9);
  const puffs = active.has('smokePuffs') ? 4 : 3;
  for (let i = 0; i < puffs; i++) {
    ctx.globalAlpha = 0.5 - i * 0.09;
    circle(ctx, 546 + i * 7, 138 - i * 15, 8 + i * 3.5, '#cfd6ea');
  }
  ctx.globalAlpha = 1;

  // Rooftop flag (left) and a quiet twin on the right.
  paintFlag(ctx, 40, active.has('flagColor')
    ? trickColor(sceneIndex, '', '#e84393', '#c86b98') : '#17a398');
  paintFlag(ctx, 540, '#e9c46a');

  // The roof bird, present unless it has flown.
  if (!active.has('birdMissing')) {
    ctx.fillStyle = '#20264a';
    ellipse(ctx, 252, 152, 11, 8, '#20264a', -0.5);
    circle(ctx, 261, 144, 6, '#20264a');
    ctx.beginPath(); ctx.moveTo(266, 144); ctx.lineTo(273, 146); ctx.lineTo(266, 148);
    ctx.closePath(); ctx.fillStyle = '#ffb84d'; ctx.fill();
    ctx.strokeStyle = '#20264a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(243, 157); ctx.lineTo(232, 166); ctx.stroke();
    circle(ctx, 262, 143, 1.6, '#fff3cf');
  }

  // Paper crane dangling from the lantern string.
  ctx.strokeStyle = 'rgba(255,240,210,0.65)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(186, 166); ctx.lineTo(186, 188); ctx.stroke();
  const crane = active.has('paperCrane')
    ? trickColor(sceneIndex, '', '#4cc9f0', '#a8c6e8') : '#f6f1e7';
  ctx.fillStyle = crane;
  ctx.beginPath();
  ctx.moveTo(186, 196); ctx.lineTo(168, 184); ctx.lineTo(182, 202); ctx.lineTo(190, 210);
  ctx.lineTo(196, 200); ctx.lineTo(206, 186); ctx.closePath(); ctx.fill();
}

function paintWindow(ctx, x, y, lit) {
  roundRect(ctx, x - 17, y - 22, 34, 44, 8, lit ? '#ffd98a' : '#232946');
  if (lit) glow(ctx, x, y, 40, 'rgba(255,205,110,0.30)');
  ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 17, y - 22, 34, 44, 8); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 22); ctx.lineTo(x, y + 22);
  ctx.moveTo(x - 17, y); ctx.lineTo(x + 17, y);
  ctx.stroke();
  // Flower box under every window.
  roundRect(ctx, x - 19, y + 22, 38, 9, 3, '#6e4525');
  for (let i = 0; i < 5; i++) circle(ctx, x - 14 + i * 7, y + 21, 3.2, ['#ef476f', '#ffd166', '#f15bb5'][i % 3]);
}

function paintFlag(ctx, poleX, color) {
  ctx.strokeStyle = '#2c2138'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(poleX, 216); ctx.lineTo(poleX, 176); ctx.stroke();
  circle(ctx, poleX, 174, 3.4, '#ffd166');
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(poleX, 180);
  ctx.quadraticCurveTo(poleX + 16, 176, poleX + 30, 184);
  ctx.quadraticCurveTo(poleX + 16, 190, poleX, 198);
  ctx.closePath(); ctx.fill();
  starGlyph(ctx, poleX + 12, 188, 5, 'rgba(255,248,225,0.9)');
}

function paintLanternString(ctx, sceneIndex, look, active) {
  ctx.strokeStyle = 'rgba(30,22,48,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-4, 104); ctx.quadraticCurveTo(292, 196, 588, 104);
  ctx.stroke();
  LANTERN_SPOTS.forEach((spot, i) => {
    const isColorSpot = spot.x === 150;
    const isMissingSpot = spot.x === 354;
    const isSizeSpot = spot.x === 434;
    if (isMissingSpot && active.has('lanternMissing')) {
      // The empty hook still dangles, fair and findable.
      ctx.strokeStyle = 'rgba(30,22,48,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(spot.x, spot.y - 28); ctx.lineTo(spot.x, spot.y - 12); ctx.stroke();
      circle(ctx, spot.x, spot.y - 10, 3, '#8a7a5c');
      return;
    }
    let scale = 1;
    if (isSizeSpot && active.has('lanternSize')) scale = sceneIndex >= 5 ? 1.34 : 1.52;
    const warm = ['#ffb84d', '#ff8fa3', '#ffd166', '#ffb84d', '#ff9e6e', '#ffd166'][i];
    const fill = isColorSpot && active.has('lanternColor')
      ? trickColor(sceneIndex, '', '#17c3b2', '#c9a86a') : warm;
    ctx.strokeStyle = 'rgba(30,22,48,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(spot.x, spot.y - 26 * scale); ctx.lineTo(spot.x, spot.y - 15 * scale); ctx.stroke();
    glow(ctx, spot.x, spot.y, 46 * scale, 'rgba(255,190,90,0.30)');
    ellipse(ctx, spot.x, spot.y, 15 * scale, 18 * scale, fill);
    ctx.strokeStyle = 'rgba(120,60,20,0.45)'; ctx.lineWidth = 1.6;
    for (const f of [-0.62, -0.3, 0, 0.3, 0.62]) {
      ctx.beginPath();
      ctx.ellipse(spot.x, spot.y, Math.abs(f) * 15 * scale + 0.1, 18 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    roundRect(ctx, spot.x - 7 * scale, spot.y - 20 * scale, 14 * scale, 5, 2, '#7a4a21');
    roundRect(ctx, spot.x - 7 * scale, spot.y + 16 * scale, 14 * scale, 5, 2, '#7a4a21');
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(spot.x, spot.y + 21 * scale); ctx.lineTo(spot.x, spot.y + 30 * scale); ctx.stroke();
    circle(ctx, spot.x, spot.y + 32 * scale, 2.6, '#e4572e');
  });
}

// One ware on a counter; shape follows the scene's trade.
function paintWare(ctx, kind, x, baseY, color, heightScale = 1) {
  const h = 34 * heightScale;
  ctx.save(); ctx.translate(x, baseY); ctx.scale(1, heightScale);
  if (kind === 'bottle' || kind === 'potion') {
    if (kind === 'bottle') {
      roundRect(ctx, -8, -26, 16, 26, 4, color);
      roundRect(ctx, -3.4, -36, 6.8, 12, 2, color);
      roundRect(ctx, -3.4, -39, 6.8, 5, 1.6, '#c89b6a');
      roundRect(ctx, -5.5, -19, 11, 10, 2, 'rgba(255,248,230,0.92)');
      starGlyph(ctx, 0, -14, 3.4, '#8a5a2b');
    } else {
      circle(ctx, 0, -13, 13, color);
      roundRect(ctx, -3.6, -34, 7.2, 12, 2, color);
      circle(ctx, 0, -36, 4.4, '#e8dcc0');
      circle(ctx, -4, -16, 2.4, 'rgba(255,255,255,0.75)');
      circle(ctx, 4, -9, 1.8, 'rgba(255,255,255,0.65)');
      circle(ctx, 1, -20, 1.5, 'rgba(255,255,255,0.6)');
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-6, -24, 3, 18);
  } else if (kind === 'fruit') {
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.moveTo(-13, -12); ctx.lineTo(13, -12); ctx.lineTo(9, 0); ctx.lineTo(-9, 0);
    ctx.closePath(); ctx.fill();
    circle(ctx, -7, -15, 6.4, color); circle(ctx, 0, -19, 6.8, color); circle(ctx, 7, -15, 6.4, color);
    circle(ctx, -2, -22, 2, 'rgba(255,255,255,0.55)');
    ellipse(ctx, 3, -26, 4.6, 2.4, '#57a773', -0.5);
  } else if (kind === 'book') {
    const widths = [22, 19, 16];
    widths.forEach((w, i) => {
      roundRect(ctx, -w / 2, -9 - i * 9, w, 8.4, 1.6, i === 1 ? color : WARE_COLORS[(i * 3 + 1) % WARE_COLORS.length]);
      ctx.fillStyle = 'rgba(255,248,230,0.9)';
      ctx.fillRect(-w / 2 + 2.4, -7.4 - i * 9, w - 4.8, 2);
    });
  } else if (kind === 'spice') {
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath(); ctx.moveTo(-13, -8); ctx.lineTo(13, -8); ctx.lineTo(7, 0); ctx.lineTo(-7, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-11, -8); ctx.quadraticCurveTo(0, -34, 11, -8); ctx.closePath(); ctx.fill();
    circle(ctx, -3, -18, 1.7, 'rgba(255,255,255,0.5)');
    circle(ctx, 4, -13, 1.4, 'rgba(0,0,0,0.25)');
  } else if (kind === 'plant') {
    ctx.fillStyle = '#b0613c';
    ctx.beginPath(); ctx.moveTo(-9, -14); ctx.lineTo(9, -14); ctx.lineTo(6.4, 0); ctx.lineTo(-6.4, 0);
    ctx.closePath(); ctx.fill();
    roundRect(ctx, -10, -17, 20, 5, 2, '#c97a4e');
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.42;
      ellipse(ctx, Math.cos(a) * 10, -17 + Math.sin(a) * 12, 8.5, 3.6, i % 2 ? '#3f9e63' : color, a);
    }
    circle(ctx, 0, -30, 4, '#ef476f'); circle(ctx, -8, -24, 3.2, '#ffd166'); circle(ctx, 8, -24, 3.2, '#f15bb5');
  } else if (kind === 'toy') {
    roundRect(ctx, -11, -24, 22, 24, 5, color);
    ctx.fillStyle = 'rgba(255,248,230,0.92)';
    ctx.fillRect(-11, -17, 22, 4.4); ctx.fillRect(-11, -8, 22, 4.4);
    starGlyph(ctx, 0, -12.6, 4.6, '#7a3b12');
    circle(ctx, 0, -28, 4.4, '#ffd166');
  } else { // cake
    roundRect(ctx, -13, -13, 26, 13, 3, color);
    roundRect(ctx, -10, -23, 20, 11, 3, 'rgba(255,244,224,0.95)');
    for (let i = 0; i < 4; i++) circle(ctx, -9 + i * 6, -13.5, 3, 'rgba(255,244,224,0.95)');
    circle(ctx, 0, -27, 4.2, '#d90429');
    ellipse(ctx, 4, -30, 4, 2, '#57a773', -0.5);
  }
  ctx.restore();
  return h;
}

function paintStall(ctx, sceneIndex, look, active, stallIndex) {
  const stall = STALLS[stallIndex];
  const cx = stall.x + stall.w / 2;
  // Shadowed interior and back shelf of tiny jars.
  ctx.fillStyle = 'rgba(18,14,36,0.82)';
  ctx.fillRect(stall.x + 4, 318, stall.w - 8, 52);
  for (let i = 0; i < 9; i++) {
    const jx = stall.x + 16 + i * 16.5;
    roundRect(ctx, jx - 4.6, 326 + (i % 3) * 2, 9.2, 15, 2.6,
      WARE_COLORS[(i + stallIndex * 3 + sceneIndex) % WARE_COLORS.length]);
    ctx.globalAlpha = 0.55; ctx.fillStyle = '#14102a'; ctx.fillRect(jx - 4.6, 326 + (i % 3) * 2, 9.2, 15);
    ctx.globalAlpha = 1;
  }
  // Posts.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(stall.x + 3, 316, 7, 128); ctx.fillRect(stall.x + stall.w - 10, 316, 7, 128);

  // Striped awning; one stall's stripes may secretly shift hue.
  const bandKey = ['leftAwningBand', 'awningBand', 'rightAwningBand'][stallIndex];
  const stripeA = active.has(bandKey)
    ? trickColor(sceneIndex, '', '#2a9d8f', shadeToward(look.awning[0])) : look.awning[0];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(stall.x + 12, 272); ctx.lineTo(stall.x + stall.w - 12, 272);
  ctx.lineTo(stall.x + stall.w + 4, 322); ctx.lineTo(stall.x - 4, 322);
  ctx.closePath(); ctx.clip();
  const stripeW = (stall.w + 8) / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : look.awning[1];
    ctx.fillRect(stall.x - 4 + i * stripeW, 268, stripeW, 58);
  }
  const shade = ctx.createLinearGradient(0, 272, 0, 322);
  shade.addColorStop(0, 'rgba(255,255,255,0.16)'); shade.addColorStop(1, 'rgba(20,10,40,0.28)');
  ctx.fillStyle = shade; ctx.fillRect(stall.x - 4, 268, stall.w + 8, 58);
  ctx.restore();
  // Scalloped awning hem.
  for (let i = 0; i < 8; i++) {
    const sx = stall.x - 4 + (i + 0.5) * stripeW;
    ctx.beginPath(); ctx.arc(sx, 322, stripeW / 2, 0, Math.PI);
    ctx.fillStyle = i % 2 === 0 ? stripeA : look.awning[1]; ctx.fill();
  }
  // Garland of tiny pennants under the hem.
  for (let i = 0; i < 7; i++) {
    const gx = stall.x + 14 + i * 22;
    ctx.fillStyle = WARE_COLORS[(i + stallIndex * 2) % WARE_COLORS.length];
    ctx.beginPath(); ctx.moveTo(gx, 330); ctx.lineTo(gx + 11, 330); ctx.lineTo(gx + 5.5, 341);
    ctx.closePath(); ctx.fill();
  }

  // Counter with panelled front and the stall's painted word.
  roundRect(ctx, stall.x, 368, stall.w, 76, 5, '#6e4525');
  roundRect(ctx, stall.x - 3, 362, stall.w + 6, 11, 4, '#8a5a33');
  ctx.fillStyle = 'rgba(255,230,190,0.10)';
  for (let i = 0; i < 3; i++) ctx.fillRect(stall.x + 12 + i * 50, 380, 40, 52);
  ctx.strokeStyle = 'rgba(40,22,10,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) ctx.strokeRect(stall.x + 12 + i * 50, 380, 40, 52);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(look.words[stallIndex].split('').join(' '), cx, 424);

  // String bulbs along the counter front; one may glow green.
  ctx.strokeStyle = 'rgba(30,22,48,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(stall.x + 6, 388);
  ctx.quadraticCurveTo(cx, 402, stall.x + stall.w - 6, 388); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const bx = stall.x + 16 + i * 28;
    const by = 392 + Math.sin((i / 5) * Math.PI) * 5;
    const isGreenSpot = stallIndex === 2 && i === 3; // lands on x=494
    const bulb = isGreenSpot && active.has('bulbColor')
      ? trickColor(sceneIndex, '', '#51e07a', '#a8e063') : '#ffd98a';
    glow(ctx, bx, by, 15, 'rgba(255,205,110,0.35)');
    circle(ctx, bx, by, 4.4, bulb);
  }
}

// Nudge a hex colour toward a contrasting hue for the subtle late-game
// awning trick: green awnings lean violet, warm ones lean teal.
function shadeToward(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const target = g > r && g > b ? [146, 74, 184] : [42, 157, 143];
  const mix = (v, t) => Math.round(v + (t - v) * 0.52);
  return `rgb(${mix(r, target[0])},${mix(g, target[1])},${mix(b, target[2])})`;
}

function paintCounterWares(ctx, sceneIndex, look, active) {
  const baseY = 368;
  const leftSlots = [55, 79, 103, 127, 151, 175];
  leftSlots.forEach((x, i) => {
    if (x === 103 && active.has('goodsMissing')) return;
    let color = WARE_COLORS[(i * 2 + sceneIndex) % WARE_COLORS.length];
    if (x === 151 && active.has('goodsColor')) {
      color = trickColor(sceneIndex, '', '#12b5a5', '#d98a4a');
    }
    paintWare(ctx, look.goods, x, baseY, color);
  });
  const centerSlots = [238, 262, 286, 310, 334];
  centerSlots.forEach((x, i) => {
    if (x === 238 && active.has('centerMissing')) return;
    paintWare(ctx, look.goods, x, baseY, WARE_COLORS[(i * 3 + 2 + sceneIndex) % WARE_COLORS.length]);
  });
  const rightSlots = [418, 449, 480, 511, 542];
  rightSlots.forEach((x, i) => {
    let color = WARE_COLORS[(i * 2 + 5 + sceneIndex) % WARE_COLORS.length];
    if (x === 511 && active.has('toyColor')) {
      color = trickColor(sceneIndex, '', '#4361ee', '#c97a8a');
    }
    const tall = x === 480 && active.has('jarHeight') ? (sceneIndex >= 5 ? 1.3 : 1.48) : 1;
    paintWare(ctx, look.goods, x, baseY, color, tall * 1.08);
  });

  // The kettle at the middle counter's end, plus two cups.
  const kettle = active.has('kettleColor')
    ? trickColor(sceneIndex, '', '#8e44ec', '#a86a7a') : '#c97b4a';
  ellipse(ctx, 356, 356, 13, 11, kettle);
  ctx.beginPath(); ctx.moveTo(344, 352); ctx.lineTo(334, 344); ctx.lineTo(342, 358);
  ctx.closePath(); ctx.fillStyle = kettle; ctx.fill();
  ctx.strokeStyle = kettle; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(356, 348, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  circle(ctx, 356, 344, 3.4, '#5a3a22');
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(349, 348, 3.4, 13);
  // Steam curls.
  ctx.strokeStyle = 'rgba(255,248,230,0.75)'; ctx.lineWidth = 2;
  for (const dx of [-4, 4]) {
    ctx.beginPath();
    ctx.moveTo(356 + dx, 338);
    ctx.quadraticCurveTo(352 + dx, 330, 357 + dx, 323);
    ctx.stroke();
  }

  // Hanging sign over the middle counter: crescent, or secretly a star.
  ctx.strokeStyle = 'rgba(30,22,48,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(272, 320); ctx.lineTo(276, 330); ctx.moveTo(312, 320); ctx.lineTo(308, 330);
  ctx.stroke();
  roundRect(ctx, 262, 330, 60, 30, 7, '#3d2b52');
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(262, 330, 60, 30, 7); ctx.stroke();
  if (active.has('signGlyph')) starGlyph(ctx, 292, 345, 10, '#ffd166');
  else {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(262, 330, 60, 30, 7); ctx.clip();
    crescent(ctx, 292, 345, 10, '#ffd166', '#3d2b52');
    ctx.restore();
  }
  circle(ctx, 272, 345, 2.2, '#ffd166'); circle(ctx, 312, 345, 2.2, '#ffd166');

  // Tall banner on the right stall's pole.
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(404, 268, 5, 176);
  ctx.beginPath();
  ctx.moveTo(394, 282); ctx.lineTo(418, 282); ctx.lineTo(418, 332); ctx.lineTo(406, 344); ctx.lineTo(394, 332);
  ctx.closePath(); ctx.fillStyle = look.awning[0]; ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,189,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  if (active.has('bannerGlyph')) {
    ctx.save(); ctx.translate(406, 308); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffe9bd'; ctx.fillRect(-8, -8, 16, 16); ctx.restore();
  } else {
    circle(ctx, 406, 308, 10, '#ffe9bd');
    circle(ctx, 406, 308, 5.5, look.awning[0]);
  }
  starGlyph(ctx, 406, 328, 5, '#ffe9bd');

  // Herb bundle hanging in the gap between left and middle stalls.
  if (!active.has('herbMissing')) {
    ctx.strokeStyle = 'rgba(30,22,48,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(196, 300); ctx.lineTo(196, 312); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = Math.PI / 2 + (i - 3) * 0.34;
      ellipse(ctx, 196 + Math.cos(a) * 11, 314 + Math.sin(a) * 13, 11, 4.4,
        i % 2 ? '#3f9e63' : '#57a773', a);
    }
    roundRect(ctx, 190, 308, 12, 7, 2, '#c89b6a');
  }
}

function paintGroundAndForeground(ctx, sceneIndex, look, active, rand) {
  // Cobblestone market floor (or dock planks over canal water).
  ctx.fillStyle = look.ground; ctx.fillRect(0, 442, PANEL_W, PANEL_H - 442);
  if (look.canal) {
    ctx.fillStyle = '#7a5a38'; ctx.fillRect(0, 442, PANEL_W, 26);
    ctx.strokeStyle = 'rgba(40,24,10,0.6)'; ctx.lineWidth = 2;
    for (let x = 0; x < PANEL_W; x += 42) {
      ctx.beginPath(); ctx.moveTo(x, 442); ctx.lineTo(x, 468); ctx.stroke();
    }
    const water = ctx.createLinearGradient(0, 468, 0, 500);
    water.addColorStop(0, '#175263'); water.addColorStop(1, '#0e3547');
    ctx.fillStyle = water; ctx.fillRect(0, 468, PANEL_W, 32);
    for (let i = 0; i < 5; i++) { // koi silhouettes under the surface
      const kx = 60 + rand() * 460, ky = 478 + rand() * 16;
      ellipse(ctx, kx, ky, 13, 4.6, i % 2 ? 'rgba(255,150,90,0.75)' : 'rgba(255,240,220,0.7)');
      ctx.beginPath(); ctx.moveTo(kx - 12, ky); ctx.lineTo(kx - 20, ky - 5); ctx.lineTo(kx - 20, ky + 5);
      ctx.closePath(); ctx.fillStyle = 'rgba(255,170,110,0.7)'; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(190,235,255,0.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) {
      const rx = rand() * PANEL_W, ry = 472 + rand() * 24;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 16 + rand() * 22, ry); ctx.stroke();
    }
  } else {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 15; i++) {
        const cxp = i * 41 + (row % 2) * 20 + rand() * 6;
        const cyp = 452 + row * 14;
        ellipse(ctx, cxp, cyp, 18, 6.4, row % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.16)');
      }
    }
  }

  // Woven rug with a centre diamond that may change colour.
  ellipse(ctx, 360, 482, 98, 17, '#7a2e4a');
  ellipse(ctx, 360, 482, 84, 13.5, '#93355a');
  ellipse(ctx, 360, 482, 62, 10, '#7a2e4a');
  ctx.save(); ctx.translate(360, 480); ctx.scale(1, 0.42); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = active.has('rugDiamond')
    ? trickColor(sceneIndex, '', '#17c3b2', '#c97a9a') : '#ffd166';
  ctx.fillRect(-13, -13, 26, 26); ctx.restore();

  // Puddle catching a moon's reflection.
  ellipse(ctx, 196, 484, 44, 10, 'rgba(90,140,190,0.5)');
  const streak = active.has('puddleGlow')
    ? trickColor(sceneIndex, '', '#7ef0c9', '#a0d8c9') : '#ffe6b0';
  ctx.strokeStyle = streak; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.85;
  for (const [dx, w] of [[-22, 26], [-8, 34], [8, 22]]) {
    ctx.beginPath(); ctx.moveTo(196 + dx, 482 + Math.abs(dx) / 9); ctx.lineTo(196 + dx + w, 482 + Math.abs(dx) / 9); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Flower pot, front left; extra blossoms may open.
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * 0.36;
    ellipse(ctx, 66 + Math.cos(a) * 17, 452 + Math.sin(a) * 15, 14, 5,
      i % 2 ? '#2f7d4f' : '#3f9e63', a);
  }
  const blossoms = active.has('flowerCount')
    ? [[44, 434], [58, 426], [72, 430], [86, 438], [50, 446], [66, 440], [80, 450], [60, 452], [74, 420]]
    : [[50, 438], [66, 430], [82, 440], [58, 450], [76, 452]];
  blossoms.forEach(([x, y], i) => {
    circle(ctx, x, y, 5.4, ['#ef476f', '#ffd166', '#f15bb5', '#ff8fa3'][i % 4]);
    circle(ctx, x, y, 2, '#fff3cf');
  });
  ctx.fillStyle = '#a85a38';
  ctx.beginPath(); ctx.moveTo(42, 458); ctx.lineTo(90, 458); ctx.lineTo(82, 492); ctx.lineTo(50, 492);
  ctx.closePath(); ctx.fill();
  roundRect(ctx, 38, 452, 56, 10, 3, '#c97a4e');

  // Crate stack, centre; another crate may join it.
  paintCrate(ctx, 238, 448, 62, 44);
  if (active.has('crateCount')) paintCrate(ctx, 248, 412, 44, 36);
  else { // a sack of grain rests there instead
    ellipse(ctx, 268, 436, 20, 14, '#c9a86a');
    roundRect(ctx, 258, 418, 20, 9, 4, '#b8935a');
  }

  // Barrel, right of centre; its hoop may change metal.
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(426, 448); ctx.quadraticCurveTo(418, 470, 428, 492);
  ctx.lineTo(456, 492); ctx.quadraticCurveTo(466, 470, 458, 448);
  ctx.closePath(); ctx.fill();
  ellipse(ctx, 442, 448, 16, 5.4, '#96683f');
  ctx.strokeStyle = 'rgba(40,22,10,0.5)'; ctx.lineWidth = 2;
  for (const dx of [-8, 0, 8]) {
    ctx.beginPath(); ctx.moveTo(442 + dx, 449); ctx.quadraticCurveTo(442 + dx * 1.25, 470, 442 + dx, 491); ctx.stroke();
  }
  ctx.strokeStyle = active.has('barrelBand')
    ? trickColor(sceneIndex, '', '#17c3b2', '#b8935a') : '#3d3d4a';
  ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(423, 462); ctx.quadraticCurveTo(442, 468, 461, 462); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(425, 482); ctx.quadraticCurveTo(442, 487, 459, 482); ctx.stroke();

  paintCat(ctx, sceneIndex, active);
  paintMarketGoers(ctx, sceneIndex);
}

function paintCrate(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 3, '#96683f');
  ctx.strokeStyle = 'rgba(50,30,12,0.65)'; ctx.lineWidth = 2.4;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y + h);
  ctx.moveTo(x + w, y); ctx.lineTo(x, y + h);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,190,0.14)'; ctx.fillRect(x, y, w, 6);
}

function paintCat(ctx, sceneIndex, active) {
  // Tail first, curling one way or secretly the other.
  ctx.strokeStyle = '#2e2a4a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath();
  if (active.has('catTail')) {
    // Tail wraps around the front instead of curling up the right side.
    ctx.moveTo(510, 486); ctx.quadraticCurveTo(486, 494, 484, 472);
    ctx.quadraticCurveTo(483, 460, 492, 458);
  } else {
    ctx.moveTo(532, 478); ctx.quadraticCurveTo(560, 478, 556, 454);
    ctx.quadraticCurveTo(554, 442, 544, 446);
  }
  ctx.stroke();
  if (!active.has('catTail')) {
    ctx.strokeStyle = '#45406e'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(554, 458); ctx.lineTo(550, 450); ctx.stroke();
  }
  // Sitting body, head, ears.
  ellipse(ctx, 518, 466, 24, 26, '#37325c');
  ellipse(ctx, 512, 472, 14, 18, '#45406e');
  circle(ctx, 512, 438, 17, '#37325c');
  ctx.fillStyle = '#37325c';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(512 + s * 13, 428); ctx.lineTo(512 + s * 16, 412); ctx.lineTo(512 + s * 3, 422);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e88ca0';
    ctx.beginPath();
    ctx.moveTo(512 + s * 11, 425); ctx.lineTo(512 + s * 13.4, 416); ctx.lineTo(512 + s * 5, 421);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#37325c';
  }
  // Contented closed eyes, nose, whiskers.
  ctx.strokeStyle = '#e8e2f5'; ctx.lineWidth = 2.2;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(512 + s * 7, 438, 3.6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(232,226,245,0.7)';
    for (const dy of [-2, 2]) {
      ctx.beginPath(); ctx.moveTo(512 + s * 9, 445 + dy);
      ctx.lineTo(512 + s * 21, 443 + dy * 1.8); ctx.stroke();
    }
    ctx.strokeStyle = '#e8e2f5'; ctx.lineWidth = 2.2;
  }
  ctx.fillStyle = '#e88ca0';
  ctx.beginPath(); ctx.moveTo(509, 444); ctx.lineTo(515, 444); ctx.lineTo(512, 448);
  ctx.closePath(); ctx.fill();
  // Collar and bell, unless they have vanished.
  if (!active.has('catCollar')) {
    ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.arc(512, 450, 13, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    glow(ctx, 512, 463, 14, 'rgba(255,209,102,0.5)');
    circle(ctx, 512, 463, 5.4, '#ffd166');
    circle(ctx, 512, 465, 1.8, '#8a5a2b');
  }
  // Front paws.
  ellipse(ctx, 502, 490, 8, 4.6, '#2e2a4a');
  ellipse(ctx, 522, 490, 8, 4.6, '#2e2a4a');
}

function paintMarketGoers(ctx, sceneIndex) {
  // A tall shopper with a pointed hat, front left of centre.
  ctx.fillStyle = '#1d1a38';
  ctx.beginPath();
  ctx.moveTo(118, 500); ctx.quadraticCurveTo(120, 462, 138, 458);
  ctx.quadraticCurveTo(156, 462, 158, 500); ctx.closePath(); ctx.fill();
  circle(ctx, 138, 446, 13, '#241f45');
  ctx.beginPath(); ctx.moveTo(120, 440); ctx.lineTo(138, 412); ctx.lineTo(156, 440);
  ctx.closePath(); ctx.fillStyle = '#2c2752'; ctx.fill();
  ellipse(ctx, 138, 441, 21, 4.6, '#2c2752');
  starGlyph(ctx, 138, 428, 4.6, '#ffd166');
  ctx.strokeStyle = 'rgba(255,200,130,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(156, 466); ctx.quadraticCurveTo(158, 484, 157, 498); ctx.stroke();
  // Shopping basket on the arm.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.moveTo(152, 472); ctx.lineTo(176, 472); ctx.lineTo(171, 490); ctx.lineTo(157, 490);
  ctx.closePath(); ctx.fill();
  circle(ctx, 160, 470, 5.4, '#e4572e'); circle(ctx, 169, 469, 5, '#80ed99');

  // A child with a small lantern, right of the rug.
  ctx.fillStyle = '#1d1a38';
  ctx.beginPath();
  ctx.moveTo(384, 500); ctx.quadraticCurveTo(386, 472, 398, 469);
  ctx.quadraticCurveTo(410, 472, 412, 500); ctx.closePath(); ctx.fill();
  circle(ctx, 398, 460, 10.5, '#241f45');
  ctx.beginPath(); ctx.arc(398, 456, 11, Math.PI, Math.PI * 2); ctx.fillStyle = '#37325c'; ctx.fill();
  ctx.strokeStyle = '#1d1a38'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(408, 478); ctx.lineTo(420, 486); ctx.stroke();
  glow(ctx, 424, 494, 20, 'rgba(255,200,110,0.55)');
  ellipse(ctx, 424, 494, 6.4, 7.6, '#ffd166');
}

function paintParasol(ctx, sceneIndex, look, active) {
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(46, 330); ctx.lineTo(52, 452); ctx.stroke();
  // Segmented canopy; its polka dots may quietly disappear.
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i * Math.PI) / 6, a1 = Math.PI + ((i + 1) * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(46, 332);
    ctx.ellipse(46, 332, 56, 34, 0, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? look.awning[0] : look.awning[1];
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(60,30,50,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(46, 332, 56, 34, 0, Math.PI, Math.PI * 2); ctx.stroke();
  if (!active.has('parasolDots')) {
    for (const [x, y] of [[18, 318], [38, 308], [58, 310], [76, 320], [28, 328], [66, 328]]) {
      circle(ctx, x, y, 3.6, 'rgba(255,248,230,0.95)');
    }
  }
  circle(ctx, 46, 296, 4.4, '#ffd166');
}

function paintFireflies(ctx, sceneIndex, rand) {
  const count = sceneIndex === 6 ? 42 : 16;
  for (let i = 0; i < count; i++) {
    const x = rand() * PANEL_W, y = 150 + rand() * 320;
    glow(ctx, x, y, 9, 'rgba(200,255,160,0.35)');
    circle(ctx, x, y, 1.7, '#eaffb0');
  }
}

// Paint a full panel. `active` is the set of difference anchors to alter
// (empty for the left, truthful panel).
export function paintScenePanel(ctx, sceneIndex, active = new Set()) {
  const look = SCENE_LOOKS[sceneIndex];
  const rand = seededRandom(1234 + sceneIndex * 777);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  paintSkyAndMoons(ctx, sceneIndex, look, active, rand);
  paintRoofscape(ctx, sceneIndex, look, active, rand);
  paintLanternString(ctx, sceneIndex, look, active);
  paintGroundAndForeground(ctx, sceneIndex, look, active, rand);
  for (let s = 0; s < 3; s++) paintStall(ctx, sceneIndex, look, active, s);
  paintCounterWares(ctx, sceneIndex, look, active);
  paintFrontRow(ctx, sceneIndex, active);
  paintParasol(ctx, sceneIndex, look, active);
  paintFireflies(ctx, sceneIndex, rand);
  // Warm vignette so the panels feel like lamplit paintings.
  const v = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,6,26,0.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
}

// Note: foreground props are painted before the stalls on purpose in the
// ground pass only for rug/puddle; crates, cat and goers sit in front of the
// counter fronts because the ground pass runs after the sky but the stall
// pass would cover them — so repaint the front row over the stalls.
export function paintFrontRow(ctx, sceneIndex, active = new Set()) {
  const look = SCENE_LOOKS[sceneIndex];
  const rand = seededRandom(987 + sceneIndex * 31);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 398, PANEL_W, PANEL_H - 398); ctx.clip();
  paintGroundAndForeground(ctx, sceneIndex, look, active, rand);
  ctx.restore();
}
