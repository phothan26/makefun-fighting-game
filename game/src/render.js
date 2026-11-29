// EMBER CLASH — canvas drawing: the volcanic island, the two flame spirits,
// the HUD and every banner. Flat vector shapes only, no images, no network.
// A fighter is drawn feet-first at (f.x, f.y), facing f.facing; poses come
// from the fighter's state, so a screenshot staged in world state reads true.

import { GROUND_Y, MAX_HP, VIEW_H, VIEW_W } from './config.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b0f2e');
  sky.addColorStop(0.45, '#57204a');
  sky.addColorStop(0.75, '#a83c2a');
  sky.addColorStop(1, '#e8762a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun, half-sunk behind the volcano's smoke.
  const sun = ctx.createRadialGradient(960, 300, 10, 960, 300, 130);
  sun.addColorStop(0, 'rgba(255,214,120,0.95)');
  sun.addColorStop(0.5, 'rgba(255,140,60,0.55)');
  sun.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(800, 140, 320, 320);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(960, 300, 46, 0, Math.PI * 2);
  ctx.fill();
}

function drawVolcano(ctx, time) {
  ctx.fillStyle = '#2a1428';
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y);
  ctx.lineTo(300, 210);
  ctx.lineTo(430, 210);
  ctx.lineTo(660, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Lava glow inside the crater.
  const lava = ctx.createRadialGradient(365, 215, 4, 365, 215, 60);
  lava.addColorStop(0, 'rgba(255,120,20,0.9)');
  lava.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = lava;
  ctx.fillRect(300, 150, 130, 130);
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(315, 212);
  ctx.lineTo(415, 212);
  ctx.lineTo(395, 228);
  ctx.lineTo(335, 228);
  ctx.closePath();
  ctx.fill();
  // Smoke drifting off the crater, slow and lazy.
  ctx.fillStyle = 'rgba(90,60,80,0.2)';
  for (let i = 0; i < 4; i++) {
    const t = ((time * 0.00012 + i * 0.25) % 1);
    const sx = 365 + Math.sin(i * 2.1 + time * 0.0004) * 26 * t;
    const sy = 200 - t * 150;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + t * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far ridge, darker than the sky but lighter than the volcano.
  ctx.fillStyle = '#3a1c33';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(180, 480);
  ctx.lineTo(420, 540);
  ctx.lineTo(700, 470);
  ctx.lineTo(980, 545);
  ctx.lineTo(1280, 480);
  ctx.lineTo(1280, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawIsland(ctx, time) {
  // The floating platform: stone top, glowing lava cracks, dark underside.
  ctx.fillStyle = '#4a2c22';
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y);
  ctx.lineTo(1220, GROUND_Y);
  ctx.lineTo(1150, 700);
  ctx.lineTo(130, 700);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4636';
  ctx.fillRect(60, GROUND_Y, 1160, 14);
  ctx.fillStyle = '#8a6a52';
  ctx.fillRect(60, GROUND_Y, 1160, 4);
  // Lava cracks glowing on the stone, pulsing gently.
  const pulse = 0.55 + Math.sin(time * 0.003) * 0.2;
  ctx.strokeStyle = `rgba(255,110,20,${pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(240, GROUND_Y + 4);
  ctx.lineTo(300, GROUND_Y + 12);
  ctx.lineTo(360, GROUND_Y + 6);
  ctx.moveTo(900, GROUND_Y + 4);
  ctx.lineTo(960, GROUND_Y + 12);
  ctx.lineTo(1040, GROUND_Y + 5);
  ctx.stroke();
  // Lava light spilling under the island's edges.
  const edge = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  edge.addColorStop(0, 'rgba(255,100,20,0.35)');
  edge.addColorStop(1, 'rgba(255,100,20,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 90);
}

function drawEmbers(ctx, embers) {
  for (const e of embers) {
    ctx.globalAlpha = e.alpha;
    ctx.fillStyle = e.color;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighter(ctx, f, time) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(time * 0.004 + f.x) * 2 : 0;
  const crouch = f.state === 'block' ? 0.78 : f.state === 'crouch' ? 0.8 : 1;
  const h = d.height * crouch;
  const w = d.width;
  const flash = f.state === 'hit' && f.stateT < 5;
  // A hit flash tints the fighter toward white-hot, but keeps their own
  // colour so a still frame never mistakes them for the other fighter.

  ctx.save();
  ctx.translate(f.x, f.y - bob);
  if (f.state === 'ko') {
    // Laid out flat on the stone, flame guttering.
    ctx.rotate(f.facing * Math.PI * 0.48);
    ctx.translate(0, -h * 0.32);
  } else {
    ctx.scale(f.facing, 1);
  }
  if (f.state === 'hit') ctx.translate(-10, 0);
  if (f.state === 'walk') ctx.rotate(Math.sin(time * 0.02) * 0.03);
  if (f.state === 'attack' && f.attack === 'special' && d.id === 'sira') ctx.rotate(0.22);
  if (f.state === 'win') ctx.translate(0, -Math.abs(Math.sin(time * 0.006)) * 10);

  const main = flash ? (d.id === 'koba' ? '#ffb37a' : '#a5ecff') : d.body;
  const dark = flash ? '#ffe9c9' : d.bodyDark;
  const glow = d.glow;

  // Back leg, front leg.
  const legSwing = f.state === 'walk' ? Math.sin(time * 0.02) * 12 : 0;
  limb(ctx, -6, -h * 0.45, -14 - legSwing, 0, 13, dark);
  if (f.state === 'attack' && f.attack === 'kick') {
    const p = attackProgress(f);
    limb(ctx, 0, -h * 0.45, 26 + p * 62, -h * 0.28, 14, main); // roundhouse, extended
  } else {
    limb(ctx, 6, -h * 0.45, 16 + legSwing, 0, 13, main);
  }
  // Torso: a broad ember chest for Koba, a slim dancer's frame for Sira.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.68, w * 0.42, h * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-4, -h * 0.62, w * 0.3, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belt of glowing ember.
  ctx.fillStyle = glow;
  ctx.fillRect(-w * 0.36, -h * 0.48, w * 0.72, 5);
  // Head with a flame crest.
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.arc(6, -h * 0.98, w * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.moveTo(-6, -h * 1.08);
  ctx.quadraticCurveTo(2, -h * 1.42, 14, -h * 1.12);
  ctx.quadraticCurveTo(20, -h * 1.28, 26, -h * 1.05);
  ctx.quadraticCurveTo(14, -h * 1.02, 10, -h * 0.98);
  ctx.closePath();
  ctx.fill();
  // Eyes: two bright slits, narrowed when blocking or hurt.
  ctx.fillStyle = '#fff7d6';
  const eyeH = f.state === 'block' || f.state === 'hit' ? 2 : 4;
  ctx.fillRect(12, -h * 1.0, 7, eyeH);
  ctx.fillRect(23, -h * 1.0, 5, eyeH);
  // Arms.
  const armY = -h * 0.82;
  if (f.state === 'attack' && f.attack === 'punch') {
    const p = attackProgress(f);
    limb(ctx, 0, armY, 24 + p * 52, armY + 4, 12, main); // jab, extended
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(28 + p * 52, armY + 4, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -4, armY + 8, -18, armY + 20, 11, dark);
  } else if (f.state === 'attack' && f.attack === 'special' && d.id === 'koba') {
    const p = attackProgress(f);
    const raise = p < 0.5 ? -p * 2 * 26 : -(1 - p) * 26;
    limb(ctx, 0, armY, 26, armY - 34 + raise, 13, main); // overhead slam
    limb(ctx, -2, armY, -8, armY - 30 + raise, 12, dark);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(26, armY - 36 + raise, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'block') {
    limb(ctx, 0, armY, 26, armY - 6, 12, main); // guard up
    limb(ctx, -2, armY + 6, 20, armY + 2, 11, dark);
  } else if (f.state === 'win') {
    limb(ctx, 0, armY, 18, armY - 34, 12, main); // arms raised in victory
    limb(ctx, -2, armY, -16, armY - 30, 11, dark);
  } else {
    const swing = f.state === 'walk' ? Math.sin(time * 0.02) * 8 : Math.sin(time * 0.004) * 3;
    limb(ctx, 0, armY, 18 + swing, armY + 18, 11, main);
    limb(ctx, -4, armY + 4, -16 - swing, armY + 20, 10, dark);
  }
  // Sira's flowing scarf, always trailing behind her.
  if (d.id === 'sira') {
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -h * 0.86);
    const wave = Math.sin(time * 0.006) * 8;
    ctx.quadraticCurveTo(-34, -h * 0.82 + wave, -52 - Math.abs(wave), -h * 0.7 - wave);
    ctx.stroke();
  }
  // Koba's shoulder plates.
  if (d.id === 'koba') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(-6, -h * 0.86, 12, 0, Math.PI * 2);
    ctx.arc(10, -h * 0.88, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-6, -h * 0.86, 4, 0, Math.PI * 2);
    ctx.arc(10, -h * 0.88, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // The slam's impact: a shockwave ring on the stone while the blow lands.
  if (f.state === 'attack' && f.attack === 'special') {
    const move = f.def.special;
    if (f.attackT >= move.startup && f.attackT < move.startup + move.active) {
      const k = (f.attackT - move.startup) / move.active;
      ctx.save();
      ctx.globalAlpha = 0.85 - k * 0.6;
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(f.x + f.facing * 60, GROUND_Y + 4, 30 + k * 90, 8 + k * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Hit sparks at the chest of a fighter who just got caught.
  if (f.state === 'hit' && f.stateT < 7) {
    const a = 1 - f.stateT / 7;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    const cx = f.x + f.facing * -14;
    const cy = f.y - h * 0.7;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + f.stateT * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 8, cy + Math.sin(ang) * 8);
      ctx.lineTo(cx + Math.cos(ang) * (22 + f.stateT * 2), cy + Math.sin(ang) * (22 + f.stateT * 2));
      ctx.stroke();
    }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function attackProgress(f) {
  const move = f.def[f.attack];
  const total = move.startup + move.active + move.recovery;
  const t = Math.min(1, f.attackT / total);
  return t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6; // out fast, back slower
}

function drawHealthBar(ctx, x, y, w, f, alignRight, time) {
  const frac = f.hp / MAX_HP;
  const ghost = f.ghostHp / MAX_HP;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, 26);
  ctx.fillStyle = '#3a1220';
  ctx.fillRect(x, y, w, 20);
  // Ghost bar: pale damage that has not caught up yet.
  ctx.fillStyle = 'rgba(255,220,160,0.85)';
  const gx = alignRight ? x + w * (1 - ghost) : x;
  ctx.fillRect(gx, y, w * ghost, 20);
  // Live health, draining from the outer edge inward.
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (alignRight) {
    grad.addColorStop(0, '#19b8c9');
    grad.addColorStop(1, '#7fe7f2');
  } else {
    grad.addColorStop(0, '#ffb347');
    grad.addColorStop(1, '#ff5a1f');
  }
  ctx.fillStyle = grad;
  const hx = alignRight ? x + w * (1 - frac) : x;
  ctx.fillRect(hx, y, w * frac, 20);
  // Low-health pulse on the bar's frame.
  if (frac < 0.25 && Math.floor(time / 300) % 2 === 0) {
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 3, y - 3, w + 6, 26);
  }
  // Round pips under the bar.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc((alignRight ? x + w - 12 - i * 26 : x + 12 + i * 26), y + 36, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  // Special cooldown: a small ember that refills.
  const cdFrac = 1 - f.specialCd / f.def.specialCooldown;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(alignRight ? x + w - 110 : x, y + 48, 110, 8);
  ctx.fillStyle = cdFrac >= 1 ? '#ffd23f' : '#8a6a52';
  ctx.fillRect(alignRight ? x + w - 110 : x, y + 48, 110 * cdFrac, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(f.def.special.name.toUpperCase(), alignRight ? x + w : x, y + 68);
}

function banner(ctx, main, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText(main, VIEW_W / 2, 300);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 350);
  }
  ctx.restore();
}

export function drawMatch(ctx, match, ui) {
  const { time, embers } = ui;
  ctx.save();
  if (match.shake > 0.5) {
    // A deterministic wobble from the frame's own clock, so a staged shot
    // renders the same pixels on every run (Math.random would not).
    ctx.translate(Math.sin(time * 0.9) * match.shake * 0.5, Math.cos(time * 1.3) * match.shake * 0.5);
  }
  drawSky(ctx, time);
  drawVolcano(ctx, time);
  drawIsland(ctx, time);
  drawEmbers(ctx, embers);
  const [a, b] = match.fighters;
  // The fighter further back draws first so the front one overlaps.
  if (a.y < b.y) { drawFighter(ctx, a, time); drawFighter(ctx, b, time); }
  else { drawFighter(ctx, b, time); drawFighter(ctx, a, time); }
  // KO slow flash: a white bloom over the whole scene.
  if (match.koSlow > 0) {
    ctx.fillStyle = `rgba(255,240,200,${match.koSlow / 40 * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  ctx.restore();

  // HUD: names, health, pips, timer.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText('KOBA', 40, 46);
  ctx.textAlign = 'right';
  ctx.fillText('SIRA', VIEW_W - 40, 46);
  drawHealthBar(ctx, 40, 56, 460, a, false, time);
  drawHealthBar(ctx, VIEW_W - 500, 56, 460, b, true, time);
  // Round timer, centre top.
  const secs = Math.ceil(match.timer / 60);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 78, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = secs <= 10 && match.phase === 'fight' ? '#ff5a4a' : '#fff3d6';
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), VIEW_W / 2, 92);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.85)';
  ctx.fillText(`ROUND ${match.round}`, VIEW_W / 2, 132);
  // Controls hint, bottom of the screen.
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special', 40, VIEW_H - 18);
  ctx.textAlign = 'right';
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', VIEW_W - 40, VIEW_H - 18);
  ctx.restore();

  // Phase banners.
  if (match.phase === 'intro') {
    const showFight = match.phaseT > 55;
    banner(ctx, showFight ? 'FIGHT!' : `ROUND ${match.round}`, showFight ? '' : 'Koba vs Sira — best of three', showFight ? '#ffd23f' : '#fff3d6');
  } else if (match.phase === 'roundEnd') {
    if (match.roundWinner >= 0) {
      const w = match.fighters[match.roundWinner];
      banner(ctx, 'K.O.!', `${w.def.name} WINS THE ROUND`, '#ff5a1f');
    } else {
      banner(ctx, 'TIME UP', 'A draw — the round is fought again', '#fff3d6');
    }
  } else if (match.phase === 'matchEnd') {
    const w = match.fighters[match.matchWinner];
    banner(ctx, `${w.def.name} WINS!`, 'Press R to rematch · M to mute · H for help', '#ffd23f');
  }
}

export function drawTitle(ctx, mode, time, embers, helpOpen) {
  drawSky(ctx, time);
  drawVolcano(ctx, time);
  drawIsland(ctx, time);
  drawEmbers(ctx, embers);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 96px system-ui, sans-serif';
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 220);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText('— Twin Flame Duel —', VIEW_W / 2, 268);
  ctx.shadowBlur = 0;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.9)';
  ctx.fillText('Two fire-spirits. One island. Best of three rounds.', VIEW_W / 2, 312);
  // Mode buttons.
  const modes = [
    { key: 'versus', label: '2P VERSUS', sub: 'Koba vs Sira — one keyboard, two players' },
    { key: 'cpu', label: '1P vs CPU', sub: 'Take on Sira, driven by the island itself' },
  ];
  modes.forEach((m, i) => {
    const y = 380 + i * 84;
    const selected = mode === m.key;
    ctx.fillStyle = selected ? '#ff5a1f' : 'rgba(0,0,0,0.5)';
    ctx.fillRect(VIEW_W / 2 - 300, y, 600, 64);
    ctx.strokeStyle = selected ? '#ffd23f' : 'rgba(255,243,214,0.4)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.strokeRect(VIEW_W / 2 - 300, y, 600, 64);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillText(m.label, VIEW_W / 2, y + 28);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,243,214,0.8)';
    ctx.fillText(m.sub, VIEW_W / 2, y + 50);
  });
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,243,214,0.75)';
  ctx.fillText('Click a mode, or press 1 for versus / 2 for CPU · H help · M mute', VIEW_W / 2, 580);
  ctx.restore();
  if (helpOpen) drawHelp(ctx);
}

export function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.88)';
  ctx.fillRect(190, 130, 900, 460);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  ctx.strokeRect(190, 130, 900, 460);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 180);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    'KOBA (left, red) — slow, heavy. SIRA (right, teal) — fast, light.',
    '',
    'Player 1 — Koba:  A/D move · W jump · S block · F punch · G kick · H Ember Slam',
    'Player 2 — Sira:  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / Gale Dash',
    '',
    'Hold block to take chip damage instead of a full hit; a blocked heavy',
    'hit still shoves you back. Specials need a few seconds to recharge.',
    'First to win 2 rounds takes the match. Timer runs 60 seconds a round;',
    'if it runs out, the healthier fighter takes the round.',
    '',
    'R rematch · Esc pause · M mute · H close this panel',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 230, 220 + i * 30));
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,20,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW_W / 2, 360);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Esc to resume · R to rematch', VIEW_W / 2, 404);
  ctx.restore();
}
