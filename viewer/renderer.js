import { createSchematicViewer } from "tmcc-viewer";

export function createViewer(scene, { full = false, capture = false, light = false, onStatus } = {}) {
  const effects = !capture && !matchMedia("(pointer: coarse)").matches;
  return createSchematicViewer(scene, {
    controls: "orbit", navCube: full, grid: full, entitiesVisible: import.meta.env.VANILLA_TEXTURES,
    background: light ? 0xf0f2f6 : 0x0f1117,
    vanillaPackUrl: import.meta.env.PACK_URL,
    vanillaPackAssetsUrl: import.meta.env.VANILLA_TEXTURES ? "/viewer/pack-assets/" : undefined,
    rendererOptions: {
      postProcessingOptions: { enableSSAO: effects, enableSMAA: effects },
      sidebarOptions: { enabled: false },
      definitionRegionOptions: { showOnLoad: false }, resourcePackOptions: { showMissingPackNotice: false },
      maxPixelRatio: capture ? 1 : full ? 2 : 1.5,
    },
    onStatus,
  });
}
