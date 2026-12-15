// hud-and-medals.js — everything drawn around the two market panels: the
// lantern-clock HUD, found markers, hint rings, the scene map, medals and
// the clear / time-up / victory screens.

import { SCENES, TOTAL_DIFFERENCES, secondsForScene } from './difference-forge.js';
import { differencesLeft } from './hunt-state.js';
import { paintScenePanel } from './scene-painter.js';
import { STAGE_W, STAGE_H, PANEL_ORIGINS } from './input-and-magnifier.js';

export const HUD_BUTTONS = [
  { id: 'hint', label: 'Hint (H)', x: 548, y: 676, w: 150, h: 52 },
  { id: 'magnifier', label: 'Magnifier (M)', x: 710, y: 676, w: 170, h: 52 },
  { id: 'pause', label: 'Pause (P)', x: 892, y: 676, w: 140, h: 52 },
  { id: 'map', label: 'Scene Map', x: 1044, y: 676, w: 150, h: 52 },
];

export function mapCardRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return { x: 40 + col * 298, y: 158 + row * 252, w: 282, h: 236 };
}

export function overlayButtons(screen) {
  if (screen === 'clear') {
    return [
      { id: 'next', label: 'Next Scene ▸', x: 470, y: 478, w: 300, h: 58 },
      { id: 'map', label: 'Scene Map', x: 520, y: 546, w: 200, h: 48 },
    ];
  }
  if (screen === 'timeup') {
    return [
      { id: 'retry', label: 'Retry Scene', x: 470, y: 452, w: 300, h: 58 },
      { id: 'map', label: 'Scene Map', x: 520, y: 524, w: 200, h: 48 },
    ];
  }
  if (screen === 'pause') {
    return [
      { id: 'resume', label: 'Resume', x: 470, y: 420, w: 300, h: 58 },
      { id: 'map', label: 'Scene Map', x: 520, y: 492, w: 200, h: 48 },
    ];
  }
  if (screen === 'win') {
    return [
      { id: 'map', label: 'Back to Scene Map', x: 420, y: 636, w: 400, h: 60 },
    ];
  }
  return [];
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function star(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
export function formatScore(n) {
  return n.toLocaleString('en-US');
}

export function paintBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, '#191233');
  grad.addColorStop(0.55, '#241743');
  grad.addColorStop(1, '#160f2c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  // Sparse stars in the frame around the panels.
  let seed = 4242;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 90; i++) {
    ctx.globalAlpha = 0.25 + rand() * 0.6;
    circle(ctx, rand() * STAGE_W, rand() * STAGE_H, 0.8 + rand() * 1.4, '#fff3cf');
  }
  ctx.globalAlpha = 1;
}

function paintButton(ctx, button, active = false) {
  const grad = ctx.createLinearGradient(0, button.y, 0, button.y + button.h);
  if (active) { grad.addColorStop(0, '#2a9d8f'); grad.addColorStop(1, '#1d7268'); }
  else { grad.addColorStop(0, '#4a3573'); grad.addColorStop(1, '#37275c'); }
  roundRect(ctx, button.x, button.y, button.w, button.h, 14, grad);
  ctx.strokeStyle = active ? '#7ef0c9' : '#c9a86a';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(button.x, button.y, button.w, button.h, 14); ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
}

