// Scripted screenshot scenes: each shot stages one fixed frame of the game
// from its own code (the same world state and renderer the live game uses),
// with a seeded RNG so the frame is identical on every run.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';
import { mulberry32 } from './random.js';
import { createMatch } from './world.js';

export function makeEmbers(seed, count = 70) {
  const rng = mulberry32(seed);
  const colors = ['#ffb347', '#ff7a1a', '#ffd23f', '#ff5a1f'];
  const embers = [];
  for (let i = 0; i < count; i++) {
    embers.push({
      x: rng() * VIEW_W,
      y: rng() * VIEW_H,
      r: 1 + rng() * 2.6,
      alpha: 0.35 + rng() * 0.55,
      color: colors[Math.floor(rng() * colors.length)],
      vy: 0.2 + rng() * 0.6,
      sway: rng() * Math.PI * 2,
    });
  }
  return embers;
}

// Drift the embers one frame, wrapping at the edges, for live play only.
export function driftEmbers(embers, time) {
  for (const e of embers) {
    e.y -= e.vy;
    e.x += Math.sin(time * 0.001 + e.sway) * 0.3;
    if (e.y < -6) { e.y = VIEW_H + 6; e.x = Math.random() * VIEW_W; }
    if (e.x < -6) e.x = VIEW_W + 6;
    if (e.x > VIEW_W + 6) e.x = -6;
  }
}

function stageBase(seed) {
  const match = createMatch('versus');
  match.phase = 'fight';
  match.phaseT = 40;
  return { match, embers: makeEmbers(seed), time: 12000 + seed * 977 };
}

function poseAttack(f, kind, attackT) {
  f.state = 'attack';
  f.attack = kind;
  f.attackT = attackT;
  f.stateT = attackT;
}

function poseHit(f, stateT) {
  f.state = 'hit';
  f.stateT = stateT;
  f.hitstun = 14;
}

// The four staged frames, by name. Unknown names fall back to the cover.
export function stageShot(name, seed = 7) {
  const staged = stageBase(seed);
  const { match } = staged;
  const [koba, sira] = match.fighters;

  if (name === 'clash') {
    // Sira's roundhouse lands; Koba reels with the sparks still on him.
    koba.x = 640; sira.x = 760;
    koba.hp = 78; koba.ghostHp = 89;
    poseHit(koba, 3);
    poseAttack(sira, 'kick', 12);
    match.timer = 42 * 60;
    match.shake = 3;
  } else if (name === 'special') {
    // Koba's Ember Slam comes down; Sira is caught under it.
    koba.x = 600; sira.x = 700;
    koba.hp = 82; koba.ghostHp = 82;
    sira.hp = 55; sira.ghostHp = 73;
    poseAttack(koba, 'special', 20);
    poseHit(sira, 2);
    match.timer = 31 * 60;
    match.shake = 9;
    match.hitstop = 0;
  } else if (name === 'ko') {
    // The round is over: Koba stands victorious, Sira is down, pips 1–0.
    koba.x = 560; sira.x = 760;
    koba.state = 'win'; koba.stateT = 30;
    koba.roundsWon = 1;
    sira.hp = 0; sira.ghostHp = 0;
    sira.state = 'ko'; sira.stateT = 40;
    match.phase = 'roundEnd';
    match.phaseT = 60;
    match.roundWinner = 0;
    match.round = 2;
    match.timer = 18 * 60;
  } else {
    // Cover: both fighters mid-clash at centre stage, sparks flying, full bars.
    koba.x = 580; sira.x = 700;
    poseAttack(koba, 'punch', 7);
    poseHit(sira, 2);
    sira.ghostHp = 100;
    match.timer = 45 * 60;
    match.shake = 2;
  }
  return staged;
}
