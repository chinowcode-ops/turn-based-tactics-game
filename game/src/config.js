// Taktik Senja — Perang Kampung: every tuning number, colour and level in one
// place. The playfield is a fixed 1280x720 logical area; the renderer scales
// it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The tactics board: 12 columns by 9 rows of 62 px cells. */
export const BOARD = { x: 28, y: 84, cell: 62, cols: 12, rows: 9 };

/** The side panel: turn order, selected unit, battle log and buttons. */
export const PANEL = { x: 796, y: 84, w: 456, h: 548 };

/** The "Akhiri Giliran" button inside the panel. */
export const BUTTON_END = { x: 820, y: 584, w: 408, h: 42 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** Seconds an enemy unit waits before acting, so its move can be watched. */
export const ENEMY_DELAY = 0.55;

/** How many levels the campaign holds; clearing the last one wins the game. */
export const LEVEL_COUNT = 3;

/** Score values. */
export const SCORE = { kill: 50, damage: 1, levelClear: 200, survivor: 40 };

/** What each kind of fighter can do. move/attack range are in tiles. */
export const UNIT_DEFS = {
  pendekar: { name: 'Pendekar', hp: 28, move: 4, range: 1, dmg: 6, init: 5, side: 'player', colour: '#f2b544', blurb: 'Pedang dekat, pukulan berat.' },
  pemanah: { name: 'Pemanah', hp: 18, move: 3, range: 3, dmg: 5, init: 4, side: 'player', colour: '#4fc3f7', blurb: 'Panah jauh, tiga petak.' },
  dukun: { name: 'Dukun', hp: 20, move: 3, range: 2, dmg: 3, heal: 8, init: 4, side: 'player', colour: '#7ddc7a', blurb: 'Obat luka kawan, santet musuh.' },
  tikus: { name: 'Tikus Got', hp: 10, move: 3, range: 1, dmg: 3, init: 3, side: 'enemy', colour: '#9aa3ad', blurb: 'Kecil, cepat, menggigit.' },
  begundal: { name: 'Begundal Pasar', hp: 18, move: 3, range: 1, dmg: 5, init: 3, side: 'enemy', colour: '#e5534b', blurb: 'Preman pasar, tinju keras.' },
  siluman: { name: 'Siluman Bambu', hp: 22, move: 2, range: 2, dmg: 7, init: 4, side: 'enemy', colour: '#b678e8', blurb: 'Hantu bambu, santet jauh.' },
};

/** Obstacle kinds, by the letter a level layout uses. */
export const OBSTACLES = {
  bambu: { name: 'Rumpun Bambu', blocks: true },
  batu: { name: 'Batu Kali', blocks: true },
  rumah: { name: 'Rumah Kampung', blocks: true },
};

/**
 * The three maps of the campaign. Players always start on the west side,
 * the enemy force on the east side; obstacles never sit on a spawn tile.
 * Each level is a map that ends: clear every enemy and the next map opens.
 */
export const LEVELS = [
  {
    name: 'Pasar Senja',
    intro: 'Gerombolan siluman menyerbu pasar. Usir mereka sebelum lapak tutup!',
    obstacles: [
      { kind: 'bambu', x: 5, y: 1 }, { kind: 'bambu', x: 5, y: 2 },
      { kind: 'bambu', x: 5, y: 7 }, { kind: 'bambu', x: 6, y: 7 },
      { kind: 'batu', x: 6, y: 4 }, { kind: 'batu', x: 3, y: 6 },
      { kind: 'rumah', x: 8, y: 0 }, { kind: 'rumah', x: 9, y: 0 },
      { kind: 'bambu', x: 4, y: 8 }, { kind: 'bambu', x: 9, y: 8 },
    ],
    players: [
      { kind: 'pendekar', x: 1, y: 4 }, { kind: 'pendekar', x: 2, y: 6 },
      { kind: 'pemanah', x: 0, y: 2 }, { kind: 'pemanah', x: 1, y: 7 },
      { kind: 'dukun', x: 0, y: 5 }, { kind: 'dukun', x: 2, y: 3 },
    ],
    enemies: [
      { kind: 'tikus', x: 9, y: 2 }, { kind: 'tikus', x: 10, y: 5 }, { kind: 'tikus', x: 8, y: 7 },
      { kind: 'begundal', x: 10, y: 3 }, { kind: 'begundal', x: 9, y: 6 },
      { kind: 'siluman', x: 10, y: 4 },
    ],
  },
  {
    name: 'Tepi Sawah',
    intro: 'Sawah menguning, tikus got datang bergerombol. Jaga pematang!',
    obstacles: [
      { kind: 'bambu', x: 3, y: 1 }, { kind: 'bambu', x: 3, y: 2 }, { kind: 'bambu', x: 3, y: 3 },
      { kind: 'batu', x: 6, y: 5 }, { kind: 'batu', x: 6, y: 6 }, { kind: 'batu', x: 6, y: 7 },
      { kind: 'bambu', x: 9, y: 1 }, { kind: 'bambu', x: 9, y: 2 },
      { kind: 'rumah', x: 2, y: 7 }, { kind: 'batu', x: 10, y: 6 },
    ],
    players: [
      { kind: 'pendekar', x: 1, y: 4 }, { kind: 'pendekar', x: 2, y: 6 },
      { kind: 'pemanah', x: 0, y: 2 }, { kind: 'pemanah', x: 1, y: 7 },
      { kind: 'dukun', x: 0, y: 5 }, { kind: 'dukun', x: 2, y: 3 },
    ],
    enemies: [
      { kind: 'tikus', x: 8, y: 1 }, { kind: 'tikus', x: 10, y: 3 }, { kind: 'tikus', x: 9, y: 8 },
      { kind: 'begundal', x: 10, y: 5 }, { kind: 'begundal', x: 8, y: 6 },
      { kind: 'siluman', x: 9, y: 4 }, { kind: 'siluman', x: 11, y: 7 },
    ],
  },
  {
    name: 'Rumpun Bambu',
    intro: 'Sarang siluman di rumpun bambu. Habisi mereka, kampung pun tenang.',
    obstacles: [
      { kind: 'bambu', x: 4, y: 2 }, { kind: 'bambu', x: 4, y: 3 }, { kind: 'bambu', x: 4, y: 4 },
      { kind: 'bambu', x: 7, y: 4 }, { kind: 'bambu', x: 7, y: 5 }, { kind: 'bambu', x: 7, y: 6 },
      { kind: 'batu', x: 2, y: 5 }, { kind: 'batu', x: 10, y: 2 },
      { kind: 'bambu', x: 5, y: 0 }, { kind: 'bambu', x: 5, y: 8 },
    ],
    players: [
      { kind: 'pendekar', x: 1, y: 4 }, { kind: 'pendekar', x: 2, y: 6 },
      { kind: 'pemanah', x: 0, y: 2 }, { kind: 'pemanah', x: 1, y: 7 },
      { kind: 'dukun', x: 0, y: 5 }, { kind: 'dukun', x: 2, y: 3 },
    ],
    enemies: [
      { kind: 'tikus', x: 9, y: 3 }, { kind: 'tikus', x: 10, y: 7 },
      { kind: 'begundal', x: 9, y: 5 }, { kind: 'begundal', x: 10, y: 4 },
      { kind: 'siluman', x: 10, y: 6 }, { kind: 'siluman', x: 11, y: 3 },
    ],
  },
];

export const PALETTE = {
  skyTop: '#2b1e3a',
  skyMid: '#7a3b4d',
  skyLow: '#e07840',
  sun: '#ffd27a',
  boardA: '#8a6a44',
  boardB: '#7d5f3c',
  boardEdge: '#4a3520',
  gridLine: 'rgba(0,0,0,0.18)',
  moveTile: 'rgba(79,195,247,0.45)',
  moveEdge: '#4fc3f7',
  attackTile: 'rgba(229,83,75,0.5)',
  attackEdge: '#ff6b5e',
  healTile: 'rgba(125,220,122,0.5)',
  healEdge: '#7ddc7a',
  panel: '#241c2e',
  panelEdge: '#4a3a55',
  text: '#f4ead8',
  muted: '#b9a88f',
  playerRing: '#ffd27a',
  enemyRing: '#ff6b5e',
  logGood: '#7ddc7a',
  logBad: '#ff8a7a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'taktik-senja.best';