// The always-visible play HUD: scene, counter, lantern clock, score, hints.
export function paintHud(ctx, hunt, now) {
  const scene = SCENES[hunt.sceneIndex];
  const left = differencesLeft(hunt);

  // Scene name and level, top left.
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(scene.name, 28, 46);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText(`Level ${hunt.sceneIndex + 1} of 8 · ${scene.tagline}`, 28, 74);

  // Big centre counter with progress dots.
  roundRect(ctx, 472, 12, 296, 84, 18, 'rgba(20,14,44,0.88)');
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(472, 12, 296, 84, 18); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText(String(left), 560, 62);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 24px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(left === 1 ? 'difference left' : 'differences left', 596, 60);
  const total = hunt.differences.length;
  const dotGap = 22;
  const dotsX = 620 - ((total - 1) * dotGap) / 2;
  for (let i = 0; i < total; i++) {
    const foundDot = i < hunt.found.size;
    circle(ctx, dotsX + i * dotGap, 82, 7, foundDot ? '#ffd166' : 'rgba(255,246,224,0.16)');
    ctx.strokeStyle = foundDot ? '#ffe9bd' : 'rgba(255,246,224,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(dotsX + i * dotGap, 82, 7, 0, Math.PI * 2); ctx.stroke();
  }

  // Lantern clock, top right: seconds plus a draining bar.
  const seconds = Math.ceil(hunt.timeLeft);
  const fraction = hunt.totalTime > 0 ? hunt.timeLeft / hunt.totalTime : 0;
  const urgent = hunt.timeLeft <= 30 && hunt.screen === 'play';
  const pulse = urgent ? 0.72 + Math.sin(now / 140) * 0.28 : 1;
  ctx.textAlign = 'right';
  ctx.fillStyle = urgent ? `rgba(255,107,107,${pulse})` : '#ffe9bd';
  ctx.font = '800 46px Georgia, serif';
  ctx.fillText(`${seconds}s`, 1212, 56);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('LANTERN CLOCK', 1212, 78);
  roundRect(ctx, 912, 86, 300, 12, 6, 'rgba(255,246,224,0.14)');
  const barColor = fraction > 0.45 ? '#51e07a' : fraction > 0.22 ? '#ffb84d' : '#ff6b6b';
  if (fraction > 0) roundRect(ctx, 912, 86, Math.max(12, 300 * fraction), 12, 6, barColor);
  // Little lantern icon beside the seconds.
  const lx = 1018, ly = 36;
  const glowGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, 30);
  glowGrad.addColorStop(0, 'rgba(255,190,90,0.5)'); glowGrad.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glowGrad; ctx.fillRect(lx - 30, ly - 30, 60, 60);
  ctx.beginPath(); ctx.ellipse(lx, ly, 11, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = urgent ? '#ff8f6b' : '#ffb84d'; ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,20,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();

  // Bottom strip: message, stats, buttons, controls help.
  if (hunt.message && now < hunt.messageUntil) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9bd';
    ctx.font = 'italic 700 22px Georgia, serif';
    ctx.fillText(hunt.message, STAGE_W / 2, 648);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '700 25px Georgia, serif';
  ctx.fillText(`Score ${formatScore(hunt.score)}`, 28, 710);
  ctx.font = '600 20px Georgia, serif';
  ctx.fillStyle = hunt.streak >= 2 ? '#7ef0c9' : '#cbb8e8';
  ctx.fillText(`Streak x${hunt.streak}`, 28, 740);
  // Hint lanterns: lit while hints remain.
  ctx.fillStyle = '#cbb8e8';
  ctx.fillText('Hints', 170, 740);
  for (let i = 0; i < 3; i++) {
    const hx = 240 + i * 30, hy = 732;
    const lit = i < hunt.hintsLeft;
    if (lit) {
      const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 17);
      g.addColorStop(0, 'rgba(255,205,110,0.55)'); g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g; ctx.fillRect(hx - 17, hy - 17, 34, 34);
    }
    ctx.beginPath(); ctx.ellipse(hx, hy, 8, 10.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffd166' : 'rgba(255,246,224,0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(160,110,50,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  for (const button of HUD_BUTTONS) {
    const active = button.id === 'magnifier' && hunt.magnifierOn;
    const dimmed = button.id === 'hint' && hunt.hintsLeft <= 0;
    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.45;
    paintButton(ctx, button, active);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(203,184,232,0.85)';
  ctx.font = '600 16px Georgia, serif';
  ctx.fillText('Click either panel to mark · Arrows/WASD + Enter for keyboard play · Wrong tap −5s',
    STAGE_W / 2, 762);
}

// Gold rings on found differences, mirrored on both panels.
export function paintFoundMarkers(ctx, hunt, now) {
  for (const diff of hunt.differences) {
    if (!hunt.found.has(diff.id)) continue;
    for (const origin of PANEL_ORIGINS) {
      const cx = origin.x + diff.x;
      const cy = origin.y + diff.y;
      const r = Math.min(diff.r + 7, 36);
      const glowGrad = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r + 12);
      glowGrad.addColorStop(0, 'rgba(255,209,102,0)');
      glowGrad.addColorStop(0.8, 'rgba(255,209,102,0.28)');
      glowGrad.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(cx - r - 12, cy - r - 12, (r + 12) * 2, (r + 12) * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,248,230,0.95)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, cy, r - 3.4, 0, Math.PI * 2); ctx.stroke();
      star(ctx, cx, cy - r, 8, '#ffd166');
    }
  }
  // Hint ring: expanding teal ripples with orbiting fireflies.
  if (hunt.hintTargetId) {
    const target = hunt.differences.find((d) => d.id === hunt.hintTargetId);
    if (target) {
      for (const origin of PANEL_ORIGINS) {
        const cx = origin.x + target.x;
        const cy = origin.y + target.y;
        for (let i = 0; i < 3; i++) {
          const phase = ((now / 620) + i / 3) % 1;
          ctx.strokeStyle = `rgba(126,240,201,${0.95 - phase * 0.75})`;
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.arc(cx, cy, target.r + 4 + phase * 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let i = 0; i < 6; i++) {
          const a = now / 420 + (i * Math.PI) / 3;
          const fx = cx + Math.cos(a) * (target.r + 16);
          const fy = cy + Math.sin(a) * (target.r + 16);
          circle(ctx, fx, fy, 3.2, '#b8ff9e');
        }
      }
    }
  }
  // Wrong-tap X marks, fading on the panel that was tapped.
  for (const mark of hunt.wrongMarks) {
    const origin = PANEL_ORIGINS[mark.panel];
    const cx = origin.x + mark.x;
    const cy = origin.y + mark.y;
    const alpha = Math.max(0, Math.min(1, (mark.until - now) / 500));
    ctx.strokeStyle = `rgba(255,90,90,${alpha})`;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 13); ctx.lineTo(cx + 13, cy + 13);
    ctx.moveTo(cx + 13, cy - 13); ctx.lineTo(cx - 13, cy + 13);
    ctx.stroke();
  }
  // Celebration particles, mirrored on both panels.
  for (const p of hunt.particles) {
    const age = (now - p.born) / 1000;
    const fade = 1 - (now - p.born) / p.life;
    if (fade <= 0) continue;
    for (const origin of PANEL_ORIGINS) {
      ctx.globalAlpha = fade;
      circle(ctx, origin.x + p.x + p.vx * age, origin.y + p.y + p.vy * age + 130 * age * age,
        3.4, p.color);
    }
  }
  ctx.globalAlpha = 1;
}

const MEDAL_COLORS = {
  gold: ['#ffe29a', '#d9a441', '#8a5a2b'],
  silver: ['#f2f4f8', '#b8c2d4', '#5e6a80'],
  bronze: ['#f0b98a', '#c97a4e', '#7a4525'],
};

export function paintMedal(ctx, x, y, r, medal) {
  const [light, mid, dark] = MEDAL_COLORS[medal] || MEDAL_COLORS.bronze;
  // Ribbon tails.
  ctx.fillStyle = '#c73e54';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y + r * 0.4); ctx.lineTo(x - r * 0.95, y + r * 1.75);
  ctx.lineTo(x - r * 0.3, y + r * 1.45); ctx.lineTo(x - r * 0.05, y + r * 1.8);
  ctx.lineTo(x + r * 0.1, y + r * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.55, y + r * 0.4); ctx.lineTo(x + r * 0.95, y + r * 1.75);
  ctx.lineTo(x + r * 0.3, y + r * 1.45); ctx.lineTo(x + r * 0.05, y + r * 1.8);
  ctx.lineTo(x - r * 0.1, y + r * 0.5); ctx.closePath(); ctx.fill();
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  grad.addColorStop(0, light); grad.addColorStop(0.65, mid); grad.addColorStop(1, dark);
  circle(ctx, x, y, r, grad);
  ctx.strokeStyle = dark; ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, Math.PI * 2); ctx.stroke();
  star(ctx, x, y, r * 0.52, 'rgba(255,252,240,0.92)');
}

