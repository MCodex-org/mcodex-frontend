import { schematicBlob } from "./files.js";
import { createViewer } from "./renderer.js";
import { angles, fitSilhouette, frame, width, height } from "./capture.js";

async function generate({ files, startAngles = [] }, port) {
  const viewer = createViewer(document.getElementById("scene"), { capture: true });
  try {
    await viewer.init();
    await viewer.raw.initialized;
    const manager = viewer.raw.renderManager;
    if (!manager?.getRenderer()) throw new Error("WebGL unavailable");
    // Reuse a single alpha composer and texture pack across the entire batch.
    await manager.setAlphaMode(true);
    const renderer = manager.getRenderer();
    const gl = renderer.getContext();
    const scene = viewer.raw.sceneManager.scene;
    scene.background = null;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const pixels = new Uint8Array(w * h * 4);
    for (const [index, file] of files.entries()) {
      const start = startAngles[index] ?? 0;
      if (start >= angles.length) continue;
      let url;
      try {
        url = URL.createObjectURL(await schematicBlob(file));
        await viewer.load(url, file.name);
        const info = viewer.getInfo();
        if (!info?.blockCount) throw new Error("Empty schematic");
        for (let angle = start; angle < angles.length; angle++) {
          frame(viewer.raw.cameraManager, info.size, angles[angle]);
          // Measure at preview resolution, then render the tighter view at full resolution.
          const camera = viewer.raw.cameraManager.activeCamera.camera;
          renderer.render(scene, camera);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          fitSilhouette(camera, pixels, w, h);
          try {
            const blob = await viewer.screenshot({ width, height, transparent: true });
            port.postMessage({ type: "image", index, angle, blob });
          } finally {
            camera.clearViewOffset();
          }
        }
      } catch (error) {
        console.error("Schematic image generation failed", error);
        port.postMessage({ type: "failed", index });
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
    }
    port.postMessage({ type: "done" });
  } finally {
    viewer.dispose();
  }
}

// Only the embedding MCodex page can start a batch. File contents stay local.
window.addEventListener("message", function start(event) {
  if (event.origin !== location.origin || event.source !== parent || parent === window ||
      event.data?.type !== "generate" || !event.ports[0]) return;
  window.removeEventListener("message", start);
  const port = event.ports[0];
  generate(event.data, port).catch(error => {
    console.error("Schematic renderer initialization failed", error);
    port.postMessage({ type: "error" });
  });
});
