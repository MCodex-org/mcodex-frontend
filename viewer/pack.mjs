// Build a small, deterministic illustration pack without copying game files or pack artwork.
import JSZip from "jszip";
import { PNG } from "pngjs";
import { color } from "./palette.js";

function tile(hex, glass) {
  const png = new PNG({ width: 16, height: 16 });
  const rgb = hex.match(/../g).map(n => parseInt(n, 16));
  for (let i = 0; i < 256; ++i) {
    const x = i % 16, y = i >> 4;
    const edge = x * y === 0 || x === 15 || y === 15;
    const shade = edge ? (x === 15 || y === 15 ? -22 : 9) : ((x * 17 + y * 31 + x * y) % 13) - 6;
    const alpha = !glass || edge ? 255 : x + y === 11 ? 145 : 50;
    png.data.set([...rgb.map(v => Math.min(255, v + shade)), alpha], i * 4);
  }
  return PNG.sync.write(png);
}

const sides = ["up", "down", "east", "west", "north", "south"];
function box(from, to, texture = "base", front) {
  return { from, to, faces: Object.fromEntries(sides.map(side => {
    const face = { texture: "#" + (front && side === "north" ? front : texture) };
    if (from.every(v => v === 0) && to.every(v => v === 16)) face.cullface = side;
    return [side, face];
  })) };
}

const cube = box([0, 0, 0], [16, 16, 16]);
function geometry(id) {
  if (id.endsWith("_slab")) return [box([0, 0, 0], [16, 8, 16])];
  if (id.endsWith("_stairs")) return [box([0, 0, 0], [16, 8, 16]), box([0, 8, 0], [16, 16, 8])];
  if (/shulker_box$/.test(id)) return [box([0, 0, 0], [16, 7, 16]), box([1, 7, 1], [15, 8, 15], "dark"), box([0, 8, 0], [16, 16, 16])];
  if (/rail$/.test(id)) return [box([2, 0, 0], [4, 1, 16], "stone"), box([12, 0, 0], [14, 1, 16], "stone"),
    ...[1, 7, 13].map(z => box([0, 0, z], [16, 0.75, z + 2], id === "powered_rail" ? "tip" : "wood"))];
  if (/carpet|pressure_plate|lily_pad|snow$/.test(id)) return [box([0, 0, 0], [16, 1, 16])];
  if (/torch|lever|candle|end_rod/.test(id)) return [box([6, 0, 6], [10, 9, 10], "wood"), box([5, 9, 5], [11, 13, 11], "tip")];
  if (/repeater|comparator/.test(id)) {
    const torches = id === "comparator" ? [3, 10] : [6];
    return [box([0, 0, 0], [16, 2, 16]), box([7, 2, 1], [9, 3, 15], "tip"),
      ...torches.map(x => box([x, 2, 2], [x + 3, 6, 5], "tip")), box([6, 2, 11], [10, 6, 15], "tip")];
  }
  if (/^target$/.test(id)) return [cube, box([2, 16, 2], [14, 16.1, 14], "tip"), box([4, 16.1, 4], [12, 16.2, 12], "white"),
    box([6, 16.2, 6], [10, 16.3, 10], "tip")];
  if (/door|pane|ladder|iron_bars|wall_sign|vine/.test(id)) return [box([0, 0, 7], [16, 16, 9])];
  if (/_fence|_wall$|_sign$/.test(id)) return [box([5, 0, 5], [11, 16, 11])];
  if (id.endsWith("_button")) return [box([5, 6, 14], [11, 10, 16])];
  if (id === "hopper") return [box([0, 10, 0], [16, 16, 16]), box([3, 5, 3], [13, 10, 13]), box([6, 0, 6], [10, 5, 10])];
  if (/piston/.test(id)) return [box([0, 0, 4], [16, 16, 16], "stone"), box([0, 0, 0], [16, 16, 4])];
  if (/dispenser|dropper|observer|furnace/.test(id)) return [box([0, 0, 0], [16, 16, 16], "base", "stone"),
    box([3, 7, -0.1], [13, 10, 0], "dark"), box([6, 5, 16], [10, 9, 16.1], "tip")];
  if (id === "tnt") return [box([0, 0, 0], [16, 16, 16], "tip"), box([-0.1, 5, -0.1], [16.1, 11, 16.1], "white")];
  return [cube];
}

