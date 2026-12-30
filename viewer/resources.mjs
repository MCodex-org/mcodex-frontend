import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { pack } from "./pack.mjs";

// The pinned TMCC website build already splits vanilla into a compact base
// and individual files. Only include extras the schematic viewer can request.
export function vanillaResources(tmcc) {
  const site = resolve(tmcc, "dist-site");
  const core = readFileSync(resolve(site, "pack-core.zip"));
  const extraDir = resolve(site, "pack-assets");
  const manifest = JSON.parse(readFileSync(resolve(extraDir, "manifest.json"), "utf8"));
  const files = manifest.files.filter(path =>
    /^assets\/minecraft\/(font|textures\/(painting|item))\/[\w.-]+$/.test(path)
  );
  return { core, extraDir, files };
}

export async function viewerResources(tmcc, vanilla, blocks) {
  const resources = vanilla ? vanillaResources(tmcc) : { core: await pack(Object.keys(blocks)) };
  const hash = createHash("sha256").update(resources.core).digest("hex").slice(0, 16);
  return { ...resources, fileName: "assets/" + (vanilla ? "vanilla-" : "diagram-") + hash + ".zip" };
}
