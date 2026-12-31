export const width = 1280;
export const height = 720;
export const angles = [[35, 25], [125, 38], [215, 22], [305, 48]];

// Start with all eight corners in view so the framing pass sees the whole build.
export function frame(cameraManager, size, [yaw, pitch]) {
  const camera = cameraManager.activeCamera.camera;
  const controls = cameraManager.controls.get(cameraManager.activeControlKey);
  const center = controls.target;
  const direction = camera.position.clone().setFromSphericalCoords(1, (90 - pitch) * Math.PI / 180, yaw * Math.PI / 180);
  camera.position.copy(center).add(direction);
  camera.lookAt(center);
  const inverse = camera.quaternion.clone().invert();
  const slope = Math.tan(camera.fov * Math.PI / 360) * 0.86;
  let distance = 0;
  for (let i = 0; i < 8; i++) {
    const corner = direction.clone().fromArray(size.map((length, axis) => length * (i & (1 << axis) ? 0.5 : -0.5)));
    const { x, y, z } = corner.applyQuaternion(inverse);
    distance = Math.max(distance, z + Math.max(Math.abs(x) * height / width, Math.abs(y)) / slope);
  }
  camera.position.copy(center).addScaledVector(direction, distance);
  controls.update();
}

// Irregular builds can leave large empty corners in their bounding box.
// Center the camera on the visible pixels, keeping a 5% margin on each side
// of the limiting dimension. WebGL rows run from the bottom up.
export function fitSilhouette(camera, rgba, w, h) {
  let left = w, right = 0, bottom = h, top = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!rgba[(y * w + x) * 4 + 3]) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      bottom = Math.min(bottom, y);
      top = Math.max(top, y + 1);
    }
  }
  if (!right) return;
  const scale = Math.max((right - left) / w, (top - bottom) / h) / 0.9;
  const x = (left + right - w * scale) / 2;
  const y = h - (top + bottom + h * scale) / 2;
  camera.setViewOffset(w, h, x, y, w * scale, h * scale);
}

// Three.js fills the scene background even when the renderer clears to transparent.
export async function capturePng(viewer, options) {
  const scene = viewer.raw.sceneManager.scene;
  const background = scene.background;
  if (options.transparent) scene.background = null;
  try {
    return await viewer.screenshot(options);
  } finally {
    scene.background = background;
  }
}
