import { readFileSync, readdirSync } from "node:fs";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import JSZip from "jszip";
import { entityModels } from "../node_modules/schematic-renderer/scripts/entity-models-plugin.mjs";
import { viewerResources } from "./resources.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const modules = resolve(root, "../node_modules");
const tmcc = resolve(modules, "schematic-renderer");
const read = path => readFileSync(path, "utf8");
const metadata = JSON.parse(read(resolve(tmcc, "src/viewer/minecraftMetadata.json")));
const vanilla = process.env.MCODEX_VIEWER_TEXTURES !== "diagram";
// Keep the 2,000+ PNGs out of the critical JS bundle. Only visible rows request icons.
const iconDir = "assets/icons-" + createHash("sha256").update(JSON.stringify(metadata.sprites)).digest("hex").slice(0, 16);
// The source archive and diagram builds only need names, IDs and stack sizes.
const blocks = Object.fromEntries(Object.keys(metadata.blocks).map(id => [id, [metadata.blocks[id][0], null]]));
const items = Object.fromEntries(Object.entries(metadata.items).map(([id, [name,, size]]) => [id, [name, null, size]]));

// Zen on Linux can swap red and blue when WebGL uploads a canvas directly.
// Use the RGBA buffers TMCC already computes for the atlas and its first four
// mip levels. Only the tiny remaining levels need a fresh canvas readback.
function patchAtlasUploads(code) {
  const edits = [
    ["const W = atlas.width;", `const W = atlas.width;
      const rgbaLevels = [new ImageData(cur, atlas.width, atlas.height)];`],
    ["cur = next;", `rgbaLevels.push(new ImageData(next, size, size));
      cur = next;`],
    ["tex.mipmaps = levels;", `tex.mipmaps = levels.map((canvas, i) =>
      rgbaLevels[i] ?? canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height));`],
  ];
  for (const [original, replacement] of edits) {
    if (!code.includes(original)) throw new Error("Review TMCC atlas upload patch for this renderer version");
    code = code.replace(original, replacement);
  }
  return code;
}

async function distribution(bundle) {
  const source = new JSZip();
  for (const file of readdirSync(root)) {
    if (/\.(js|mjs|css|html|md|txt)$/.test(file)) source.file("viewer/" + file, read(resolve(root, file)));
  }
  for (const file of ["package.json", "package-lock.json"]) source.file(file, read(resolve(root, "..", file)));
  // Include only the project setting required by npm 12, never a developer's npm credentials.
  source.file(".npmrc", "allow-remote=root\n");
  source.file("viewer/LICENSE", read(resolve(root, "LICENSE")));
  // Supply the pinned renderer source as well as the lockfile and build instructions.
  for (const dir of ["src", "mesh_builder_wasm"]) {
    for (const file of readdirSync(resolve(tmcc, dir), { recursive: true })) {
      if (!/\.(ts|js|toml|rs|wasm)$/.test(file) || /\.test\.ts$|minecraft_schematic_utils/.test(file)) continue;
      source.file("renderer/" + dir + "/" + file, readFileSync(resolve(tmcc, dir, file)));
    }
  }
  source.file("renderer/src/viewer/minecraftMetadata.json", JSON.stringify({ blocks, items }));
  source.file("renderer/scripts/entity-models-plugin.mjs", read(resolve(tmcc, "scripts/entity-models-plugin.mjs")));
  const poses = "src/meshing/CopperGolemPoses.json";
  source.file("renderer/" + poses, read(resolve(tmcc, poses)));
  source.file("renderer/LICENSE", read(resolve(tmcc, "LICENSE")));
  const notices = [read(resolve(root, "CREDITS.txt"))];
  if (vanilla) notices.push("This build includes vanilla Minecraft resources from the pinned TMCC distribution. Minecraft assets belong to Mojang and Microsoft and are outside the AGPL license for this viewer.");
  // JSZip distributes its browser build with several smaller libraries already bundled.
  const packages = new Set(["schematic-renderer", "nucleation", "three", "events", "pako", "lie", "immediate", "setimmediate"]);
  for (const chunk of Object.values(bundle)) {
    if (chunk.type !== "chunk") continue;
    for (const id of Object.keys(chunk.modules)) {
      const path = relative(modules, id.replace(/^\0/, "")).split("?")[0].replaceAll("\\", "/");
      const match = path.match(/^((?:[\w.-]+\/node_modules\/)*(?:@[\w.-]+\/)?[\w.-]+)\//);
      if (match && !path.startsWith(".")) packages.add(match[1]);
    }
  }
  for (const name of [...packages].sort()) {
    const dir = resolve(modules, name);
    const license = readdirSync(dir).find(file => /^licen[sc]e(\..*)?$/i.test(file));
    if (!license) throw new Error("Missing license for " + name);
    const pkg = JSON.parse(read(resolve(dir, "package.json")));
    notices.push(pkg.name + " " + pkg.version + "\n\n" + read(resolve(dir, license)));
  }
  const text = notices.join("\n\n----------------------------------------\n\n");
  source.file("viewer/licenses.txt", text);
  return { "licenses.txt": text, "source.zip": await source.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }) };
}

