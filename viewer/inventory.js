// Slot counts and row widths for read-only inventories. Never size a grid
// from an untrusted slot number in an uploaded file.
const layouts = new Map([
  ["chest", [27, 9]], ["trapped_chest", [27, 9]], ["barrel", [27, 9]],
  ["chest_minecart", [27, 9]], ["hopper_minecart", [5, 5]], ["hopper", [5, 5]],
  ["dispenser", [9, 3]], ["dropper", [9, 3]], ["crafter", [9, 3]],
  ["furnace", [3, 3]], ["smoker", [3, 3]], ["blast_furnace", [3, 3]],
  ["brewing_stand", [5, 3]], ["chiseled_bookshelf", [6, 3]],
  ["campfire", [4, 2]], ["soul_campfire", [4, 2]],
  ["decorated_pot", [1, 1]], ["lectern", [1, 1]], ["jukebox", [1, 1]],
]);

function layout(id) {
  if (/(^|_)(shulker_box|copper_chest|chest_boat|chest_raft)$/.test(id)) return [27, 9];
  return layouts.get(id);
}

// Custom item names may be plain text, JSON strings or modern text components.
function customName(stack) {
  let value = stack.components?.["minecraft:custom_name"] ?? stack.tag?.display?.Name;
  if (typeof value === "string" && /^\s*["{]/.test(value)) {
    try { value = JSON.parse(value); } catch { /* plain text */ }
  }
  const name = typeof value === "string" ? value : value?.text;
  return typeof name === "string" ? name : "";
}

function readSlots(data, size) {
  const slots = Array(size).fill(null);
  const items = data?.Items ?? data?.items;
  const single = data?.Book ?? data?.RecordItem ?? data?.item;
  const stacks = Array.isArray(items) ? items : single ? [single] : [];
  for (const [index, stack] of stacks.entries()) {
    const id = stack?.id ?? stack?.Name;
    const count = stack?.count ?? stack?.Count ?? 1;
    const slot = stack?.Slot ?? stack?.slot ?? index;
    if (typeof id !== "string" || !id || id === "minecraft:air" || id === "air") continue;
    if (!Number.isSafeInteger(count) || count <= 0 || !Number.isInteger(slot) || slot < 0 || slot >= size) continue;
    slots[slot] = { id, count, name: customName(stack) };
  }
  return slots;
}

// A double chest stores its top and bottom rows in separate block entities.
// Only combine complementary halves of the same type and orientation.
function otherHalf(hit, wrapper) {
  const { type, facing } = hit.properties ?? {};
  if (!wrapper || (type !== "left" && type !== "right")) return;
  const offset = { north: [1, 0], south: [-1, 0], east: [0, 1], west: [0, -1] }[facing];
  if (!Array.isArray(offset)) return;
  const sign = type === "left" ? 1 : -1;
  const { x, y, z } = hit.position;
  const pos = [x + offset[0] * sign, y, z + offset[1] * sign];
  const state = wrapper.get_block_string(...pos);
  if (!state?.startsWith(hit.id + "[")) return;
  const props = state.slice(hit.id.length + 1, -1).split(",");
  if (!props.includes("facing=" + facing) || !props.includes("type=" + (type === "left" ? "right" : "left"))) return;
  return wrapper.get_block_entity(...pos)?.nbt ?? {};
}

export function inventoryFor(hit, wrapper) {
  if (!hit?.id) return null;
  const id = hit.id.replace(/^minecraft:/, "");
  const data = hit.blockEntity?.nbt ?? hit.blockEntity ?? hit.nbt;
  const shape = layout(id);
  if (!shape) return null;
  const [size, columns] = shape;
  let slots = readSlots(data, size);
  let loot = !!data?.LootTable;
  if (id === "chest" || id === "trapped_chest" || id.endsWith("copper_chest")) {
    let other;
    try {
      other = otherHalf(hit, wrapper);
    } catch {
      // The adjacent block may be outside a partial schematic.
    }
    if (other) {
      const second = readSlots(other, size);
      // The block state is relative to the chest, opposite the player facing it.
      slots = hit.properties.type === "right" ? slots.concat(second) : second.concat(slots);
      loot ||= !!other.LootTable;
    }
  }
  const kind = ["furnace", "smoker", "blast_furnace"].includes(id) ? "furnace" : id;
  return { slots, columns, kind, loot };
}
