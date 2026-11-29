// EMBER CLASH — the fight itself: fighters, rounds, hits, blocks and the CPU.
// Pure logic: no canvas, no DOM, no sound. The browser loop calls stepMatch
// once per frame with the two players' inputs and plays back the events it
// returns; Node can drive the same function headlessly for smoke tests.

import {
  ARENA_LEFT, ARENA_RIGHT, BLOCK_CHIP_FRACTION, BLOCKSTUN, FIGHTERS,
  GRAVITY, GROUND_Y, HITSTOP, HITSTUN, MAX_HP, ROUND_SECONDS,
  ROUNDS_TO_WIN, SIRA_DOUBLE_JAB,
} from './config.js';

const FPS = 60;
const INTRO_FRAMES = 100; // "ROUND N — FIGHT!" banner before the fighters may move
const ROUND_END_FRAMES = 150; // banner time before the next round or the verdict

function makeFighter(def, x, facing) {
  return {
    def,
    x, y: GROUND_Y, vx: 0, vy: 0,
    facing,
    hp: MAX_HP, ghostHp: MAX_HP,
    state: 'idle', // idle | walk | jump | crouch | block | attack | hit | ko | win
    stateT: 0,
    attack: null, // 'punch' | 'kick' | 'special'
    attackT: 0,
    hasHit: false,
    pendingJab: 0, // Sira's second jab, frames until it lands
    specialCd: 0,
    roundsWon: 0,
    onGround: true,
  };
}

export function createMatch(mode = 'versus') {
  return {
    mode,
    fighters: [
      makeFighter(FIGHTERS.koba, 420, 1),
      makeFighter(FIGHTERS.sira, 860, -1),
    ],
    round: 1,
    timer: ROUND_SECONDS * FPS,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    roundWinner: -1, // index of the round's winner, -1 for a draw
    matchWinner: -1,
    hitstop: 0,
    shake: 0,
    koSlow: 0,
    ai: { nextThink: 0, plan: 'approach', planT: 0, retreat: 0 },
    events: [],
  };
}

function resetPositions(match) {
  const [a, b] = match.fighters;
  Object.assign(a, makeFighter(a.def, 420, 1), { roundsWon: a.roundsWon });
  Object.assign(b, makeFighter(b.def, 860, -1), { roundsWon: b.roundsWon });
}

function startRound(match) {
  resetPositions(match);
  match.timer = ROUND_SECONDS * FPS;
  match.phase = 'intro';
  match.phaseT = 0;
  match.roundWinner = -1;
  match.hitstop = 0;
  match.shake = 0;
  match.events.push('bell');
}

function endRound(match, winner) {
  match.roundWinner = winner;
  match.phase = 'roundEnd';
  match.phaseT = 0;
  if (winner >= 0) {
    match.fighters[winner].roundsWon += 1;
    match.fighters[winner].state = 'win';
    match.fighters[winner].stateT = 0;
  }
  if (winner >= 0 && match.fighters[winner].roundsWon >= ROUNDS_TO_WIN) {
    match.matchWinner = winner; // the roundEnd banner still plays; matchEnd follows
  }
}

function inRange(att, def, range) {
  const dx = (def.x - att.x) * att.facing;
  if (dx <= 0) return false;
  if (dx > range + def.def.width / 2) return false;
  return Math.abs(def.y - att.y) < 120; // both roughly on the same height
}

function applyHit(match, att, def, move, damage, kind) {
  const blocked = def.state === 'block' && def.facing === -att.facing && def.onGround;
  if (blocked) {
    const chip = Math.max(1, Math.round(damage * BLOCK_CHIP_FRACTION));
    def.hp = Math.max(0, def.hp - chip);
    def.state = 'hit';
    def.stateT = 0;
    def.hitstun = BLOCKSTUN;
    def.x += att.facing * (move.knock + 4); // a blocked heavy hit shoves the blocker back
    match.events.push('block');
    if (def.hp <= 0) finishKo(match, att, def);
    return;
  }
  def.hp = Math.max(0, def.hp - damage);
  def.state = 'hit';
  def.stateT = 0;
  def.hitstun = HITSTUN[kind];
  def.vx = att.facing * move.knock;
  match.hitstop = kind === 'punch' ? HITSTOP.light : HITSTOP.heavy;
  match.shake = Math.max(match.shake, move.shake);
  match.events.push(kind);
  if (kind === 'special') match.events.push('special');
  if (def.hp <= 0) finishKo(match, att, def);
}

