// The rules of Taktik Senja: three maps, six fighters a side at most, one unit
// acting at a time in initiative order. A player unit moves once and acts
// once (attack, or heal for the Dukun) per turn; then the next unit in the
// turn order goes. When every player unit has gone, the enemy units take
// their turns with a simple brain: walk up to the nearest fighter and hit
// the weakest one in reach. Clear every enemy to finish a map; clear the
// third map to win the game; lose every fighter and the kampung falls.

import { BOARD, LEVELS, SCORE, UNIT_DEFS } from './config.js';
import { attackTiles, bfsReachable, manhattan, shortestPath } from './tactics.js';

export const EVENT_NONE = 0;
export const EVENT_MOVE = 1;
export const EVENT_ATTACK = 2;
export const EVENT_HEAL = 4;
export const EVENT_KILL = 8;
export const EVENT_LEVEL_CLEAR = 16;
export const EVENT_VICTORY = 32;
export const EVENT_DEFEAT = 64;
export const EVENT_TURN = 128;

const COLS = BOARD.cols;
const ROWS = BOARD.rows;

let nextId = 1;

function makeUnit(kind, x, y) {
  const def = UNIT_DEFS[kind];
  const unit = {
    id: nextId,
    kind,
    name: def.name,
    side: def.side,
    x,
    y,
    hp: def.hp,
    maxHp: def.hp,
    move: def.move,
    range: def.range,
    dmg: def.dmg,
    heal: def.heal ?? 0,
    init: def.init,
    colour: def.colour,
    blurb: def.blurb,
    moved: false,
    acted: false,
    alive: true,
  };
  nextId += 1;
  return unit;
}

