// Coordinates and counts are whole numbers. In particular, don't turn an empty field into zero.
export function integer(text, min, max) {
  if (!/^-?\d+$/.test(text)) return null;
  const n = Number(text);
  return Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
}

export function worldSeed(text) {
  if (!/^-?\d{1,19}$/.test(text)) return null;
  const value = BigInt(text);
  return BigInt.asIntN(64, value) === value ? value : null;
}

// Java Edition slime chunk test. Math.imul reproduces Java int overflow. Only the
// squared Z term is promoted to long *before* multiplying by its coefficient.
// https://minecraft.wiki/w/Slime#Slime_chunks
export function isSlimeChunk(seed, x, z) {
  const xTerm = Math.imul(Math.imul(x, x), 4987142) + Math.imul(x, 5947611);
  const zTerm = BigInt(Math.imul(z, z)) * 4392871n + BigInt(Math.imul(z, 389711));
  const mixed = seed + BigInt(xTerm) + zTerm;
  // java.util.Random.nextInt(10) rejects the last eight possible 31-bit samples.
  const multiplier = 0x5deece66dn;
  let state = mixed ^ 987234911n ^ multiplier;
  let sample;
  do {
    state = BigInt.asUintN(48, state * multiplier + 11n);
    sample = Number(state >> 17n);
  } while (sample >= 2147483640);
  return sample % 10 === 0;
}

export function portalTarget(x, z, fromNether) {
  const scale = fromNether ? 8 : 1 / 8;
  const blockX = Math.floor(x * scale);
  const blockZ = Math.floor(z * scale);
  return { blockX, blockZ, chunkX: Math.floor(blockX / 16), chunkZ: Math.floor(blockZ / 16) };
}

// One independent, continuously supplied hopper line transfers one item per 8 game ticks.
export function farmStorage(rate, minutes, stackSize) {
  const items = Math.ceil(rate * minutes / 60);
  const stacks = Math.ceil(items / stackSize);
  return {
    items, stacks, hoppers: Math.ceil(rate / 9000),
    shulkers: Math.ceil(stacks / 27), chests: Math.ceil(stacks / 54),
  };
}

export function comparatorRange(slots, stackSize, strength) {
  const capacity = slots * stackSize;
  const threshold = level => level === 0 ? 0 : Math.max(1, Math.ceil((level - 1) * capacity / 14));
  const min = threshold(strength);
  const max = strength === 15 ? capacity : threshold(strength + 1) - 1;
  // Small inventories of unstackable items skip some signal strengths entirely.
  return min <= max ? { min, max } : null;
}

// Java 1.21.11 gameplay/piglin_bartering. Each row gives the relative weight
// and the mean items per successful roll (uniformly distributed stack size).
// https://mcasset.cloud/1.21.11/data/minecraft/loot_table/gameplay/piglin_bartering.json
const barters = [
  ["gravel", 40, 12], ["blackstone", 40, 12], ["brick", 40, 5], ["soulSand", 40, 5],
  ["arrows", 40, 9], ["leather", 40, 3], ["crying", 40, 2], ["obsidian", 40, 1],
  ["fireCharge", 40, 1], ["quartz", 20, 8.5], ["string", 20, 6], ["nugget", 10, 23],
  ["pearl", 10, 3], ["ghast", 10, 1], ["water", 10, 1], ["potion", 8, 1],
  ["splash", 8, 1], ["boots", 8, 1], ["book", 5, 1],
];
const totalWeight = barters.reduce((sum, [, weight]) => sum + weight, 0);

export function barterLoot(ingots) {
  return barters.map(([item, weight, count]) => ({
    item, chance: weight / totalWeight, expected: ingots * weight * count / totalWeight,
  }));
}