function finishKo(match, att, def) {
  def.state = 'ko';
  def.stateT = 0;
  def.vy = -6;
  def.onGround = false;
  match.hitstop = HITSTOP.ko;
  match.shake = 14;
  match.koSlow = 40;
  match.events.push('ko');
  const winner = match.fighters.indexOf(att);
  endRound(match, winner);
}

function tryAttack(match, f, foe, kind) {
  if (f.state === 'ko' || f.state === 'hit' || f.state === 'attack') return;
  if (!f.onGround) return; // no air attacks: keep the neutral game honest
  if (kind === 'special' && f.specialCd > 0) return;
  const move = f.def[kind];
  f.state = 'attack';
  f.attack = kind;
  f.attackT = 0;
  f.hasHit = false;
  f.vx = 0;
  if (kind === 'special') f.specialCd = f.def.specialCooldown;
  if (kind === 'special' && f.def.id === 'sira') f.vx = f.facing * 9; // Gale Dash lunges
  match.events.push('whiff');
}

function updateFighter(match, f, foe, pad) {
  const def = f.def;
  f.stateT += 1;
  if (f.specialCd > 0) f.specialCd -= 1;
  // The chip-damage ghost bar drains toward real health, a beat behind.
  if (f.ghostHp > f.hp) f.ghostHp = Math.max(f.hp, f.ghostHp - 0.25);

  if (f.state === 'ko') {
    f.vx *= 0.9;
    f.x += f.vx;
    if (!f.onGround) {
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; }
    }
    return;
  }
  if (f.state === 'hit') {
    f.x += f.vx;
    f.vx *= 0.82;
    if (!f.onGround) {
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y >= GROUND_Y) { f.y = GROUND_Y; f.vy = 0; f.onGround = true; }
    }
    if (f.stateT >= (f.hitstun ?? 10)) {
      f.state = 'idle';
      f.stateT = 0;
      f.vx = 0;
    }
    return;
  }
  if (f.state === 'attack') {
    const move = def[f.attack];
    f.attackT += 1;
    if (f.def.id === 'sira' && f.attack === 'special') f.x += f.vx; // dash carries her forward
    // The active window: the one frame the strike can connect.
    if (!f.hasHit && f.attackT >= move.startup && f.attackT < move.startup + move.active) {
      if (inRange(f, foe, move.range)) {
        f.hasHit = true;
        applyHit(match, f, foe, move, move.damage, f.attack);
        if (f.def.id === 'sira' && f.attack === 'punch') f.pendingJab = SIRA_DOUBLE_JAB.extraDelay;
      }
    }
    if (f.attackT >= move.startup + move.active + move.recovery) {
      f.state = 'idle';
      f.stateT = 0;
      f.attack = null;
    }
    return;
  }
  if (f.state === 'win') return;

  // Sira's second jab: a delayed tap if she is still in reach.
  if (f.pendingJab > 0) {
    f.pendingJab -= 1;
    if (f.pendingJab === 0 && foe.state !== 'ko' && inRange(f, foe, def.punch.range)) {
      applyHit(match, f, foe, def.punch, SIRA_DOUBLE_JAB.extraDamage, 'punch');
    }
  }

  // Face the opponent while free to act.
  f.facing = foe.x >= f.x ? 1 : -1;

  const wantLeft = pad.left && !pad.right;
  const wantRight = pad.right && !pad.left;
  if (pad.block && f.onGround) {
    f.state = 'block';
    f.vx = 0;
  } else if (pad.jump && f.onGround) {
    f.vy = def.jump;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
    match.events.push('jump');
  } else if (wantLeft || wantRight) {
    f.state = 'walk';
    const dir = wantLeft ? -1 : 1;
    f.x += dir * def.walk;
    f.facing = dir;
  } else {
    f.state = f.onGround ? 'idle' : 'jump';
  }

  if (pad.punch) tryAttack(match, f, foe, 'punch');
  else if (pad.kick) tryAttack(match, f, foe, 'kick');
  else if (pad.special) tryAttack(match, f, foe, 'special');

  // Gravity and the floor.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
}