export default defineConfig(async () => {
  const resources = await viewerResources(tmcc, vanilla, blocks);
  return {
    root,
    logLevel: "warn",
    define: {
      "import.meta.env.VANILLA_TEXTURES": JSON.stringify(vanilla),
      "import.meta.env.PACK_URL": JSON.stringify("/viewer/" + resources.fileName),
    },
    base: "/viewer/",
    publicDir: false,
    assetsInclude: ["**/*.wasm"],
    build: {
      outDir: "../public/viewer", emptyOutDir: true, target: "es2022",
      rollupOptions: { input: [resolve(root, "index.html"), resolve(root, "generate.html")] },
    },
    resolve: {
      dedupe: ["three"],
      alias: [
        { find: "tmcc-items", replacement: resolve(tmcc, "src/viewer/MaterialItems.ts") },
        { find: "tmcc-viewer", replacement: resolve(tmcc, "src/viewer.ts") },
        { find: "events", replacement: resolve(modules, "events/events.js") },
        { find: "nucleation", replacement: resolve(modules, "nucleation/nucleation-original.js") },
        { find: "../node_modules/nucleation/nucleation_bg.wasm", replacement: resolve(modules, "nucleation/nucleation_bg.wasm") + "?url" },
      ],
    },
    plugins: [vanilla && entityModels(resolve(tmcc, "src/cubane/models.json")), {
      name: "mcodex-viewer",
      enforce: "pre",
      resolveId(id) {
        if (!vanilla && id === "virtual:entity-models") return "\0" + id;
      },
      load(id) {
        if (!vanilla && id === "\0virtual:entity-models") return "export const names = [], loaders = {};";
        if (id.endsWith("/viewer/minecraftMetadata.json")) {
          return JSON.stringify(vanilla ? { blocks: metadata.blocks, items: metadata.items } : { blocks, items });
        }
      },
      transform(code, id) {
        // Our pack URL is content-hashed, so TMCC can reuse the preload across opens.
        if (id.endsWith("/schematic-renderer/src/viewer.ts")) {
          return code.replace('fetch(url, { cache: "no-cache" })', "fetch(url)");
        }
        if (id.endsWith("/viewer/MaterialItems.ts")) {
          return code.replace("https://minecraft-data.commandleo.xyz/emojis/", "/viewer/" + iconDir + "/");
        }
        if (id.endsWith("/cubane/AssetLoader.ts")) {
          const patched = patchAtlasUploads(code);
          // The diagram pack has fewer than 100 tiles. Keep TMCC's grow-on-demand logic.
          return vanilla ? patched : patched.replaceAll("new AtlasBuilder(2048,", "new AtlasBuilder(512,");
        }
        // Diagram builds use pack geometry for dyed boxes without shipping GLB models.
        if (!vanilla && id.endsWith("/cubane/Cubane.ts")) return code.replace("this.getShulkerBoxEntityMap()", "{}");
      },
      async generateBundle(_, bundle) {
        const files = await distribution(bundle);
        files[resources.fileName] = resources.core;
        if (vanilla) {
          for (const [id, png] of Object.entries(metadata.sprites)) {
            files[iconDir + "/" + id + ".png"] = Buffer.from(png, "base64");
          }
          files["pack-assets/manifest.json"] = JSON.stringify({ version: 1, files: resources.files });
          for (const path of resources.files) files["pack-assets/" + path] = readFileSync(resolve(resources.extraDir, path));
        }
        for (const [fileName, source] of Object.entries(files)) this.emitFile({ type: "asset", fileName, source });
      },
      transformIndexHtml(html, { bundle }) {
        const wasm = Object.keys(bundle).find(file => file.endsWith(".wasm") && file.includes("nucleation"));
        if (!wasm) throw new Error("Missing Nucleation WASM");
        const tags = [wasm, resources.fileName].map(file => ({
          tag: "link", attrs: { rel: "preload", as: "fetch", href: "/viewer/" + file, crossorigin: "anonymous" },
        }));
        return { html, tags };
      },
    }],
  };
});
