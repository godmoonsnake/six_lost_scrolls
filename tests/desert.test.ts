import { it, expect } from "vitest";
import { initial, restore } from "../src/rules";
import {
  waterways,
  channels,
  twist,
  supplied,
  switches,
  cols,
  flow,
  locks,
  solution,
  conflict,
  maps,
  starts,
  pickups,
  doors,
  pathToExit,
  limits,
  step,
} from "../src/desertRules";
it("accepts legacy Hampi saves and rejects invalid district numbers", () => {
  const { desert, rivers, ...legacy } = initial;
  for (const invalid of [undefined, -1, 2.3, 13, "4"])
    expect(
      restore(
        JSON.stringify({
          ...legacy,
          stage: "journal",
          version: 1,
          desert: invalid,
        }),
      ).desert,
    ).toBe(0);
});
it("all reservoirs start dry at the exit and can be solved by rotation", () => {
  waterways.forEach(({ width, route }, index) => {
    const cells = channels(index);
    expect(flow(cells, width).done).toBe(false);
    for (const i of route) {
      const cell = cells[i];
      for (let k = 0; k < 4 && cell.mask !== cell.goal; k++)
        twist(cells, index, i);
    }
    expect(supplied(cells, index)).toBe(true);
    expect(flow(cells, width)).toEqual({ wet: route, done: true });
  });
});
it("the four fixed seals admit just one solution", () => {
  const board = solution.map((n, i) => (locks.includes(i) ? n : 0)),
    results: number[][] = [];
  function fill() {
    const i = board.indexOf(0);
    if (i === -1) {
      results.push([...board]);
      return;
    }
    for (let n = 1; n <= 4; n++) {
      board[i] = n;
      if (!conflict(board, i)) fill();
    }
    board[i] = 0;
  }
  fill();
  expect(results).toEqual([solution]);
});
it("every district allows spare time and a hint path after detours", () => {
  maps.forEach((map, i) => {
    const path = pathToExit(i, starts[i], pickups[i]);
    expect(path.length * 0.24 + 5).toBeLessThan(limits[i]);
    for (const key of pickups[i]) expect(path).toContain(key);
    expect(path.at(-1)).toBe(doors[i]);
    expect(path).toContain(switches[i]);
    const visited = new Set([starts[i]]);
    for (const pos of visited) {
      for (const d of [1, -1, cols, -cols])
        visited.add(step(map, pos, d, true));
      if (pos % 16 === 0)
        expect(pathToExit(i, pos, pickups[i], true).at(-1)).toBe(doors[i]);
    }
  });
});
import { cracks, gears, turn } from "../src/desertRules";
it("every marked wall offers a shorter route with a key available first", () => {
  maps.forEach((m, i) => {
    const base = pathToExit(i, starts[i], pickups[i]);
    for (const cell of cracks[i]) {
      const grid = m.slice(),
        r = Math.floor(cell / cols),
        x = cell % cols;
      expect(grid[r][x]).toBe("#");
      grid[r] = grid[r].slice(0, x) + "." + grid[r].slice(x + 1);
      const path = pathToExit(i, starts[i], pickups[i], false, grid);
      expect(path.length).toBeLessThan(base.length);
      expect(
        path.slice(0, path.indexOf(cell)).some((k) => pickups[i].includes(k)),
      ).toBe(true);
    }
  });
});
it("the gate blocks early passage and the switch allows crossing", () => {
  maps.forEach((m) => {
    const gate = m.join("").indexOf("|");
    expect(step(m, gate - 1, 1)).toBe(gate - 1);
    expect(step(m, gate - 1, 1, true)).toBe(gate);
  });
});
it("turning either side of a gear pair reverses the other side", () => {
  gears.forEach((pairs, i) => {
    for (const [a, b] of pairs) {
      const board = channels(i),
        before = channels(i);
      twist(board, i, a);
      expect(board[a].mask).toBe(turn(before[a].mask));
      expect(turn(board[b].mask)).toBe(before[b].mask);
      twist(board, i, b);
      expect(board).toEqual(before);
    }
  });
});