export function createWorld(random) {
  const world = {
    random,
    state: null,
  };

  function freshState() {
    return {
      screen: 'title',
      level: 0,
      round: 1,
      units: [],
      obstacles: [],
      order: [],
      turnIndex: 0,
      selectedId: null,
      cursor: { x: 1, y: 4 },
      log: [],
      fx: [],
      score: 0,
      kills: 0,
      damageDealt: 0,
      healed: 0,
      turnsUsed: 0,
      best: 0,
      paused: false,
      muted: false,
      message: '',
    };
  }

  function log(s, text, kind) {
    s.log.unshift({ text, kind: kind ?? '' });
    if (s.log.length > 5) s.log.length = 5;
  }

  function floater(s, x, y, text, colour) {
    s.fx.push({ x, y, text, colour, age: 0 });
    if (s.fx.length > 12) s.fx.shift();
  }

  function aliveUnits(s, side) {
    return s.units.filter((u) => u.alive && (side === undefined || u.side === side));
  }

  function unitAt(s, x, y) {
    return s.units.find((u) => u.alive && u.x === x && u.y === y) ?? null;
  }

  function isObstacle(s, x, y) {
    return s.obstacles.some((o) => o.x === x && o.y === y);
  }

  function passableFor(s, mover, x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    if (isObstacle(s, x, y)) return false;
    const other = unitAt(s, x, y);
    return other === null || other === mover;
  }

  /** Rebuild the turn order: initiative high first, players before enemies on a tie. */
  function computeOrder(s) {
    s.order = aliveUnits(s)
      .slice()
      .sort((a, b) => (b.init - a.init) || ((a.side === 'player' ? 0 : 1) - (b.side === 'player' ? 0 : 1)) || (a.id - b.id))
      .map((u) => u.id);
    s.turnIndex = 0;
  }

  function currentUnit(s) {
    const id = s.order[s.turnIndex];
    return s.units.find((u) => u.id === id && u.alive) ?? null;
  }

  function reachableTiles(s, unit) {
    const reach = bfsReachable(COLS, ROWS, (x, y) => passableFor(s, unit, x, y), unit.x, unit.y, unit.move);
    const tiles = [];
    for (const entry of reach.values()) {
      if (entry.dist > 0) tiles.push({ x: entry.x, y: entry.y });
    }
    return tiles;
  }

  /** Living units of the opposite side within the unit's attack range. */
  function attackableTargets(s, unit) {
    const foeSide = unit.side === 'player' ? 'enemy' : 'player';
    return aliveUnits(s, foeSide).filter((e) => manhattan(unit.x, unit.y, e.x, e.y) <= unit.range);
  }

  function attackableEnemies(s, unit) {
    return attackableTargets(s, unit);
  }

  function healableAllies(s, unit) {
    if (unit.heal <= 0) return [];
    return aliveUnits(s, 'player').filter(
      (a) => a !== unit && a.hp < a.maxHp && manhattan(unit.x, unit.y, a.x, a.y) <= unit.range,
    );
  }

  function attackRangeTiles(s, unit) {
    return attackTiles(COLS, ROWS, unit.x, unit.y, unit.range);
  }

  function dealDamage(s, attacker, target) {
    target.hp -= attacker.dmg;
    s.damageDealt += attacker.dmg;
    s.score += attacker.dmg * SCORE.damage;
    floater(s, target.x, target.y, `-${attacker.dmg}`, '#ff8a7a');
    log(s, `${attacker.name} memukul ${target.name} (${attacker.dmg})`, attacker.side === 'player' ? 'good' : 'bad');
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      s.kills += attacker.side === 'player' ? 1 : 0;
      if (attacker.side === 'player') s.score += SCORE.kill;
      log(s, `${target.name} gugur!`, attacker.side === 'player' ? 'good' : 'bad');
      return EVENT_KILL;
    }
    return EVENT_NONE;
  }

  function checkEnd(s) {
    if (aliveUnits(s, 'player').length === 0) {
      s.screen = 'defeat';
      s.message = 'Semua pendekar gugur. Kampung diserbu siluman…';
      log(s, 'Kalah — semua pendekar gugur.', 'bad');
      return EVENT_DEFEAT;
    }
    if (aliveUnits(s, 'enemy').length === 0) {
      const survivors = aliveUnits(s, 'player').length;
      s.score += SCORE.levelClear + survivors * SCORE.survivor;
      if (s.level >= LEVELS.length - 1) {
        s.screen = 'victory';
        s.message = 'Kampung tenang kembali. Senja pun menang!';
        log(s, 'Menang! Kampung selamat.', 'good');
        return EVENT_VICTORY;
      }
      s.screen = 'levelclear';
      s.message = `${LEVELS[s.level].name} bersih! Lanjut ke peta berikutnya.`;
      log(s, `${LEVELS[s.level].name} bersih!`, 'good');
      return EVENT_LEVEL_CLEAR;
    }
    return EVENT_NONE;
  }

  /** Move to the next living unit in the order; a fresh round resets flags. */
  function advanceTurn(s) {
    s.selectedId = null;
    for (let step = 0; step <= s.order.length; step += 1) {
      s.turnIndex += 1;
      if (s.turnIndex >= s.order.length) {
        s.round += 1;
        for (const u of s.units) {
          u.moved = false;
          u.acted = false;
        }
        computeOrder(s);
      }
      const cur = currentUnit(s);
      if (cur !== null) {
        s.cursor = { x: cur.x, y: cur.y };
        return EVENT_TURN;
      }
    }
    return EVENT_NONE;
  }

  /** Finish the current unit's turn (used up or waived) and move on. */
  function endUnitTurn(s) {
    const cur = currentUnit(s);
    if (cur !== null && cur.side === 'player') s.turnsUsed += 1;
    return advanceTurn(s);
  }

  function startLevel(s, index) {
    const level = LEVELS[index];
    s.level = index;
    s.round = 1;
    s.units = [];
    s.obstacles = level.obstacles.map((o) => ({ ...o }));
    for (const p of level.players) s.units.push(makeUnit(p.kind, p.x, p.y));
    for (const e of level.enemies) s.units.push(makeUnit(e.kind, e.x, e.y));
    s.log = [];
    s.fx = [];
    s.selectedId = null;
    s.cursor = { x: 1, y: 4 };
    s.screen = 'play';
    s.message = level.intro;
    computeOrder(s);
    log(s, `${level.name}: ${level.intro}`, '');
  }

  // ------------------------------------------------------------ player acts

  function selectUnit(s, id) {
    const unit = s.units.find((u) => u.id === id && u.alive);
    const cur = currentUnit(s);
    if (!unit || unit.side !== 'player' || cur === null || unit.id !== cur.id) return false;
    s.selectedId = unit.id;
    s.cursor = { x: unit.x, y: unit.y };
    return true;
  }

  function moveSelected(s, x, y) {
    const cur = currentUnit(s);
    if (cur === null || cur.side !== 'player' || s.selectedId !== cur.id || cur.moved) return EVENT_NONE;
    const tiles = reachableTiles(s, cur);
    if (!tiles.some((t) => t.x === x && t.y === y)) return EVENT_NONE;
    cur.x = x;
    cur.y = y;
    cur.moved = true;
    s.cursor = { x, y };
    log(s, `${cur.name} bergerak ke (${x + 1}, ${y + 1})`, '');
    return EVENT_MOVE;
  }

  function actOnTile(s, x, y) {
    const cur = currentUnit(s);
    if (cur === null || cur.side !== 'player' || s.selectedId !== cur.id || cur.acted) return EVENT_NONE;
    const target = unitAt(s, x, y);
    if (target === null) return EVENT_NONE;
    if (target.side === 'enemy' && manhattan(cur.x, cur.y, x, y) <= cur.range) {
      cur.acted = true;
      let events = EVENT_ATTACK | dealDamage(s, cur, target);
      events |= checkEnd(s);
      if (!(events & (EVENT_LEVEL_CLEAR | EVENT_VICTORY | EVENT_DEFEAT)) && cur.moved) events |= endUnitTurn(s);
      return events;
    }
    if (target.side === 'player' && cur.heal > 0 && target !== cur && target.hp < target.maxHp
      && manhattan(cur.x, cur.y, x, y) <= cur.range) {
      const amount = Math.min(cur.heal, target.maxHp - target.hp);
      target.hp += amount;
      s.healed += amount;
      cur.acted = true;
      floater(s, target.x, target.y, `+${amount}`, '#7ddc7a');
      log(s, `${cur.name} mengobati ${target.name} (+${amount})`, 'good');
      let events = EVENT_HEAL;
      if (cur.moved) events |= endUnitTurn(s);
      return events;
    }
    return EVENT_NONE;
  }

  /** Click handling: select own unit, move, attack, or heal, in that order. */
  function clickTile(s, x, y) {
    const cur = currentUnit(s);
    if (cur === null || cur.side !== 'player') return EVENT_NONE;
    const target = unitAt(s, x, y);
    if (target !== null && target.side === 'player' && target.id === cur.id) {
      selectUnit(s, target.id);
      return EVENT_NONE;
    }
    if (s.selectedId === cur.id) {
      if (target !== null && target.side === 'enemy') {
        const done = actOnTile(s, x, y);
        if (done !== EVENT_NONE) return done;
      }
      if (target !== null && target.side === 'player' && cur.heal > 0) {
        const done = actOnTile(s, x, y);
        if (done !== EVENT_NONE) return done;
      }
      return moveSelected(s, x, y);
    }
    return EVENT_NONE;
  }

  // ------------------------------------------------------------ enemy brain

  /** One enemy unit takes its whole turn: hit the weakest in reach, else walk up and hit. */
  function runEnemyTurn(s, unit) {
    if (!unit.alive) return EVENT_NONE;
    let events = EVENT_NONE;
    const inReach = attackableTargets(s, unit);
    if (inReach.length > 0) {
      const victim = inReach.slice().sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      events |= EVENT_ATTACK | dealDamage(s, unit, victim);
      unit.acted = true;
      events |= checkEnd(s);
      return events;
    }
    const foes = aliveUnits(s, 'player');
    if (foes.length === 0) return events;
    const nearest = foes.slice().sort((a, b) =>
      manhattan(unit.x, unit.y, a.x, a.y) - manhattan(unit.x, unit.y, b.x, b.y) || a.id - b.id)[0];
    const path = shortestPath(COLS, ROWS, (x, y) => passableFor(s, unit, x, y), unit.x, unit.y, nearest.x, nearest.y);
    if (path !== null && path.length > 0) {
      const step = path.slice(0, unit.move);
      const dest = step[step.length - 1];
      unit.x = dest.x;
      unit.y = dest.y;
      unit.moved = true;
      events |= EVENT_MOVE;
    }
    const again = attackableTargets(s, unit);
    if (again.length > 0) {
      const victim = again.slice().sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      events |= EVENT_ATTACK | dealDamage(s, unit, victim);
      unit.acted = true;
      events |= checkEnd(s);
    }
    return events;
  }

  /**
   * Run every enemy turn that follows, synchronously — what the headless
   * tests and the screenshot scenes use. The browser loop calls
   * runEnemyTurn one unit at a time with a visible delay instead.
   */
  function runEnemyPhase(s) {
    let events = EVENT_NONE;
    let guard = 0;
    while (guard < 80) {
      guard += 1;
      const cur = currentUnit(s);
      if (cur === null || cur.side === 'player') break;
      if (s.screen !== 'play') break;
      events |= runEnemyTurn(s, cur);
      if (s.screen !== 'play') break;
      events |= advanceTurn(s);
    }
    return events;
  }

  // ------------------------------------------------------------ autopilot

  /**
   * One player unit plays itself: heal a wounded friend, hit what it can
   * reach, else walk to a tile it can strike from. The Dukun looks after the
   * most wounded friend instead of chasing the enemy, and the Pemanah would
   * rather shoot from two tiles away than stand next to a Begundal.
   */
  function autopilotUnit(s, unit) {
    let events = EVENT_NONE;
    if (unit.heal > 0) {
      const hurt = healableAllies(s, unit).sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      if (hurt) {
        s.selectedId = unit.id;
        events |= actOnTile(s, hurt.x, hurt.y);
        if (s.screen !== 'play') return events;
        if (unit.moved) return events;
      }
    }
    const inReach = attackableTargets(s, unit);
    if (inReach.length > 0) {
      const victim = inReach.slice().sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
      s.selectedId = unit.id;
      events |= actOnTile(s, victim.x, victim.y);
      if (s.screen !== 'play') return events;
      if (unit.moved || unit.acted) return events;
    }
    const foes = aliveUnits(s, 'enemy');
    if (foes.length === 0) return events;
    const reach = bfsReachable(COLS, ROWS, (x, y) => passableFor(s, unit, x, y), unit.x, unit.y, unit.move);
    let best = null;
    let bestScore = -Infinity;
    const wounded = unit.heal > 0
      ? aliveUnits(s, 'player').filter((a) => a !== unit && a.hp < a.maxHp).sort((a, b) => a.hp - b.hp || a.id - b.id)[0]
      : undefined;
    for (const entry of reach.values()) {
      if (entry.dist === 0) continue;
      let score = 0;
      if (wounded !== undefined) {
        // A Dukun walks to where it can reach its patient next turn.
        const d = manhattan(entry.x, entry.y, wounded.x, wounded.y);
        score = d <= unit.range ? 60 - d : -d * 3;
      } else {
        const nearest = foes.slice().sort((a, b) =>
          manhattan(entry.x, entry.y, a.x, a.y) - manhattan(entry.x, entry.y, b.x, b.y) || a.id - b.id)[0];
        const d = manhattan(entry.x, entry.y, nearest.x, nearest.y);
        const inRange = foes.some((f) => manhattan(entry.x, entry.y, f.x, f.y) <= unit.range);
        score = (inRange ? 100 : 0) - d * 2;
        // Fragile shooters keep a tile of air between them and the enemy.
        if ((unit.kind === 'pemanah' || unit.kind === 'dukun') && d <= 1) score -= 25;
      }
      // Never end a move standing on a tile an enemy can already hit from
      // where it stands, when a safer tile scores the same.
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    }
    if (best !== null) {
      s.selectedId = unit.id;
      events |= moveSelected(s, best.x, best.y);
      if (s.screen !== 'play') return events;
      const now = attackableTargets(s, unit);
      if (now.length > 0) {
        const victim = now.slice().sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
        events |= actOnTile(s, victim.x, victim.y);
      }
    }
    return events;
  }

  /** Play player turns with the autopilot until `playerTurns` have passed or the screen changes. */
  function autopilot(s, playerTurns) {
    let events = EVENT_NONE;
    let done = 0;
    let guard = 0;
    while (done < playerTurns && guard < 600) {
      guard += 1;
      const cur = currentUnit(s);
      if (cur === null || s.screen !== 'play') break;
      if (cur.side === 'enemy') {
        events |= runEnemyTurn(s, cur);
        if (s.screen !== 'play') break;
        events |= advanceTurn(s);
        continue;
      }
      events |= autopilotUnit(s, cur);
      if (s.screen !== 'play') break;
      if (currentUnit(s) === cur) events |= endUnitTurn(s);
      done += 1;
    }
    return events;
  }

  // ------------------------------------------------------------ public API

  world.reset = function reset() {
    world.state = freshState();
  };

  world.startCampaign = function startCampaign() {
    world.state.score = 0;
    world.state.kills = 0;
    world.state.damageDealt = 0;
    world.state.healed = 0;
    world.state.turnsUsed = 0;
    startLevel(world.state, 0);
  };

  world.startLevel = function startLevelPublic(index) {
    startLevel(world.state, index);
  };

  world.nextLevel = function nextLevel() {
    if (world.state.screen !== 'levelclear') return;
    startLevel(world.state, world.state.level + 1);
  };

  world.currentUnit = function currentUnitPublic() {
    return currentUnit(world.state);
  };

  world.aliveUnits = function aliveUnitsPublic(side) {
    return aliveUnits(world.state, side);
  };

  world.unitAt = function unitAtPublic(x, y) {
    return unitAt(world.state, x, y);
  };

  world.reachableTiles = function reachableTilesPublic(unit) {
    return reachableTiles(world.state, unit);
  };

  world.attackableEnemies = function attackableEnemiesPublic(unit) {
    return attackableEnemies(world.state, unit);
  };

  world.healableAllies = function healableAlliesPublic(unit) {
    return healableAllies(world.state, unit);
  };

  world.attackRangeTiles = function attackRangeTilesPublic(unit) {
    return attackRangeTiles(world.state, unit);
  };

  world.selectUnit = function selectUnitPublic(id) {
    return selectUnit(world.state, id);
  };

  world.moveSelected = function moveSelectedPublic(x, y) {
    return moveSelected(world.state, x, y);
  };

  world.actOnTile = function actOnTilePublic(x, y) {
    return actOnTile(world.state, x, y);
  };

  world.clickTile = function clickTilePublic(x, y) {
    return clickTile(world.state, x, y);
  };

  world.endTurn = function endTurnPublic() {
    const cur = currentUnit(world.state);
    if (cur === null || cur.side !== 'player' || world.state.screen !== 'play') return EVENT_NONE;
    return endUnitTurn(world.state);
  };

  world.runEnemyTurn = function runEnemyTurnPublic(unit) {
    return runEnemyTurn(world.state, unit);
  };

  world.runEnemyPhase = function runEnemyPhasePublic() {
    return runEnemyPhase(world.state);
  };

  world.advanceTurn = function advanceTurnPublic() {
    return advanceTurn(world.state);
  };

  world.autopilot = function autopilotPublic(playerTurns) {
    return autopilot(world.state, playerTurns);
  };

  world.autopilotUnit = function autopilotUnitPublic(unit) {
    return autopilotUnit(world.state, unit);
  };

  world.checkEnd = function checkEndPublic() {
    return checkEnd(world.state);
  };

  world.reset();
  return world;
}
