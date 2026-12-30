// Original diagram colors, shared by the block pack and material swatches.
const dyes = {
  light_blue: "64c5f1", light_gray: "b3b6b8", black: "373642", blue: "4562ce", brown: "955a3f",
  cyan: "329baf", gray: "666775", green: "598042", lime: "92cd48", magenta: "c560cd",
  orange: "f28937", pink: "ff96b4", purple: "9155ce", red: "df4d48", white: "f2efe8", yellow: "ffd54f",
};

const colors = [
  [/redstone|poppy|beetroot|nether_wart/, "cc3133"], [/slime|sticky_piston/, "92d673"],
  [/honey|pumpkin|carved/, "ffa832"], [/lava|fire|magma/, "ff722e"], [/water|ice|lapis/, "559fe2"],
  [/glass|sea_lantern|prismarine/, "96e0de"], [/obsidian|ender|dragon|sculk/, "37324d"],
  [/dark_oak|spruce|mud|soul|brown|chocolate/, "825a42"], [/mangrove|crimson|brick|granite|netherrack/, "b55f50"],
  [/warped|oxidized|diamond/, "4dc8bc"], [/copper|acacia|terracotta|resin/, "d47c50"],
  [/cherry|spore/, "f3a9b5"], [/birch|sand|end_stone|bamboo/, "f3dca2"], [/gold|light|glow|sponge/, "ffce45"],
  [/leaf|leaves|grass|moss|kelp|vine|cactus|crop|lily|wheat|emerald|azalea|melon|sapling/, "70a956"],
  [/dirt|farmland|root|compost|barrel|cocoa/, "986343"], [/chest|oak|jungle|wood|plank|crafting|piston|sign|ladder/, "d79a53"],
  [/quartz|iron|snow|bone|calcite|diorite|repeater|comparator/, "e3e3de"], [/purpur|amethyst|chorus/, "ba93e1"],
  [/hopper|cauldron|anvil|coal|blackstone|deepslate|basalt|observer|rail|chain/, "595d69"],
  [/stone|furnace|dispenser|dropper|gravel|andesite|cobble|clay/, "989aa1"],
];

export function color(id) {
  const key = id.replace(/^minecraft:/, "");
  const dye = Object.keys(dyes).find(name => key.startsWith(name + "_"));
  return dyes[dye] || colors.find(([pattern]) => pattern.test(key))?.[1] || "ae9e89";
}