function cpuPad(match, me, foe) {
  const ai = match.ai;
  const pad = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'attack') return pad;
  ai.planT -= 1;
  if (ai.retreat > 0) {
    ai.retreat -= 1;
    pad.left = me.x > foe.x;
    pad.right = me.x < foe.x;
    return pad;
  }
  if (ai.planT <= 0) {
    const dist = Math.abs(foe.x - me.x);
    const r = Math.random();
    if (foe.state === 'attack' && foe.attackT < 8 && r < 0.4) { ai.plan = 'block'; ai.planT = 26; }
    else if (dist > 130) { ai.plan = 'approach'; ai.planT = 30; }
    else if (r < 0.12) { ai.plan = 'jump'; ai.planT = 10; }
    else if (r < 0.3 && me.specialCd === 0) { ai.plan = 'special'; ai.planT = 8; }
    else if (r < 0.65) { ai.plan = 'kick'; ai.planT = 8; }
    else { ai.plan = 'punch'; ai.planT = 8; }
  }
  const toward = foe.x > me.x;
  if (ai.plan === 'approach') { pad.left = !toward; pad.right = toward; }
  else if (ai.plan === 'block') pad.block = true;
  else if (ai.plan === 'jump') pad.jump = true;
  else if (ai.plan === 'punch') pad.punch = true;
  else if (ai.plan === 'kick') pad.kick = true;
  else if (ai.plan === 'special') pad.special = true;
  // After eating a heavy hit, back off and breathe.
  if (foe.state === 'attack' && foe.attack === 'special' && Math.random() < 0.02) ai.retreat = 40;
  return pad;
}

export function stepMatch(match, p1, p2) {
  match.events.length = 0;
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return match.events;
  }
  if (match.shake > 0) match.shake *= 0.88;
  if (match.koSlow > 0) match.koSlow -= 1;

  if (match.phase === 'intro') {
    match.phaseT += 1;
    if (match.phaseT >= INTRO_FRAMES) { match.phase = 'fight'; match.phaseT = 0; }
    return match.events;
  }
  if (match.phase === 'roundEnd') {
    match.phaseT += 1;
    // Let the loser lie and the winner pose, then the next round begins.
    if (match.phaseT >= ROUND_END_FRAMES) {
      if (match.matchWinner >= 0) { match.phase = 'matchEnd'; }
      else { match.round += 1; startRound(match); }
    }
    return match.events;
  }
  if (match.phase === 'matchEnd') return match.events;

  // Fight phase.
  match.timer -= 1;
  const [a, b] = match.fighters;
  const pad2 = match.mode === 'cpu' ? cpuPad(match, b, a) : p2;
  updateFighter(match, a, b, p1);
  if (match.phase !== 'fight') return match.events; // a KO ended the round mid-frame
  updateFighter(match, b, a, pad2);
  if (match.phase !== 'fight') return match.events;

  if (match.timer <= 0) {
    match.timer = 0;
    if (a.hp === b.hp) {
      // A dead-even timer: replay the round rather than hand anyone the win.
      match.roundWinner = -1;
      match.phase = 'roundEnd';
      match.phaseT = 0;
      match.events.push('bell');
    } else {
      endRound(match, a.hp > b.hp ? 0 : 1);
    }
  }
  return match.events;
}
