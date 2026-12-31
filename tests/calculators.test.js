import assert from "node:assert/strict";
import test from "node:test";
import {
  barterLoot, comparatorRange, farmStorage, integer, isSlimeChunk, portalTarget, worldSeed,
} from "../src/lib/calculators.js";

test("integer fields reject missing, fractional, nondecimal and out-of-bounds inputs", () => {
  for (const text of ["", " ", "1.2", "0x10", "2e1", "-11", "11"]) {
    assert.equal(integer(text, -10, 10), null);
  }
  assert.equal(integer("-10", -10, 10), -10);
  assert.equal(integer("0", -10, 10), 0);
});

test("Java seeds retain all 64 bits and enforce the signed range", () => {
  for (const seed of [-9223372036854775808n, 0n, 9007199254740993n, 9223372036854775807n]) {
    assert.equal(worldSeed(String(seed)), seed);
  }
  for (const text of ["", "-", "stone", "1.0", "-9223372036854775809", "9223372036854775808"]) {
    assert.equal(worldSeed(text), null);
  }
});

test("slime chunks match java.util.Random with overflowing chunk products", () => {
  const expected = [
    [-1n, 123456, [-1567884, -1567873, -1567861, -1567851]],
    [9007199254740993n, -1874923, [-1567887, -1567866, -1567856, -1567846]],
    [9223372036854775807n, -22, [-1567888, -1567885, -1567847]],
  ];
  for (const [seed, x, chunks] of expected) {
    const matches = [];
    for (let z = -1567890; z < -1567840; z++) {
      if (isSlimeChunk(seed, x, z)) matches.push(z);
    }
    assert.deepEqual(matches, chunks);
  }
});

test("portal targets floor negative block and chunk coordinates in both directions", () => {
  assert.deepEqual(portalTarget(-1, 135, false), { blockX: -1, blockZ: 16, chunkX: -1, chunkZ: 1 });
  assert.deepEqual(portalTarget(4, -3, true), { blockX: 32, blockZ: -24, chunkX: 2, chunkZ: -2 });
});

test("storage rounds up each capacity and accounts for unstackable items", () => {
  assert.deepEqual(farmStorage(9000, 60, 64), { items: 9000, stacks: 141, hoppers: 1, shulkers: 6, chests: 3 });
  assert.equal(farmStorage(9001, 1, 16).hoppers, 2);
  assert.deepEqual(farmStorage(3241, 1, 1), { items: 55, stacks: 55, hoppers: 1, shulkers: 3, chests: 2 });
});

test("comparator ranges cover each possible inventory exactly once and skip unreachable levels", () => {
  assert.deepEqual(comparatorRange(5, 64, 3), { min: 46, max: 68 });
  assert.equal(comparatorRange(5, 1, 2), null);
  for (const slots of [5, 9, 27, 54]) {
    for (const stack of [1, 16, 64]) {
      let next = 0;
      for (let level = 0; level <= 15; level++) {
        const range = comparatorRange(slots, stack, level);
        if (!range) continue;
        assert.equal(range.min, next);
        for (; next <= range.max; next++) {
          assert.equal(next === 0 ? 0 : 1 + Math.floor(next * 14 / (slots * stack)), level);
        }
      }
      assert.equal(next, slots * stack + 1);
    }
  }
});

test("piglin trade chances sum to one and expected items include the stack size", () => {
  const rows = barterLoot(469);
  assert.equal(new Set(rows.map(row => row.item)).size, 19);
  assert.ok(Math.abs(rows.reduce((sum, row) => sum + row.chance, 0) - 1) < 1e-12);
  const counts = Object.fromEntries(rows.map(row => [row.item, row.expected]));
  assert.equal(counts.pearl, 30);
  assert.equal(counts.ghast, 10);
  assert.equal(counts.quartz, 170);
  assert.equal(counts.book, 5);
});