export async function pack(ids) {
  const zip = new JSZip();
  const add = (file, bytes) => zip.file(file, bytes, { date: new Date("2026-01-01Z"), createFolders: false });
  add("pack.mcmeta", JSON.stringify({ pack: { pack_format: 34, description: "MCodex diagram" } }));
  const assets = "assets/minecraft/";
  function texture(hex, glass = false) {
    const name = "block/" + hex + (glass ? "_clear" : "");
    const path = assets + "textures/" + name + ".png";
    if (!zip.file(path)) add(path, tile(hex, glass));
    return name;
  }
  const shared = { stone: texture("9a9a9f"), dark: texture("2e3343"), tip: texture("e4372e"), wood: texture("976236"), white: texture("ffefe2") };
  for (const id of ids) {
    if (/^(air|cave_air|void_air|structure_void|barrier|light)$/.test(id)) continue;
    const textures = { ...shared, base: texture(color(id), /glass|ice$/.test(id)) };
    function model(suffix, elements) {
      const model = "block/" + id + suffix;
      add(assets + "models/" + model + ".json", JSON.stringify({ textures, elements }));
      return { model };
    }
    const base = model("", geometry(id));
    let state = { variants: { "": base } };
    if (/piston|observer|dispenser|dropper|furnace|repeater|comparator|stairs|door|button|ladder/.test(id)) {
      state.variants = Object.fromEntries(["north","east","south","west","up","down"].map((dir, i) =>
        ["facing=" + dir, { ...base, y: i < 4 ? i * 90 : 0, x: i < 4 ? 0 : i === 4 ? 270 : 90 }]));
    }
    if (id.endsWith("rail")) state.variants = { "": base, "shape=east_west": { ...base, y: 90 } };
    if (id.endsWith("trapdoor")) {
      const flat = model("_flat", [box([0, 0, 0], [16, 3, 16])]);
      state.variants = { "half=bottom,open=false": flat, "half=top,open=false": { ...flat, x: 180 }, "": base };
    }
    if (id.endsWith("_slab")) state.variants = { "type=bottom": base, "type=top": { ...base, x: 180 }, "type=double": model("_full", [cube]) };
    if (id === "redstone_wire") {
      const arm = model("_arm", [box([6, 0, 0], [10, 1, 8])]);
      state = { multipart: [{ apply: model("_dot", [box([5, 0, 5], [11, 1, 11])]) },
        ...["north","east","south","west"].map((dir, i) => ({ when: { [dir]: "side|up" }, apply: { ...arm, y: i * 90 } }))] };
    }
    add(assets + "blockstates/" + id + ".json", JSON.stringify(state));
  }
  // Chests use a separate texture atlas even when block model files are present.
  for (const kind of ["normal", "trapped", "ender", "copper", "copper_exposed", "copper_oxidized", "copper_weathered"]) {
    const png = PNG.sync.read(tile(color(kind + "_chest")));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (y === 4 || y === 10) png.data.set([107, 65, 38, 255], 4 * (y * 16 + x));
        if (x < 2 && y < 2) png.data.set([215, 218, 222, 255], 4 * (y * 16 + x));
      }
    }
    for (const suffix of ["", "_left", "_right"]) {
      add(assets + "textures/entity/chest/" + kind + suffix + ".png", PNG.sync.write(png));
    }
  }
  for (const id of ["water_still", "water_flow", "water_overlay", "lava_still", "lava_flow"]) {
    add(assets + "textures/block/" + id + ".png", tile(id.includes("lava") ? "ff7d21" : "c7e1ff"));
  }
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}
