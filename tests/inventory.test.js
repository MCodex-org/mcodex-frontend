import assert from "node:assert/strict";
import { test } from "node:test";
import { inventoryFor } from "../viewer/inventory.js";

function container(id, Items) {
  return { id: "minecraft:" + id, blockEntity: { nbt: { Items } } };
}

test("inventory preserves gaps, stack sizes and custom names in both item formats", () => {
  const { slots, columns } = inventoryFor(container("dispenser", [
    { Slot: 8, id: "minecraft:arrow", Count: 12, tag: { display: { Name: '{"text":"Filter"}' } } },
    { Slot: 2, id: "minecraft:diamond", count: 64, components: { "minecraft:custom_name": "Reserve" } },
    { Slot: 4, id: "minecraft:water_bucket" },
  ]));
  assert.equal(columns, 3);
  assert.equal(slots.length, 9);
  assert.equal(slots[0], null);
  assert.deepEqual(slots[2], { id: "minecraft:diamond", count: 64, name: "Reserve" });
  assert.equal(slots[4].count, 1);
  assert.deepEqual(slots[8], { id: "minecraft:arrow", count: 12, name: "Filter" });
});

test("double chest reads the matching neighbor and shows the same rows from either half", () => {
  const halves = ["left", "right"].map((type, x) => ({
    ...container("chest", [{ Slot: 0, id: x ? "apple" : "diamond", count: 3 }]),
    position: { x, y: 0, z: 0 }, properties: { type, facing: "north" },
  }));
  const wrapper = {
    get_block_string: x => "minecraft:chest[facing=north,type=" + halves[x].properties.type + "]",
    get_block_entity: x => halves[x].blockEntity,
  };
  const grid = inventoryFor(halves[0], wrapper);
  assert.equal(grid.slots.length, 54);
  assert.equal(grid.slots[0].id, "apple");
  assert.equal(grid.slots[27].id, "diamond");
  assert.deepEqual(inventoryFor(halves[1], wrapper), grid);
  wrapper.get_block_string = () => "minecraft:chest[facing=south,type=right]";
  assert.equal(inventoryFor(halves[0], wrapper).slots.length, 27);
});

test("empty, unknown and malformed inventories do not invent items or allocate arbitrary slots", () => {
  assert.equal(inventoryFor(null), null);
  assert.equal(inventoryFor(container("stone", [])), null);
  assert.equal(inventoryFor(container("blue_shulker_box", [])).slots.length, 27);
  assert.equal(inventoryFor({ id: "barrel", blockEntity: { nbt: { LootTable: "example" } } }).loot, true);
  const { slots } = inventoryFor(container("hopper", [
    { Slot: 500000, id: "stone" }, { Slot: -1, id: "diamond" }, { Slot: 3, id: "stone", count: 0 }, null,
  ]));
  assert.deepEqual(slots, Array(5).fill(null));
});

test("entity and single-item inventories retain the stored items", () => {
  const cart = inventoryFor({ id: "minecraft:hopper_minecart", nbt: { Items: [{ Slot: 3, id: "gold_ingot" }] } });
  assert.equal(cart.slots[3].id, "gold_ingot");
  const book = inventoryFor({ id: "lectern", blockEntity: { nbt: { Book: { id: "written_book" } } } });
  assert.equal(book.slots[0].id, "written_book");
});
