import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import JSZip from "jszip";
import { PerspectiveCamera, Vector3 } from "three";
import { angles, capturePng, fitSilhouette, frame, width, height } from "../viewer/capture.js";
import { schematicUrl, fetchSchematic, schematicBlob } from "../viewer/files.js";
import { labels } from "../viewer/labels.js";
import { languages } from "../src/i18n/resources.js";
import { viewerResources } from "../viewer/resources.mjs";

const tmcc = fileURLToPath(new URL("../node_modules/schematic-renderer", import.meta.url));

test("viewer preserves signed HTTPS file URLs and rejects credentials and unsafe protocols", () => {
  const url = "https://cdn.example/schematics/test%20%23.schem?signature=abc%2Bdef&v=2";
  assert.equal(schematicUrl(url), url);
  for (const value of ["", "not a URL", "javascript:alert(1)", "data:text/html,x",
    "http://example.com/test", "https://user:password@host.example/test"]) {
    assert.equal(schematicUrl(value), null);
  }
});

test("schematic requests omit credentials and referrers and surface download errors", async t => {
  const url = "https://cdn.example/file.nbt";
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("data"));
  assert.equal(await (await fetchSchematic(url)).text(), "data");
  const [target, options] = fetch.mock.calls[0].arguments;
  assert.equal(target, url);
  assert.equal(options.credentials, "omit");
  assert.equal(options.referrerPolicy, "no-referrer");
  fetch.mock.mockImplementationOnce(async () => new Response("", { status: 403 }));
  await assert.rejects(fetchSchematic(url));
  fetch.mock.mockImplementationOnce(async () => new Response("", { headers: { "content-length": "99999999" } }));
  await assert.rejects(fetchSchematic(url));
});

test("thumbnail generation accepts local files and safely fetches stored schematics", async t => {
  const file = new File(["local"], "farm.schem");
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response("stored"));
  assert.equal(await schematicBlob(file), file);
  await assert.rejects(schematicBlob({ url: "javascript:alert(1)" }));
  assert.equal(fetch.mock.callCount(), 0);
  const url = "https://cdn.example/schematics/farm%20%231.nbt";
  const blob = await schematicBlob({ name: "Farm.nbt", url });
  assert.equal(await blob.text(), "stored");
  assert.equal(fetch.mock.calls[0].arguments[0], url);
  assert.equal(fetch.mock.calls[0].arguments[1].credentials, "omit");
});

test("standalone viewer has complete translations for all frontend locales", () => {
  for (const file of ["index.html", "full.html"]) {
    const html = readFileSync(new URL("../viewer/" + file, import.meta.url), "utf8");
    for (const [, key] of html.matchAll(/data-(?:label|title)="([^"]+)"/g)) {
      assert.ok(Object.hasOwn(labels.en, key), file + " has an untranslated control: " + key);
    }
  }
  for (const lang of Object.keys(languages)) {
    assert.deepEqual(Object.keys(labels[lang]).sort(), Object.keys(labels.en).sort());
    assert.ok(Object.values(labels[lang]).every(label => label.trim()));
  }
});

test("vanilla pack includes block and chest textures with separate on-demand assets", async () => {
  const { core, fileName, extraDir, files } = await viewerResources(tmcc, true);
  assert.match(fileName, /^assets\/vanilla-[a-f0-9]{16}\.zip$/);
  const zip = await JSZip.loadAsync(core);
  const base = "assets/minecraft/";
  for (const path of ["blockstates/repeater.json", "textures/block/stone.png", "textures/entity/chest/normal.png"]) {
    assert.ok(zip.file(base + path), path);
  }
  for (const path of ["textures/painting/kebab.png", "textures/item/stick.png", "font/unifont.zip"]) {
    assert.ok(files.includes(base + path), path);
    assert.equal(zip.file(base + path), null);
  }
  assert.ok(files.every(path => !path.includes("/gui/") && existsSync(resolve(extraDir, path))));
});

test("diagram pack references local models and textures including chest variants", async () => {
  const ids = ["stone", "chest", "repeater", "redstone_wire", "oak_slab", "powered_rail", "iron_trapdoor"];
  const resources = await viewerResources(tmcc, false, Object.fromEntries(ids.map(id => [id, []])));
  assert.match(resources.fileName, /^assets\/diagram-[a-f0-9]{16}\.zip$/);
  assert.equal(resources.files, undefined);
  const zip = await JSZip.loadAsync(resources.core);
  const base = "assets/minecraft/";
  for (const id of ids) {
    const state = JSON.parse(await zip.file(base + "blockstates/" + id + ".json").async("string"));
    const parts = state.multipart?.map(part => part.apply) || Object.values(state.variants);
    for (const { model } of parts) {
      const json = JSON.parse(await zip.file(base + "models/" + model + ".json").async("string"));
      for (const tile of Object.values(json.textures)) assert.ok(zip.file(base + "textures/" + tile + ".png"));
    }
  }
  for (const part of ["normal", "normal_left", "normal_right"]) {
    assert.ok(zip.file(base + "textures/entity/chest/" + part + ".png"));
  }
});

test("each thumbnail angle frames every corner of tall, wide and small builds", () => {
  assert.equal(angles.length, 4);
  const camera = new PerspectiveCamera(50, width / height, 0.01, 5000);
  const target = new Vector3(15, 9, -73);
  const controls = new Map([["orbit", { target, update: () => camera.updateMatrixWorld() }]]);
  const manager = { activeCamera: { camera }, activeControlKey: "orbit", controls };
  for (const size of [[120, 4, 3], [3, 120, 3], [8, 3, 120], [1, 1, 1]]) {
    const positions = new Set();
    for (const angle of angles) {
      frame(manager, size, angle);
      positions.add(camera.position.toArray().join());
      for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) {
        const point = new Vector3(x * size[0], y * size[1], z * size[2]).add(target).project(camera);
        assert.ok(Math.abs(point.x) < 0.9 && Math.abs(point.y) < 0.9 && Math.abs(point.z) < 1);
      }
    }
    assert.equal(positions.size, 4);
  }
});

test("thumbnail zoom centers off-axis silhouettes and leaves padding on the limiting axis", () => {
  const camera = new PerspectiveCamera();
  const pixels = new Uint8Array(160 * 90 * 4);
  fitSilhouette(camera, pixels, 160, 90);
  assert.equal(camera.view, null);
  for (const [w, h] of [[80, 15], [20, 45]]) {
    pixels.fill(0);
    pixels[(10 * 160 + 20) * 4 + 3] = 255;
    pixels[((10 + h - 1) * 160 + 20 + w - 1) * 4 + 3] = 32;
    fitSilhouette(camera, pixels, 160, 90);
    const view = camera.view;
    assert.equal(view.offsetX + view.width / 2, 20 + w / 2);
    assert.equal(view.offsetY + view.height / 2, 80 - h / 2);
    assert.ok(Math.abs(Math.max(w / view.width, h / view.height) - 0.9) < 1e-6);
  }
});

test("transparent captures remove the solid background and restore it even on failure", async () => {
  const scene = { background: "solid" };
  const viewer = {
    raw: { sceneManager: { scene } },
    screenshot: () => scene.background,
  };
  assert.equal(await capturePng(viewer, { transparent: true }), null);
  assert.equal(await capturePng(viewer, { transparent: false }), "solid");
  viewer.screenshot = () => Promise.reject(new Error("Capture failed"));
  await assert.rejects(capturePng(viewer, { transparent: true }), /Capture failed/);
  assert.equal(scene.background, "solid");
});
