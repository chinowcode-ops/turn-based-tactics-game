// Boot and the one loop: input is read every frame, enemy turns run on a
// visible delay, floaters age, and the renderer paints what is there. The
// game moves between five screens: title, play, level clear, victory and
// defeat, plus a pause overlay.
//
// ?seed=N fixes the tie-breaks. ?shot=battle|duel|heal|victory (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, ENEMY_DELAY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ATTACK, EVENT_DEFEAT, EVENT_HEAL, EVENT_KILL, EVENT_LEVEL_CLEAR, EVENT_MOVE, EVENT_VICTORY } from './world.js';
import {
  ACTION_CANCEL,
  ACTION_CONFIRM,
  ACTION_DOWN,
  ACTION_END_TURN,
  ACTION_LEFT,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  ACTION_RIGHT,
  ACTION_UP,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_DEFEAT, SCREEN_LEVELCLEAR, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Work out the range overlays for the selected unit, for the renderer. */
function prepareHighlights() {
  const s = world.state;
  s.__moves = [];
  s.__range = [];
  s.__attackTargets = [];
  s.__healTargets = [];
  if (s.screen !== 'play') return;
  const cur = world.currentUnit();
  if (cur === null || cur.side !== 'player') return;
  const selected = s.units.find((u) => u.id === s.selectedId && u.alive);
  if (selected === undefined || selected.id !== cur.id) return;
  if (!selected.moved) s.__moves = world.reachableTiles(selected);
  if (!selected.acted) {
    s.__range = world.attackRangeTiles(selected);
    s.__attackTargets = world.attackableEnemies(selected);
    s.__healTargets = world.healableAllies(selected);
  }
}

function playSound(events) {
  if (events & EVENT_MOVE) audio.move();
  if (events & EVENT_ATTACK) audio.slash();
  if (events & EVENT_HEAL) audio.heal();
  if (events & EVENT_KILL) audio.hit();
  if (events & EVENT_LEVEL_CLEAR) audio.fanfare();
  if (events & EVENT_VICTORY) audio.fanfare();
  if (events & EVENT_DEFEAT) audio.defeat();
}

function runShot(name) {
  const scene = stageShot(name, world);
  prepareHighlights();
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let enemyTimer = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function syncScreen() {
    screen = world.state.screen;
  }

  function startCampaign() {
    audio.unlock();
    world.startCampaign();
    enemyTimer = 0;
    syncScreen();
    announce(`Peta 1, Pasar Senja. Giliran ${world.currentUnit()?.name ?? 'pendekar'}.`);
  }

  function handleEvents(events) {
    if (events === 0) return;
    playSound(events);
    syncScreen();
    if (screen === SCREEN_VICTORY || screen === SCREEN_DEFEAT) {
      if (world.state.score > best) {
        best = world.state.score;
        saveBest(best);
      }
      announce(screen === SCREEN_VICTORY
        ? `Menang! Skor ${world.state.score}.`
        : `Kalah. Skor ${world.state.score}. Tekan R untuk mencoba lagi.`);
    } else if (screen === SCREEN_LEVELCLEAR) {
      announce(`${world.state.message} Tekan Spasi untuk peta berikutnya.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    const s = world.state;
    if (actions & ACTION_MUTE) {
      s.muted = audio.toggleMute();
      announce(s.muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_RESTART) {
      if (screen === SCREEN_VICTORY || screen === SCREEN_DEFEAT) startCampaign();
      else if (screen === SCREEN_PLAY || screen === SCREEN_LEVELCLEAR) {
        world.startLevel(s.level);
        enemyTimer = 0;
        syncScreen();
        announce('Peta diulang dari awal.');
      }
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        s.paused = !s.paused;
        announce(s.paused ? 'Jeda.' : 'Lanjut.');
      }
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startCampaign();
      return;
    }
    if (screen === SCREEN_LEVELCLEAR) {
      if (actions & ACTION_CONFIRM) {
        world.nextLevel();
        enemyTimer = 0;
        syncScreen();
        announce(`Peta ${s.level + 1}. Giliran ${world.currentUnit()?.name ?? 'pendekar'}.`);
      }
      return;
    }
    if (screen === SCREEN_VICTORY || screen === SCREEN_DEFEAT) {
      if (actions & ACTION_CONFIRM) startCampaign();
      return;
    }
    if (s.paused) return;
    // Play screen.
    if (actions & ACTION_CANCEL) {
      s.selectedId = null;
      return;
    }
    if (actions & (ACTION_UP | ACTION_DOWN | ACTION_LEFT | ACTION_RIGHT)) {
      if (actions & ACTION_UP) s.cursor.y = Math.max(0, s.cursor.y - 1);
      if (actions & ACTION_DOWN) s.cursor.y = Math.min(8, s.cursor.y + 1);
      if (actions & ACTION_LEFT) s.cursor.x = Math.max(0, s.cursor.x - 1);
      if (actions & ACTION_RIGHT) s.cursor.x = Math.min(11, s.cursor.x + 1);
    }
    if (actions & ACTION_CONFIRM && !(actions & ACTION_END_TURN)) {
      const events = world.clickTile(s.cursor.x, s.cursor.y);
      handleEvents(events);
      return;
    }
    if (click !== null) {
      const events = world.clickTile(click.x, click.y);
      if (events === 0) {
        const unit = world.unitAt(click.x, click.y);
        if (unit !== null && unit.side === 'player') audio.select();
      }
      handleEvents(events);
      return;
    }
    if (actions & ACTION_END_TURN) {
      const cur = world.currentUnit();
      if (cur !== null && cur.side === 'player') {
        handleEvents(world.endTurn());
        announce(`Giliran musuh.`);
      }
    }
  }

  function stepEnemy(dt) {
    const s = world.state;
    if (s.screen !== 'play' || s.paused) {
      enemyTimer = 0;
      return;
    }
    const cur = world.currentUnit();
    if (cur === null || cur.side !== 'enemy') {
      enemyTimer = 0;
      return;
    }
    enemyTimer += dt;
    if (enemyTimer < ENEMY_DELAY) return;
    enemyTimer = 0;
    let events = world.runEnemyTurn(cur);
    if (s.screen === 'play') events |= world.advanceTurn();
    handleEvents(events);
    const next = world.currentUnit();
    if (next !== null && next.side === 'player' && s.screen === 'play') {
      announce(`Giliran ${next.name} (${next.hp}/${next.maxHp} HP).`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      stepEnemy(dt);
      audio.ambient(now / 1000);
    }
    const s = world.state;
    for (let i = s.fx.length - 1; i >= 0; i -= 1) {
      s.fx[i].age += dt;
      if (s.fx[i].age > 1.1) s.fx.splice(i, 1);
    }
    prepareHighlights();
    renderer.draw(s, screen, best);
  }

  announce('Taktik Senja. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
