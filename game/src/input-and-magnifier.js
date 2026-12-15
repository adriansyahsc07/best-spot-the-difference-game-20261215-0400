// input-and-magnifier.js — mouse, touch and full keyboard play, plus the
// brass magnifier lens that zooms both panels at the same spot at once.

import { PANEL_W, PANEL_H } from './difference-forge.js';

// Layout of the two panels on the 1240x780 stage (shared with main.js).
export const STAGE_W = 1240;
export const STAGE_H = 780;
export const PANEL_ORIGINS = [
  { x: 24, y: 108 },
  { x: 632, y: 108 },
];

// Convert a pointer event to stage coordinates, honouring CSS scaling.
export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
    y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
  };
}

// Which panel (0 left, 1 right) and panel-space point a stage point hits.
export function panelPoint(stage) {
  for (let panel = 0; panel < 2; panel++) {
    const origin = PANEL_ORIGINS[panel];
    const x = stage.x - origin.x;
    const y = stage.y - origin.y;
    if (x >= 0 && x < PANEL_W && y >= 0 && y < PANEL_H) return { panel, x, y };
  }
  return null;
}

export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

// Wire pointer + keyboard events to the game's handler callbacks.
// handlers: onStageClick(stage), onPointerMove(stage), onKey(key)
export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    handlers.onStageClick(stagePoint(canvas, event));
  });
  canvas.addEventListener('pointermove', (event) => {
    handlers.onPointerMove(stagePoint(canvas, event));
  });
  canvas.addEventListener('pointerleave', () => handlers.onPointerLeave());
  window.addEventListener('keydown', (event) => {
    const handled = handlers.onKey(event.key);
    if (handled) event.preventDefault();
  });
}

// Move the keyboard crosshair, clamped inside the panel.
export function moveCrosshair(hunt, dx, dy) {
  hunt.crosshair.visible = true;
  hunt.crosshair.x = Math.max(8, Math.min(PANEL_W - 8, hunt.crosshair.x + dx));
  hunt.crosshair.y = Math.max(8, Math.min(PANEL_H - 8, hunt.crosshair.y + dy));
}

// Draw the magnifier lens on one panel: a brass-ringed circle showing the
// cached panel artwork zoomed around (x, y) in panel coordinates.
export function drawMagnifierLens(ctx, panelCanvas, origin, x, y, zoom = 2.1, radius = 86) {
  const cx = origin.x + x;
  const cy = origin.y + y;
  const srcR = radius / zoom;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#14102a';
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.drawImage(
    panelCanvas,
    x - srcR, y - srcR, srcR * 2, srcR * 2,
    cx - radius, cy - radius, radius * 2, radius * 2,
  );
  // Glass sheen.
  const sheen = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
  // Brass rim and handle nub.
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, radius + 5.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,230,0.85)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy); ctx.lineTo(cx + 9, cy);
  ctx.moveTo(cx, cy - 9); ctx.lineTo(cx, cy + 9);
  ctx.stroke();
}

// Keyboard crosshair, mirrored on both panels so either can be marked.
export function drawCrosshair(ctx, origin, x, y, now) {
  const cx = origin.x + x;
  const cy = origin.y + y;
  const pulse = 3 + Math.sin(now / 180) * 1.6;
  ctx.strokeStyle = '#7ef0c9'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(cx, cy, 15 + pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 24, cy); ctx.lineTo(cx - 9, cy);
  ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 24, cy);
  ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy - 9);
  ctx.moveTo(cx, cy + 9); ctx.lineTo(cx, cy + 24);
  ctx.stroke();
  ctx.fillStyle = '#7ef0c9';
  ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
}
