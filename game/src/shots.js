// The screenshot scenes behind ?shot=battle|duel|heal|victory. Each one plays
// the real rules forward from a fresh campaign with the autopilot, then stops
// on a frame that shows what the bounty asks for: the grid, the fighters
// with their HP, the turn order, and the move / attack range of the unit
// whose turn it is. The same seed always gives the same frame.

import { EVENT_DEFEAT, EVENT_LEVEL_CLEAR, EVENT_VICTORY } from './world.js';
import { SCREEN_PLAY, SCREEN_VICTORY } from './render.js';

/**
 * Play forward until the current player unit has something to attack, then
 * select it (optionally only a unit of `kind`). Falls back to the current
 * unit with its move range showing when no attack lines up in time.
 */
function stageBattle(world, level, maxTurns, kind) {
  const s = world.state;
  world.startLevel(level);
  for (let turn = 0; turn < maxTurns; turn += 1) {
    const cur = world.currentUnit();
    if (cur === null || s.screen !== 'play') break;
    if (cur.side === 'enemy') {
      world.runEnemyPhase();
      continue;
    }
    const targets = world.attackableEnemies(cur);
    if (targets.length > 0 && (kind === undefined || cur.kind === kind)) {
      world.selectUnit(cur.id);
      const victim = targets[0];
      s.fx.push({ x: victim.x, y: victim.y, text: `-${cur.dmg}`, colour: '#ff8a7a', age: 0.25 });
      return { screen: SCREEN_PLAY, best: s.score };
    }
    world.autopilotUnit(cur);
    if (s.screen !== 'play') break;
    if (world.currentUnit() === cur) world.endTurn();
  }
  const cur = world.currentUnit();
  if (cur !== null && cur.side === 'player') world.selectUnit(cur.id);
  return { screen: SCREEN_PLAY, best: s.score };
}

/**
 * Play forward until a Dukun stands within healing reach of a wounded
 * friend, then select the Dukun so the green heal targets show.
 */
function stageHeal(world) {
  const s = world.state;
  world.startLevel(0);
  for (let turn = 0; turn < 300; turn += 1) {
    const cur = world.currentUnit();
    if (cur === null || s.screen !== 'play') break;
    if (cur.side === 'enemy') {
      world.runEnemyPhase();
      continue;
    }
    if (cur.kind === 'dukun') {
      const hurt = world.healableAllies(cur);
      if (hurt.length > 0) {
        world.selectUnit(cur.id);
        const friend = hurt[0];
        s.fx.push({ x: friend.x, y: friend.y, text: `+${cur.heal}`, colour: '#7ddc7a', age: 0.25 });
        return { screen: SCREEN_PLAY, best: s.score };
      }
    }
    world.autopilotUnit(cur);
    if (s.screen !== 'play') break;
    if (world.currentUnit() === cur) world.endTurn();
  }
  const cur = world.currentUnit();
  if (cur !== null && cur.side === 'player') world.selectUnit(cur.id);
  return { screen: SCREEN_PLAY, best: s.score };
}

/** Play the whole campaign with the autopilot until the victory screen. */
function stageVictory(world) {
  const s = world.state;
  world.startCampaign();
  let guard = 0;
  while (s.screen !== 'victory' && guard < 4000) {
    guard += 1;
    const before = s.screen;
    world.autopilot(1);
    if (s.screen === 'levelclear') {
      world.nextLevel();
    } else if (s.screen === 'defeat') {
      break;
    } else if (before === s.screen && world.currentUnit() === null) {
      break;
    }
  }
  return { screen: s.screen === 'victory' ? SCREEN_VICTORY : SCREEN_PLAY, best: s.score };
}

export function stageShot(name, world) {
  if (name === 'duel') return stageBattle(world, 1, 60, 'pemanah');
  if (name === 'heal') return stageHeal(world);
  if (name === 'victory') return stageVictory(world);
  return stageBattle(world, 0, 60);
}
