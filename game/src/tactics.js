// The grid maths of Taktik Senja: which tiles a unit can walk to, how far an
// attack reaches, and the shortest path between two tiles. Everything here is
// pure (no state of its own), so the headless tests can drive it directly.

/** Manhattan distance between two tiles. */
export function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

/** True when (x, y) lies inside a cols-by-rows board. */
export function inside(cols, rows, x, y) {
  return x >= 0 && y >= 0 && x < cols && y < rows;
}

/**
 * Breadth-first walk from (sx, sy) over tiles `passable(x, y)` answers true
 * for, up to `maxSteps` steps. Returns a Map keyed "x,y" of
 * { x, y, dist, prev } where prev is the key of the previous tile on the
 * shortest path back to the start (null at the start itself).
 */
export function bfsReachable(cols, rows, passable, sx, sy, maxSteps) {
  const found = new Map();
  const startKey = `${sx},${sy}`;
  found.set(startKey, { x: sx, y: sy, dist: 0, prev: null });
  const queue = [{ x: sx, y: sy }];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length > 0) {
    const cur = queue.shift();
    const curEntry = found.get(`${cur.x},${cur.y}`);
    if (curEntry.dist >= maxSteps) continue;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inside(cols, rows, nx, ny)) continue;
      const key = `${nx},${ny}`;
      if (found.has(key)) continue;
      if (!passable(nx, ny)) continue;
      found.set(key, { x: nx, y: ny, dist: curEntry.dist + 1, prev: `${cur.x},${cur.y}` });
      queue.push({ x: nx, y: ny });
    }
  }
  return found;
}

/**
 * The shortest path from (sx, sy) to (tx, ty) over `passable` tiles, as a
 * list of tiles from the first step to the target (empty when already there,
 * null when unreachable). The target tile itself may be impassable: the path
 * then stops on the closest reachable tile to it, which is what an enemy
 * uses to walk up to a fighter it wants to hit.
 */
export function shortestPath(cols, rows, passable, sx, sy, tx, ty) {
  const reach = bfsReachable(cols, rows, passable, sx, sy, cols * rows);
  if (sx === tx && sy === ty) return [];
  let goal = reach.get(`${tx},${ty}`);
  if (!goal) {
    // Walk to the reachable tile closest to the target instead.
    let best = null;
    let bestDist = Infinity;
    for (const entry of reach.values()) {
      const d = manhattan(entry.x, entry.y, tx, ty);
      if (d < bestDist) {
        bestDist = d;
        best = entry;
      }
    }
    goal = best;
  }
  if (!goal) return null;
  const path = [];
  let cur = goal;
  while (cur.prev !== null) {
    path.unshift({ x: cur.x, y: cur.y });
    cur = reach.get(cur.prev);
  }
  return path;
}

/**
 * The tiles a unit standing on (sx, sy) can reach to attack from: every
 * tile at Manhattan distance 1..range, inside the board. Attacks here ignore
 * obstacles (a panah flies over the bamboo); movement does not.
 */
export function attackTiles(cols, rows, sx, sy, range) {
  const tiles = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const d = manhattan(sx, sy, x, y);
      if (d >= 1 && d <= range) tiles.push({ x, y });
    }
  }
  return tiles;
}
