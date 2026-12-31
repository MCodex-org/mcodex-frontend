import { createViewer } from "./renderer.js";
import { getBlockDisplay } from "tmcc-items";
import { inventoryFor } from "./inventory.js";
import { color } from "./palette.js";
import { labels } from "./labels.js";
import { fetchSchematic, schematicUrl } from "./files.js";

const byId = id => document.getElementById(id);
const params = new URLSearchParams(location.hash.slice(1));
const preview = params.get("preview") === "1";
const light = params.get("theme") === "light";
const desktop = matchMedia("(min-width: 741px)");
const touch = matchMedia("(pointer: coarse)").matches;
const lang = Object.hasOwn(labels, params.get("lang")) ? params.get("lang") : "en";
const t = labels[lang];
let remote = schematicUrl(params.get("url"));
const scene = byId("scene");
let name = params.get("name") || "Schematic";
let localFile;
let viewer;
let materials;
let ready = false;
let loading = false;
const full = preview ? null : (await import("./full.js")).setupFullViewer({
  byId, t, lang, openFile, openUrl, closeFile, toggleMaterials, showInventory,
});

document.documentElement.lang = lang;
document.documentElement.classList.toggle("light", light);
document.querySelector("header").hidden = preview;
document.querySelectorAll("[data-label]").forEach(element => {
  element.textContent = t[element.dataset.label];
});
byId("search").placeholder = t.search;
byId("search").setAttribute("aria-label", t.search);
byId("hide").setAttribute("aria-label", t.close);
byId("reset").setAttribute("aria-label", t.reset);
byId("reset").title = t.reset;
function setDownload() {
  byId("download").hidden = !remote;
  if (!remote) return;
  byId("download").href = remote;
  byId("download").download = name;
}
setDownload();

function toggleMaterials(show) {
  byId("materials").hidden = !show;
  byId("toggle").setAttribute("aria-expanded", String(show));
  if (show && ready && !materials) {
    const { items, notes } = viewer.getMaterialList();
    materials = [...items, ...notes];
    showMaterials();
  }
}

function showMaterials() {
  if (!materials) return;
  const query = byId("search").value.trim().toLowerCase();
  const filtered = materials.filter(item => (item.name + " " + item.id).toLowerCase().includes(query));
  byId("count").textContent = !preview && !query ? byId("count").dataset.total : filtered.length;
  byId("list").replaceChildren(...filtered.map(item => {
    const row = document.createElement("li");
    const hasIcon = item.iconUrl?.startsWith("/viewer/assets/icons-");
    const swatch = document.createElement(hasIcon ? "img" : "i");
    if (hasIcon) {
      swatch.alt = "";
      swatch.loading = "lazy";
      swatch.src = item.iconUrl;
    } else {
      swatch.style.backgroundColor = "#" + color(item.id);
    }
    const count = document.createElement("b");
    count.textContent = item.count.toLocaleString(lang);
    if (!preview && item.stackSize && item.count >= item.stackSize) {
      const stacks = document.createElement("small");
      stacks.textContent = item.packing;
      count.append(stacks);
    }
    row.title = item.message || item.id;
    row.append(swatch, item.name, count);
    return row;
  }));
}

function status(message, error = false) {
  byId("status").hidden = false;
  byId("message").textContent = message;
  byId("actions").hidden = !error;
  if (full) byId("load-url").hidden = !error && message !== t.select;
  document.querySelector(".spinner").hidden = error || message === t.select;
}

function failure(error) {
  console.error("Viewer error", error);
  ready = false;
  byId("tools").hidden = true;
  full?.clear();
  toggleMaterials(false);
  status(error.message === t.graphics ? t.graphics : t.failed, true);
}

// Replacing a linked schematic must not reopen the old file on refresh.
function updateAddress() {
  params.delete("name");
  if (remote) params.set("url", remote);
  else params.delete("url");
  history.replaceState(null, "", location.pathname + location.search + (params.size ? "#" + params : ""));
}

function openFile(file) {
  if (loading || !file) return;
  localFile = file;
  name = file.name;
  remote = null;
  updateAddress();
  load();
}

function openUrl(url) {
  if (loading) return;
  localFile = null;
  remote = url;
  updateAddress();
  name = new URL(url).pathname.split("/").pop() || "Schematic";
  load();
}

function closeFile() {
  if (loading) return;
  ready = false;
  localFile = remote = null;
  full.clear();
  viewer?.dispose();
  viewer = null;
  materials = null;
  byId("list").replaceChildren();
  byId("name").textContent = "";
  document.title = "MCodex · " + t.schematic;
  toggleMaterials(false);
  updateAddress();
  status(t.select);
}

