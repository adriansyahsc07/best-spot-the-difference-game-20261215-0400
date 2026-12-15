// main.js — bootstrap and game loop for Twin Moons Night Market.
// Wires the hunt rules, scene painter, HUD, input and synth together, and
// offers ?demo= states (cover / magnifier / hard / win / map) that set up
// honest mid-game moments for screenshots and quick previews.

import { SCENES, PANEL_W, PANEL_H } from './difference-forge.js';
import { paintScenePanel } from './scene-painter.js';
import {
  createHunt, startScene, attemptMark, useHint, tickHunt,
  loadProgress, saveProgress, differencesLeft,
} from './hunt-state.js';
import {
  paintBackdrop, paintHud, paintFoundMarkers, paintSceneMap,
  paintOverlay, paintVictory, HUD_BUTTONS, mapCardRect, overlayButtons,
} from './hud-and-medals.js';
import {
  attachInput, panelPoint, pointInRect, moveCrosshair,
  drawMagnifierLens, drawCrosshair, PANEL_ORIGINS,
} from './input-and-magnifier.js';
import {
  playFoundChime, playWrongThud, playHintShimmer, playClearFanfare, playTimeUp,
} from './sound-synth.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const hunt = createHunt();
loadProgress(hunt);

// Cached panel artwork: repainted only when the scene changes, so the
// per-frame loop just blits two images and draws the lively bits on top.
const panelCanvases = [document.createElement('canvas'), document.createElement('canvas')];
for (const panelCanvas of panelCanvases) {
  panelCanvas.width = PANEL_W;
  panelCanvas.height = PANEL_H;
}
let paintedScene = -1;

function repaintPanels() {
  const active = new Set(hunt.differences.map((d) => d.id));
  paintScenePanel(panelCanvases[0].getContext('2d'), hunt.sceneIndex, new Set());
  paintScenePanel(panelCanvases[1].getContext('2d'), hunt.sceneIndex, active);
  paintedScene = hunt.sceneIndex;
}

function enterScene(sceneIndex) {
  startScene(hunt, sceneIndex);
  repaintPanels();
}

function goToMap() {
  hunt.screen = 'map';
  hunt.paused = false;
  saveProgress(hunt);
}

function handleMark(x, y, panel) {
  const result = attemptMark(hunt, x, y, panel, performance.now());
  if (result === 'found') playFoundChime(hunt.streak);
  else if (result === 'complete') { playFoundChime(hunt.streak); playClearFanfare(); }
  else if (result === 'wrong') {
    playWrongThud();
    if (hunt.screen === 'timeup') playTimeUp();
  }
  return result;
}

function handleButton(id) {
  const now = performance.now();
  if (id === 'hint') {
    if (useHint(hunt, now)) playHintShimmer();
  } else if (id === 'magnifier') {
    hunt.magnifierOn = !hunt.magnifierOn;
    hunt.message = hunt.magnifierOn
      ? 'Magnifier on — it zooms both panels at once'
      : 'Magnifier tucked away';
    hunt.messageUntil = now + 1800;
  } else if (id === 'pause') {
    if (hunt.screen === 'play') hunt.paused = true;
  } else if (id === 'resume') {
    hunt.paused = false;
  } else if (id === 'next') {
    enterScene(Math.min(SCENES.length - 1, hunt.sceneIndex + 1));
  } else if (id === 'retry') {
    enterScene(hunt.sceneIndex);
  } else if (id === 'map') {
    goToMap();
  }
}

function onStageClick(stage) {
  if (hunt.screen === 'map') {
    for (let i = 0; i < SCENES.length; i++) {
      if (pointInRect(stage, mapCardRect(i)) && i <= hunt.unlocked) {
        enterScene(i);
        return;
      }
    }
    return;
  }
  if (hunt.screen === 'win') {
    for (const button of overlayButtons('win')) {
      if (pointInRect(stage, button)) handleButton(button.id);
    }
    return;
  }
  if (hunt.paused || hunt.screen === 'clear' || hunt.screen === 'timeup') {
    const key = hunt.paused ? 'pause' : hunt.screen;
    for (const button of overlayButtons(key)) {
      if (pointInRect(stage, button)) { handleButton(button.id); return; }
    }
    return;
  }
  for (const button of HUD_BUTTONS) {
    if (pointInRect(stage, button)) { handleButton(button.id); return; }
  }
  const hit = panelPoint(stage);
  if (hit) {
    hunt.crosshair.x = hit.x;
    hunt.crosshair.y = hit.y;
    handleMark(hit.x, hit.y, hit.panel);
  }
}

function onPointerMove(stage) {
  const hit = panelPoint(stage);
  if (hit) {
    hunt.pointer = { x: hit.x, y: hit.y, panel: hit.panel, inside: true };
  } else {
    hunt.pointer.inside = false;
  }
}

function onKey(key) {
  const k = key.toLowerCase();
  if (hunt.screen === 'map') {
    const n = parseInt(k, 10);
    if (n >= 1 && n <= SCENES.length && n - 1 <= hunt.unlocked) {
      enterScene(n - 1);
      return true;
    }
    return false;
  }
  if (k === 'p' || k === 'escape') {
    if (hunt.screen === 'play') { hunt.paused = !hunt.paused; return true; }
    return false;
  }
  if (hunt.screen !== 'play' || hunt.paused) {
    if (k === 'enter' || k === ' ') {
      if (hunt.screen === 'clear') handleButton('next');
      else if (hunt.screen === 'timeup') handleButton('retry');
      else if (hunt.screen === 'win') handleButton('map');
      else return false;
      return true;
    }
    return false;
  }
  const step = 14;
  if (k === 'arrowleft' || k === 'a') { moveCrosshair(hunt, -step, 0); return true; }
  if (k === 'arrowright' || k === 'd') { moveCrosshair(hunt, step, 0); return true; }
  if (k === 'arrowup' || k === 'w') { moveCrosshair(hunt, 0, -step); return true; }
  if (k === 'arrowdown' || k === 's') { moveCrosshair(hunt, 0, step); return true; }
  if (k === 'enter' || k === ' ') {
    handleMark(hunt.crosshair.x, hunt.crosshair.y, 0);
    return true;
  }
  if (k === 'h') { handleButton('hint'); return true; }
  if (k === 'm') { handleButton('magnifier'); return true; }
  return false;
}