function paintTitleMoons(ctx, cx, cy, scale = 1) {
  const glowGrad = ctx.createRadialGradient(cx + 52 * scale, cy, 0, cx + 52 * scale, cy, 70 * scale);
  glowGrad.addColorStop(0, 'rgba(255,230,170,0.4)'); glowGrad.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(cx - 20 * scale, cy - 72 * scale, 150 * scale, 144 * scale);
  circle(ctx, cx + 52 * scale, cy, 30 * scale, '#f7e7bd');
  circle(ctx, cx + 42 * scale, cy - 9 * scale, 5.6 * scale, '#e3cd9c');
  circle(ctx, cx - 34 * scale, cy + 6 * scale, 19 * scale, '#dfeef7');
  ctx.save(); ctx.translate(cx - 34 * scale, cy + 6 * scale); ctx.rotate(-0.32);
  ctx.strokeStyle = 'rgba(255,214,150,0.95)'; ctx.lineWidth = 3.4 * scale;
  ctx.beginPath(); ctx.ellipse(0, 0, 32 * scale, 9 * scale, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// The scene map: eight market corners, medals earned, locks on the rest.
export function paintSceneMap(ctx, hunt) {
  paintTitleMoons(ctx, STAGE_W / 2 - 392, 62, 0.92);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 54px Georgia, serif';
  ctx.fillText('Twin Moons Night Market', STAGE_W / 2 + 60, 72);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '600 21px Georgia, serif';
  ctx.fillText(`8 scenes · ${TOTAL_DIFFERENCES} sneaky differences · magnifier, medals & a ticking lantern clock`,
    STAGE_W / 2, 108);
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = '#ffd166';
  const medalCount = Object.keys(hunt.medals).length;
  ctx.fillText(`Score ${formatScore(hunt.score)} · Medals ${medalCount} of 8 — pick a corner of the market`,
    STAGE_W / 2, 140);

  SCENES.forEach((scene, index) => {
    const card = mapCardRect(index);
    const locked = index > hunt.unlocked;
    roundRect(ctx, card.x, card.y, card.w, card.h, 16, 'rgba(24,17,50,0.92)');
    ctx.strokeStyle = locked ? 'rgba(160,150,190,0.4)' : '#c9a86a';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(card.x, card.y, card.w, card.h, 16); ctx.stroke();
    // Miniature of the actual scene artwork.
    ctx.save();
    ctx.beginPath(); ctx.roundRect(card.x + 8, card.y + 8, card.w - 16, 138, 10); ctx.clip();
    ctx.translate(card.x + 8, card.y + 8);
    ctx.scale((card.w - 16) / 584, 138 / 500);
    paintScenePanel(ctx, index, new Set());
    ctx.restore();
    if (locked) {
      ctx.fillStyle = 'rgba(14,10,32,0.62)';
      ctx.beginPath(); ctx.roundRect(card.x + 8, card.y + 8, card.w - 16, 138, 10); ctx.fill();
      ctx.fillStyle = '#e8e2f5';
      ctx.font = '800 34px Georgia, serif';
      ctx.fillText('LOCKED', card.x + card.w / 2, card.y + 86);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe9bd';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(`${index + 1}. ${scene.name}`, card.x + 14, card.y + 176);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`${scene.anchors.length} differences · ${secondsForScene(index)}s clock`,
      card.x + 14, card.y + 202);
    const medal = hunt.medals[index];
    if (medal) paintMedal(ctx, card.x + card.w - 34, card.y + 182, 19, medal);
    else if (!locked) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7ef0c9';
      ctx.font = '700 17px Georgia, serif';
      ctx.fillText('PLAY ▸', card.x + card.w - 14, card.y + 202);
    }
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = 'rgba(203,184,232,0.9)';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Wrong taps cost 5 seconds · 3 firefly hints per scene · gold medals need speed and a spare hint',
    STAGE_W / 2, 756);
}

// Dimmed overlay card for clear / time-up / pause.
export function paintOverlay(ctx, hunt) {
  ctx.fillStyle = 'rgba(12,8,30,0.66)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  roundRect(ctx, 370, 176, 500, 436, 24, 'rgba(28,20,58,0.97)');
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(370, 176, 500, 436, 24); ctx.stroke();
  ctx.textAlign = 'center';
  const scene = SCENES[hunt.sceneIndex];

  if (hunt.screen === 'clear' && hunt.lastClear) {
    paintMedal(ctx, STAGE_W / 2, 292, 46, hunt.lastClear.medal);
    ctx.fillStyle = '#ffe9bd';
    ctx.font = '800 40px Georgia, serif';
    ctx.fillText(`${scene.name} Clear!`, STAGE_W / 2, 398);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '600 21px Georgia, serif';
    const medalName = hunt.lastClear.medal[0].toUpperCase() + hunt.lastClear.medal.slice(1);
    ctx.fillText(`${medalName} medal · time bonus +${formatScore(hunt.lastClear.timeBonus)}`,
      STAGE_W / 2, 428);
    ctx.fillText(`Scene score ${formatScore(hunt.lastClear.sceneScore)} · Total ${formatScore(hunt.score)}`,
      STAGE_W / 2, 458);
  } else if (hunt.screen === 'timeup') {
    ctx.fillStyle = '#ff9e8a';
    ctx.font = '800 40px Georgia, serif';
    ctx.fillText('The Lantern Clock Ran Out', STAGE_W / 2, 300);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText(`You found ${hunt.found.size} of ${hunt.differences.length} differences in ${scene.name}.`,
      STAGE_W / 2, 348);
    ctx.fillText('The market resets its tricks — try again!', STAGE_W / 2, 382);
  } else if (hunt.paused) {
    ctx.fillStyle = '#ffe9bd';
    ctx.font = '800 44px Georgia, serif';
    ctx.fillText('Paused', STAGE_W / 2, 320);
    ctx.fillStyle = '#cbb8e8';
    ctx.font = '600 21px Georgia, serif';
    ctx.fillText('The lanterns wait for you.', STAGE_W / 2, 362);
  }
  const screenKey = hunt.paused ? 'pause' : hunt.screen;
  for (const button of overlayButtons(screenKey)) paintButton(ctx, button);
}

// Victory: the whole fair conquered, every medal on display.
export function paintVictory(ctx, hunt) {
  paintTitleMoons(ctx, STAGE_W / 2, 96, 1.25);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 52px Georgia, serif';
  ctx.fillText('The Twin Moons Fair — Conquered!', STAGE_W / 2, 218);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '600 23px Georgia, serif';
  ctx.fillText(`All ${TOTAL_DIFFERENCES} differences across 8 scenes, spotted under the twin moons.`,
    STAGE_W / 2, 258);
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(`Final Score ${formatScore(hunt.score)}`, STAGE_W / 2, 318);
  ctx.fillStyle = '#cbb8e8';
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText(`Best streak x${hunt.bestStreak} · ${hunt.totalFound} differences found this run`,
    STAGE_W / 2, 352);

  // Medal shelf: one medal per scene with its name beneath.
  roundRect(ctx, 90, 392, STAGE_W - 180, 196, 20, 'rgba(24,17,50,0.92)');
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(90, 392, STAGE_W - 180, 196, 20); ctx.stroke();
  SCENES.forEach((scene, index) => {
    const x = 168 + index * 130;
    const medal = hunt.medals[index] || 'bronze';
    paintMedal(ctx, x, 468, 34, medal);
    ctx.fillStyle = '#ffe9bd';
    ctx.font = '700 15px Georgia, serif';
    const words = scene.name.replace('The ', '').split(' ');
    ctx.fillText(words.slice(0, 2).join(' '), x, 552);
    if (words.length > 2) ctx.fillText(words.slice(2).join(' '), x, 572);
  });
  for (const button of overlayButtons('win')) paintButton(ctx, button);
}