async function load() {
  if (!localFile && !remote) return status(params.has("url") ? t.failed : t.select, params.has("url"));
  ready = false;
  loading = true;
  full?.prepare();
  setDownload();
  byId("open").disabled = true;
  byId("tools").hidden = true;
  materials = null;
  byId("list").replaceChildren();
  byId("count").textContent = "";
  toggleMaterials(preview && desktop.matches);
  status(t.loading);
  byId("name").textContent = name;
  document.title = name + " · MCodex";
  let objectUrl;
  let fetching = true;
  try {
    if (!viewer) {
      viewer = createViewer(scene, {
        full: !preview, light,
        onStatus({ phase, progress }) {
          if (phase === "building") status(t.building + (progress ? " " + Math.round(progress * 100) + "%" : ""));
          if (phase === "preview") byId("status").hidden = true;
        },
      });
    }
    const [, file] = await Promise.all([viewer.init(), localFile || fetchSchematic(remote)]);
    fetching = false;
    if (!file.size) throw new Error("Empty schematic");
    // TMCC can finish parsing after a failed WebGL initialization.
    await viewer.raw.initialized;
    const manager = viewer.raw.renderManager;
    if (!manager) throw new Error("Renderer initialization failed");
    if (!manager.getRenderer()) throw new Error(t.graphics);
    if (light && !preview) {
      // TMCC's pale lines need more contrast against our light canvas.
      const grid = viewer.raw.sceneManager.scene.getObjectByName("FloorGrid");
      grid?.material.uniforms.uColor.value.setHex(0xb0b6c2);
    }
    objectUrl = URL.createObjectURL(file);
    viewer.setViewMode("orbit");
    viewer.setGridVisible(!preview && byId("grid").checked);
    await viewer.load(objectUrl, name);
    const info = viewer.getInfo();
    if (!info?.blockCount) throw new Error("No blocks found");
    byId("size").textContent = info.size.join(" × ");
    byId("status").hidden = true;
    byId("tools").hidden = !preview;
    byId("hint").textContent = touch ? t.touch : t.mouse;
    byId("search").value = "";
    if (full) byId("count").dataset.total = info.blockCount.toLocaleString(lang) + " " + t.blocks.toLocaleLowerCase(lang);
    ready = true;
    if (preview) toggleMaterials(desktop.matches);
    else full.show(viewer, info, name);
  } catch (error) {
    failure(error);
    if (!fetching || !viewer?.raw) {
      viewer?.dispose();
      viewer = null;
    }
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    loading = false;
    byId("open").disabled = false;
  }
}

function showInventory(hit) {
  const wrapper = hit && viewer.raw.schematicManager.getFirstSchematic()?.schematicWrapper;
  const inventory = inventoryFor(hit, wrapper);
  byId("inventory").hidden = !inventory;
  const grid = byId("slots");
  grid.replaceChildren();
  if (!inventory) return false;
  const { slots, columns, kind, loot } = inventory;
  const occupied = slots.filter(Boolean).length;
  byId("container-name").textContent = getBlockDisplay(hit.id).name;
  byId("occupied").textContent = occupied + " / " + slots.length;
  grid.style.setProperty("--columns", columns);
  grid.dataset.kind = kind;
  const info = byId("stack-info");
  info.textContent = loot ? t.loot : occupied ? t.itemHint : t.empty;
  for (const [index, item] of slots.entries()) {
    const cell = document.createElement(item ? "button" : "span");
    grid.append(cell);
    if (!item) continue;
    const { name, iconUrl } = getBlockDisplay(item.id);
    const label = (item.name ? item.name + " (" + name + ")" : name) + " × " + item.count.toLocaleString(lang);
    cell.type = "button";
    cell.title = label;
    cell.setAttribute("aria-label", t.slot + " " + (index + 1) + ", " + label);
    cell.onpointerenter = cell.onfocus = cell.onclick = () => { info.textContent = label; };
    if (iconUrl?.startsWith("/viewer/assets/icons-")) {
      const icon = document.createElement("img");
      icon.alt = "";
      icon.src = iconUrl;
      cell.append(icon);
    } else {
      cell.append("?");
    }
    if (item.count > 1) {
      const count = document.createElement("b");
      count.textContent = item.count;
      cell.append(count);
    }
  }
  return true;
}

let start;
scene.onpointerdown = event => { start = event.target.tagName === "CANVAS" ? event : null; };
scene.onclick = event => {
  if (!ready || !start || document.pointerLockElement || event.target !== start.target ||
      Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 5) return;
  const hit = viewer.pick(event.clientX, event.clientY);
  if (full) full.inspect(hit);
  else if (showInventory(hit)) byId("container-popup").showModal();
};

byId("open").onclick = () => byId("file").click();
byId("file").onchange = event => {
  openFile(event.target.files[0]);
  event.target.value = "";
};
byId("retry").onclick = load;
byId("search").oninput = showMaterials;

if (preview) {
  const popup = byId("container-popup");
  byId("close-container").onclick = () => popup.close();
  popup.onclick = event => { if (event.target === popup) popup.close(); };
  byId("toggle").onclick = () => toggleMaterials(byId("materials").hidden);
  byId("hide").onclick = () => {
    toggleMaterials(false);
    byId("toggle").focus();
  };
  desktop.onchange = () => toggleMaterials(ready && desktop.matches);
  byId("reset").onclick = () => viewer.resetView();
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || popup.open) return;
    if (!desktop.matches && !byId("materials").hidden) byId("hide").click();
    else parent.postMessage("close-preview", location.origin);
  });
}
window.addEventListener("pagehide", event => {
  if (!event.persisted) viewer?.dispose();
});
load();