attachInput(canvas, {
  onStageClick,
  onPointerMove,
  onPointerLeave: () => { hunt.pointer.inside = false; },
  onKey,
});

// Honest mid-game setups for screenshots: markers only ever sit on real
// differences of the scene being shown.
function setupDemo(demo) {
  const now = performance.now();
  if (demo === 'cover') {
    enterScene(5); // Rooftop Gardens, 10 differences
    [0, 2, 4, 6, 8].forEach((i) => hunt.found.add(hunt.differences[i].id));
    hunt.score = 1240; hunt.streak = 3; hunt.hintsLeft = 2;
    hunt.timeLeft = 74;
    hunt.message = 'Found! +150 — the market cat loses its collar bell';
    hunt.messageUntil = now + 60000;
  } else if (demo === 'magnifier') {
    enterScene(6); // Firefly Docks, 11 differences
    [1, 3, 5, 7].forEach((i) => hunt.found.add(hunt.differences[i].id));
    hunt.score = 2180; hunt.streak = 2; hunt.hintsLeft = 1;
    hunt.timeLeft = 96;
    const sign = hunt.differences[2]; // the hanging sign glyph, under the lens
    const hinted = hunt.differences[8]; // a recoloured ware, ringed by fireflies
    hunt.hintTargetId = hinted.id;
    hunt.hintUntil = now + 60000;
    hunt.magnifierOn = true;
    hunt.pointer = { x: sign.x, y: sign.y - 6, panel: 0, inside: true };
    hunt.message = 'The fireflies circle something sneaky…';
    hunt.messageUntil = now + 60000;
  } else if (demo === 'hard') {
    enterScene(7); // The Twin Moons Fair, 12 differences
    [0, 1, 3, 4, 6, 7, 9, 10].forEach((i) => hunt.found.add(hunt.differences[i].id));
    hunt.score = 3420; hunt.streak = 5; hunt.hintsLeft = 0;
    hunt.timeLeft = 23;
    const near = hunt.differences[2];
    hunt.crosshair = { x: near.x + 26, y: near.y + 18, visible: true };
    hunt.message = 'Streak x5! +200 — four tricks still hide…';
    hunt.messageUntil = now + 60000;
  } else if (demo === 'win') {
    hunt.medals = { 0: 'gold', 1: 'gold', 2: 'silver', 3: 'gold', 4: 'silver', 5: 'gold', 6: 'silver', 7: 'gold' };
    hunt.unlocked = 7;
    hunt.score = 9860;
    hunt.bestStreak = 9;
    hunt.totalFound = 68;
    hunt.screen = 'win';
  } else if (demo === 'map') {
    hunt.medals = { 0: 'gold', 1: 'gold', 2: 'silver', 3: 'bronze' };
    hunt.unlocked = 4;
    hunt.score = 4210;
    hunt.screen = 'map';
  }
}

const demo = new URLSearchParams(location.search).get('demo');
if (demo) setupDemo(demo);

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (tickHunt(hunt, dt, now)) playTimeUp();

  paintBackdrop(ctx);
  if (hunt.screen === 'map') {
    paintSceneMap(ctx, hunt);
  } else if (hunt.screen === 'win') {
    paintVictory(ctx, hunt);
  } else {
    if (paintedScene !== hunt.sceneIndex) repaintPanels();
    // Panel frames, with a little shake after a wrong tap.
    const shaking = now < hunt.shakeUntil;
    const shakeX = shaking ? Math.sin(now / 18) * 5 : 0;
    PANEL_ORIGINS.forEach((origin, panel) => {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = '#0f0b26';
      ctx.beginPath();
      ctx.roundRect(origin.x - 5 + shakeX, origin.y - 5, PANEL_W + 10, PANEL_H + 10, 14);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(origin.x + shakeX, origin.y, PANEL_W, PANEL_H, 10);
      ctx.clip();
      ctx.drawImage(panelCanvases[panel], origin.x + shakeX, origin.y);
      ctx.restore();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(origin.x + shakeX, origin.y, PANEL_W, PANEL_H, 10);
      ctx.stroke();
    });
    paintFoundMarkers(ctx, hunt, now);
    if (hunt.magnifierOn && hunt.screen === 'play' && !hunt.paused) {
      const lens = hunt.pointer.inside ? hunt.pointer : hunt.crosshair;
      PANEL_ORIGINS.forEach((origin, panel) => {
        drawMagnifierLens(ctx, panelCanvases[panel], origin, lens.x, lens.y);
      });
    }
    if (hunt.crosshair.visible && hunt.screen === 'play' && !hunt.paused) {
      for (const origin of PANEL_ORIGINS) {
        drawCrosshair(ctx, origin, hunt.crosshair.x, hunt.crosshair.y, now);
      }
    }
    paintHud(ctx, hunt, now);
    if (hunt.paused || hunt.screen === 'clear' || hunt.screen === 'timeup') {
      paintOverlay(ctx, hunt);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for quick console tinkering; not used by the game itself.
window.twinMoons = { hunt, differencesLeft };
