// EMBER CLASH — entry point: the loop, the screens, and the wiring between
// input, world, renderer and sound. Shot mode (?shot=<name>&seed=N) renders
// one staged frame and stops, so screenshots are real renders of this code.

import { VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { createMatch, stepMatch } from './world.js';
import { drawHelp, drawMatch, drawPaused, drawTitle } from './render.js';
import { driftEmbers, makeEmbers, stageShot } from './shots.js';
import { setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const input = createInput();
input.attach();

const SOUND = {
  punch: () => sfx.punch(),
  kick: () => sfx.kick(),
  block: () => sfx.block(),
  whiff: () => sfx.whiff(),
  jump: () => sfx.jump(),
  special: () => sfx.special(),
  ko: () => sfx.ko(),
  bell: () => sfx.bell(),
};

let screen = 'title'; // title | fight
let mode = 'versus';
let match = createMatch(mode);
let helpOpen = false;
let paused = false;
let muted = false;
let embers = makeEmbers(20261129);
let time = 0;
let last = performance.now();
const recentKeys = new Set();

window.addEventListener('keydown', (e) => {
  if (!e.repeat) {
    recentKeys.add(e.code);
    window.setTimeout(() => recentKeys.delete(e.code), 150);
  }
});

function startMatch(nextMode) {
  mode = nextMode;
  match = createMatch(mode);
  screen = 'fight';
  paused = false;
  helpOpen = false;
  sfx.select();
}

function rematch() {
  match = createMatch(mode);
  screen = 'fight';
  paused = false;
  sfx.select();
}

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  time += dt;
  const pad = input.poll();

  if (pad.mute) {
    muted = !muted;
    setMuted(muted);
  }
  if (pad.help) helpOpen = !helpOpen;

  if (screen === 'title') {
    if (recentKeys.has('Digit1')) startMatch('versus');
    else if (recentKeys.has('Digit2')) startMatch('cpu');
    driftEmbers(embers, time);
    drawTitle(ctx, mode, time, embers, helpOpen);
  } else if (pad.pause) {
    paused = !paused;
    drawMatch(ctx, match, { time, embers });
    if (paused) drawPaused(ctx);
  } else if (pad.rematch) {
    rematch();
    drawMatch(ctx, match, { time, embers });
  } else if (helpOpen) {
    drawMatch(ctx, match, { time, embers });
    drawHelp(ctx);
  } else if (paused) {
    drawMatch(ctx, match, { time, embers });
    drawPaused(ctx);
  } else {
    const events = stepMatch(match, pad.p1, pad.p2);
    for (const e of events) {
      const fn = SOUND[e];
      if (fn) fn();
    }
    driftEmbers(embers, time);
    drawMatch(ctx, match, { time, embers });
  }
  input.clearMenuFlags();
  requestAnimationFrame(frame);
}

canvas.addEventListener('click', (e) => {
  if (screen !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const y = ((e.clientY - rect.top) / rect.height) * VIEW_H;
  if (y >= 380 && y <= 444) startMatch('versus');
  else if (y >= 464 && y <= 528) startMatch('cpu');
});

// Shot mode: one deterministic frame, no loop, no sound, no drift — and no
// footer or scrollbars, so the frame is exactly the 1280x720 canvas.
if (shotName) {
  document.body.style.overflow = 'hidden';
  document.querySelector('p')?.remove();
  const staged = stageShot(shotName, seed);
  drawMatch(ctx, staged.match, { time: staged.time, embers: staged.embers });
  document.title = `EMBER CLASH — shot ${shotName}`;
} else {
  requestAnimationFrame(frame);
}
