// EMBER CLASH — Twin Flame Duel: shared constants and fighter definitions.
// One canvas, two fire-spirits, best of three rounds. All numbers below are the
// tuning the rest of the game reads; nothing here touches the DOM or the canvas.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620; // the island platform's top edge, in canvas pixels
export const ARENA_LEFT = 90; // fighters may not walk past the island's edge
export const ARENA_RIGHT = VIEW_W - 90;
export const GRAVITY = 0.85;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;

// A fighter's attack: how long before it can connect, how long it stays live,
// how long the attacker is stuck afterwards, and what it does on a clean hit.
export const MOVES = {
  punch: { startup: 6, active: 4, recovery: 10, damage: 6, range: 78, knock: 3, shake: 0, chip: 1 },
  kick: { startup: 12, active: 5, recovery: 16, damage: 11, range: 112, knock: 7, shake: 4, chip: 1 },
  special: { startup: 18, active: 6, recovery: 26, damage: 18, range: 96, knock: 13, shake: 9, chip: 2 },
};

// Sira's jab is a double hit: the first tap lands, the second follows a beat later.
export const SIRA_DOUBLE_JAB = { extraDamage: 4, extraDelay: 9 };

// Per-fighter tuning. Koba hits like a falling rock and walks like one too;
// Sira is light on her feet and her strikes come out fast but sting less.
export const FIGHTERS = {
  koba: {
    id: 'koba',
    name: 'KOBA',
    title: 'the Ember Brawler',
    body: '#ff5a1f',
    bodyDark: '#c22e08',
    glow: '#ffb347',
    accent: '#ffd23f',
    walk: 2.6,
    jump: -13.5,
    width: 92,
    height: 190,
    punch: { ...MOVES.punch },
    kick: { ...MOVES.kick },
    special: { ...MOVES.special, name: 'Ember Slam' },
    specialCooldown: 360, // frames between slams
  },
  sira: {
    id: 'sira',
    name: 'SIRA',
    title: 'the Gale Dancer',
    body: '#19b8c9',
    bodyDark: '#0a6d84',
    glow: '#7fe7f2',
    accent: '#b8ffef',
    walk: 4.3,
    jump: -14.5,
    width: 72,
    height: 178,
    punch: { ...MOVES.punch, damage: 4, range: 66, startup: 4, active: 3, recovery: 7 },
    kick: { ...MOVES.kick, damage: 9, range: 122, startup: 10, active: 5, recovery: 13, knock: 6, shake: 3 },
    special: { ...MOVES.special, damage: 14, range: 150, startup: 14, active: 8, recovery: 20, knock: 11, shake: 7, name: 'Gale Dash' },
    specialCooldown: 300,
  },
};

// Screen-shake and hit-stop strengths, in frames.
export const HITSTOP = { light: 3, heavy: 6, ko: 14 };
export const BLOCK_CHIP_FRACTION = 0.1; // a blocked hit still chips a tenth through
export const HITSTUN = { punch: 10, kick: 14, special: 22 };
export const BLOCKSTUN = 8;
