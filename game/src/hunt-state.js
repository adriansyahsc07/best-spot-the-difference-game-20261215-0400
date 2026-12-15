// hunt-state.js — the rules of the hunt: timer, score, streaks, hints,
// medals and scene progression for the Twin Moons Night Market.

import { SCENES, differencesForScene, secondsForScene } from './difference-forge.js';

export const HINTS_PER_SCENE = 3;
export const WRONG_CLICK_PENALTY_SECONDS = 5;

export function createHunt() {
  return {
    screen: 'map', // map | play | clear | timeup | win
    sceneIndex: 0,
    differences: [],
    found: new Set(),
    score: 0,
    sceneScore: 0,
    streak: 0,
    bestStreak: 0,
    hintsLeft: HINTS_PER_SCENE,
    hintTargetId: null,
    hintUntil: 0,
    timeLeft: 0,
    totalTime: 0,
    paused: false,
    magnifierOn: false,
    crosshair: { x: 292, y: 250, visible: false },
    pointer: { x: 292, y: 250, panel: 0, inside: false },
    wrongMarks: [], // {x, y, panel, until}
    particles: [], // {x, y, vx, vy, born, life, color, panel}
    message: '',
    messageUntil: 0,
    shakeUntil: 0,
    medals: {}, // sceneIndex -> 'gold' | 'silver' | 'bronze'
    unlocked: 0, // highest scene index the player may enter
    lastClear: null, // {medal, timeBonus, sceneScore}
    totalFound: 0,
  };
}

export function startScene(hunt, sceneIndex) {
  hunt.sceneIndex = sceneIndex;
  hunt.differences = differencesForScene(sceneIndex);
  hunt.found = new Set();
  hunt.sceneScore = 0;
  hunt.streak = 0;
  hunt.hintsLeft = HINTS_PER_SCENE;
  hunt.hintTargetId = null;
  hunt.totalTime = secondsForScene(sceneIndex);
  hunt.timeLeft = hunt.totalTime;
  hunt.paused = false;
  hunt.wrongMarks = [];
  hunt.particles = [];
  hunt.message = `${SCENES[sceneIndex].name} — find ${hunt.differences.length} differences!`;
  hunt.messageUntil = performance.now() + 2600;
  hunt.screen = 'play';
}

export function differencesLeft(hunt) {
  return hunt.differences.length - hunt.found.size;
}

// Try to mark a spot (panel coordinates). Returns 'found', 'already',
// 'wrong', or 'complete' when that was the last difference.
export function attemptMark(hunt, x, y, panel, now) {
  if (hunt.screen !== 'play' || hunt.paused) return 'ignored';
  const hit = hunt.differences.find(
    (d) => Math.hypot(d.x - x, d.y - y) <= d.r + 7,
  );
  if (hit && hunt.found.has(hit.id)) return 'already';
  if (hit) {
    hunt.found.add(hit.id);
    hunt.totalFound += 1;
    hunt.streak += 1;
    hunt.bestStreak = Math.max(hunt.bestStreak, hunt.streak);
    const points = 100 + (hunt.streak - 1) * 25;
    hunt.score += points;
    hunt.sceneScore += points;
    if (hunt.hintTargetId === hit.id) hunt.hintTargetId = null;
    hunt.message = hunt.streak >= 3
      ? `Streak x${hunt.streak}! +${points} — ${hit.label}`
      : `Found! +${points} — ${hit.label}`;
    hunt.messageUntil = now + 2400;
    burstParticles(hunt, hit.x, hit.y, now);
    if (differencesLeft(hunt) === 0) {
      finishScene(hunt);
      return 'complete';
    }
    return 'found';
  }
  // A wrong tap costs lantern-clock time and breaks the streak.
  hunt.streak = 0;
  hunt.timeLeft = Math.max(0, hunt.timeLeft - WRONG_CLICK_PENALTY_SECONDS);
  hunt.wrongMarks.push({ x, y, panel, until: now + 900 });
  hunt.shakeUntil = now + 320;
  hunt.message = `Not there — the lantern clock loses ${WRONG_CLICK_PENALTY_SECONDS}s!`;
  hunt.messageUntil = now + 1800;
  if (hunt.timeLeft <= 0) hunt.screen = 'timeup';
  return 'wrong';
}

function burstParticles(hunt, x, y, now) {
  const colors = ['#ffd166', '#7ef0c9', '#ff8fa3', '#fff3cf'];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
    const speed = 40 + Math.random() * 90;
    hunt.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 34,
      born: now, life: 750 + Math.random() * 450,
      color: colors[i % colors.length],
    });
  }
}

// Spend a hint: ring one still-hidden difference for a few seconds.
export function useHint(hunt, now) {
  if (hunt.screen !== 'play' || hunt.paused || hunt.hintsLeft <= 0) return null;
  const hidden = hunt.differences.filter((d) => !hunt.found.has(d.id));
  if (hidden.length === 0) return null;
  const target = hidden[Math.floor(Math.random() * hidden.length)];
  hunt.hintsLeft -= 1;
  hunt.hintTargetId = target.id;
  hunt.hintUntil = now + 3200;
  hunt.message = 'The fireflies circle something sneaky…';
  hunt.messageUntil = now + 2000;
  return target;
}

export function medalFor(timeLeft, totalTime, hintsLeft) {
  const fraction = totalTime > 0 ? timeLeft / totalTime : 0;
  if (fraction >= 0.42 && hintsLeft >= 1) return 'gold';
  if (fraction >= 0.2) return 'silver';
  return 'bronze';
}

function finishScene(hunt) {
  const timeBonus = Math.round(hunt.timeLeft) * 5;
  hunt.score += timeBonus;
  hunt.sceneScore += timeBonus;
  const medal = medalFor(hunt.timeLeft, hunt.totalTime, hunt.hintsLeft);
  const previous = hunt.medals[hunt.sceneIndex];
  const rank = { bronze: 1, silver: 2, gold: 3 };
  if (!previous || rank[medal] > rank[previous]) hunt.medals[hunt.sceneIndex] = medal;
  hunt.unlocked = Math.max(hunt.unlocked, Math.min(SCENES.length - 1, hunt.sceneIndex + 1));
  hunt.lastClear = { medal, timeBonus, sceneScore: hunt.sceneScore };
  hunt.screen = hunt.sceneIndex === SCENES.length - 1 ? 'win' : 'clear';
  saveProgress(hunt);
}

// Advance the lantern clock; returns true when time runs out.
export function tickHunt(hunt, dtSeconds, now) {
  hunt.wrongMarks = hunt.wrongMarks.filter((m) => m.until > now);
  hunt.particles = hunt.particles.filter((p) => now - p.born < p.life);
  if (hunt.hintTargetId && now > hunt.hintUntil) hunt.hintTargetId = null;
  if (hunt.screen !== 'play' || hunt.paused) return false;
  hunt.timeLeft -= dtSeconds;
  if (hunt.timeLeft <= 0) {
    hunt.timeLeft = 0;
    hunt.screen = 'timeup';
    return true;
  }
  return false;
}

const SAVE_KEY = 'twin-moons-night-market-v1';

export function saveProgress(hunt) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      medals: hunt.medals, unlocked: hunt.unlocked, score: hunt.score,
    }));
  } catch { /* private mode: progress simply will not persist */ }
}

export function loadProgress(hunt) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.medals) hunt.medals = saved.medals;
    if (typeof saved.unlocked === 'number') hunt.unlocked = saved.unlocked;
    if (typeof saved.score === 'number') hunt.score = saved.score;
  } catch { /* corrupted save: start fresh */ }
}
