import { capturePng } from "./capture.js";
import markup from "./full.html?raw";
import { schematicUrl } from "./files.js";
import "./full.css";

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function title(element, value) {
  element.title = value;
  element.setAttribute("aria-label", value);
}

function rows(list, entries) {
  list.replaceChildren();
  for (const [key, value] of entries) {
    const label = document.createElement("dt");
    label.textContent = key;
    const text = document.createElement("dd");
    text.textContent = text.title = value;
    list.append(label, text);
  }
}

function download({ blob, filename }) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function setupFullViewer({ byId: $, t, lang, openFile, openUrl, closeFile, toggleMaterials }) {
  const body = document.body;
  const compact = matchMedia("(max-width: 1023px)");
  const touch = matchMedia("(pointer: coarse)");
  const scene = $("scene");
  const modes = ["orbit", "plan", "explore"];
  let viewer;
  let filename;
  let detachMode, detachSpeed, timer;

  body.classList.add("full");
  document.querySelector("main").insertAdjacentHTML("beforeend", markup);
  $("viewport").append($("advanced"));
  $("materials").append($("upload"));
  $("materials").querySelector("h2").prepend(icon("layers"));
  $("hide").replaceChildren(icon("panel"));
  $("status").append($("load-url"));
  $("about").append(document.querySelector(".links").cloneNode(true), document.querySelector("footer small").cloneNode(true));
  document.querySelectorAll("[data-icon]").forEach(el => el.prepend(icon(el.dataset.icon)));
  document.querySelectorAll("[data-title]").forEach(el => title(el, t[el.dataset.title]));
  $("url").placeholder = t.url;
  title($("url"), t.url);
  title($("slice"), t.layers);
  $("choose").onclick = $("upload").onclick = () => $("file").click();
  $("unload").onclick = closeFile;
  $("credits").onclick = () => $("about").showModal();
  $("done").onclick = () => $("about").close();
  $("load-url").onsubmit = event => {
    event.preventDefault();
    const url = schematicUrl($("url").value);
    if (!url) return notify(t.invalid);
    openUrl(url);
  };
  window.addEventListener("dragover", event => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    body.classList.add("dropping");
  });
  window.addEventListener("dragleave", event => {
    if (!event.relatedTarget) body.classList.remove("dropping");
  });
  window.addEventListener("drop", event => {
    event.preventDefault();
    body.classList.remove("dropping");
    openFile(event.dataTransfer.files[0]);
  });

  function notify(message) {
    clearTimeout(timer);
    $("notice").textContent = message;
    $("notice").hidden = false;
    timer = setTimeout(() => { $("notice").hidden = true; }, 4000);
  }

  // Desktop panels collapse independently. Narrow screens use one bottom sheet.
  function panels(left, right, section = "") {
    toggleMaterials(left);
    $("details").hidden = !right;
    $("restore-left").hidden = compact.matches || left;
    $("restore-right").hidden = compact.matches || right;
    $("shade").hidden = !compact.matches || !(left || right);
    $("picked").hidden = right || !$("picked").textContent;
    $("details").querySelectorAll("section").forEach(el => { el.hidden = !!section && section !== el.id; });
    if (section) $("details").querySelector(".scroll").scrollTop = 0;
    $("tabs").querySelectorAll("button").forEach(el => {
      el.setAttribute("aria-expanded", String(el.dataset.panel === (left ? "materials" : section)));
    });
    const expanded = !left && !right && (!compact.matches || $("tabs").hidden);
    $("expand").setAttribute("aria-pressed", String(expanded));
    title($("expand"), expanded ? t.restore : t.expand);
    $("expand").replaceChildren(icon(expanded ? "shrink" : "expand"));
  }
  function layout() {
    $("tabs").hidden = !compact.matches;
    panels(!compact.matches, !compact.matches);
  }
  compact.onchange = () => { if (viewer) layout(); };
  $("hide").onclick = () => panels(false, !$("details").hidden);
  $("hide-right").onclick = () => panels(!$("materials").hidden, false);
  $("restore-left").onclick = () => panels(true, !$("details").hidden);
  $("restore-right").onclick = () => panels(!$("materials").hidden, true);
  $("shade").onclick = layout;
  for (const button of $("tabs").querySelectorAll("button")) {
    button.onclick = () => {
      if (button.getAttribute("aria-expanded") === "true") return layout();
      const key = button.dataset.panel;
      panels(key === "materials", key !== "materials", key);
    };
  }
  function navigation(show) {
    body.classList.toggle("navigation", show);
    $("navigation").setAttribute("aria-pressed", String(show));
  }
  $("navigation").onclick = () => navigation(!body.classList.contains("navigation"));
  $("expand").onclick = () => {
    if ($("expand").getAttribute("aria-pressed") === "true") return layout();
    navigation(false);
    $("tabs").hidden = true;
    panels(false, false);
  };

  function inspect(hit) {
    $("inspect-hint").hidden = !!hit;
    $("nbt").hidden = true;
    $("nbt").textContent = "";
    $("picked").textContent = hit?.state || hit?.id || "";
    $("picked").hidden = !hit || !$("details").hidden;
    if (!hit) {
      rows($("properties"), []);
      viewer?.highlightBlock(null);
      return;
    }
    if (hit.kind === "entity") viewer.highlightEntity(hit);
    else viewer.highlightBlock(hit.position);
    const { x, y, z } = hit.position;
    rows($("properties"), [
      [t.blockId, hit.id],
      [t.position, [x, y, z].map(v => +v.toFixed(2)).join(", ")],
      ...Object.entries(hit.properties || {}),
    ]);
    const data = hit.blockEntity || hit.nbt;
    if (data) {
      $("nbt").textContent = JSON.stringify(data, (_, v) => typeof v === "bigint" ? String(v) : v, 2);
      $("nbt").hidden = false;
    }
    $("details").querySelector(".scroll").scrollTop = 0;
  }
  let start;
  scene.onpointerdown = event => { start = event.target.tagName === "CANVAS" ? event : null; };
  scene.onclick = event => {
    if (!viewer || !start || document.pointerLockElement || event.target !== start.target ||
      Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 5) return;
    inspect(viewer.pick(event.clientX, event.clientY));
  };

  function camera(mode) {
    for (const button of $("camera").querySelectorAll("[data-mode]")) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    }
    $("flight").hidden = mode !== "explore" || !touch.matches;
    $("paused").hidden = true;
    $("hint").textContent = mode === "explore" ? t.fly : mode === "plan" ? t.pan : touch.matches ? t.touch : t.mouse;
  }
  for (const mode of modes) {
    const button = document.querySelector('[data-mode="' + mode + '"]');
    title(button, t[mode]);
    button.onclick = () => viewer.setViewMode(mode);
  }
  $("back").onclick = () => viewer.setViewMode("orbit");
  $("resume").onclick = () => viewer.lockPointer();
  document.addEventListener("pointerlockchange", () => {
    $("paused").hidden = !viewer?.pointerLock || viewer.viewMode !== "explore" || !!document.pointerLockElement;
  });
  $("grid").onchange = () => viewer.setGridVisible($("grid").checked);
  $("lock").disabled = !scene.requestPointerLock;
  $("lock").onchange = () => viewer.setPointerLock($("lock").checked);
  $("sensitivity").oninput = () => {
    viewer.setLookSensitivity($("sensitivity").valueAsNumber);
    $("sensitivity-value").value = viewer.lookSensitivity.toFixed(1);
  };
  function speed(value) {
    $("speed").value = value;
    $("speed-value").value = Math.round(value);
  }
  $("speed").oninput = () => viewer.setFlySpeed($("speed").valueAsNumber);
  setupFlight($, () => viewer);

  const height = $("height");
  function updateLayer() {
    const top = height.valueAsNumber;
    $("y").value = "Y " + top;
    $("up").disabled = top >= Number(height.max);
    $("down").disabled = top <= Number(height.min);
    inspect(null);
    viewer.setLayerView($("layers").hidden ? null : { top, single: $("single").checked })
      .catch(() => notify(t.layerError));
  }
  $("slice").onclick = () => {
    $("layers").hidden = !$("layers").hidden;
    $("slice").setAttribute("aria-expanded", String(!$("layers").hidden));
    updateLayer();
  };
  $("up").onclick = () => { height.stepUp(); updateLayer(); };
  $("down").onclick = () => { height.stepDown(); updateLayer(); };
  height.oninput = $("single").onchange = updateLayer;

  $("shot").onclick = async () => {
    $("shot").disabled = true;
    try {
      const blob = await capturePng(viewer, { transparent: $("transparent").checked });
      download({ blob, filename: filename.replace(/\.[^.]+$/, "") + ".png" });
    } catch {
      notify(t.exportError);
    } finally {
      $("shot").disabled = false;
    }
  };
  for (const button of $("formats").querySelectorAll("button")) {
    button.onclick = () => {
      try {
        download(viewer.exportAs(button.dataset.format));
      } catch {
        notify(t.exportError);
      }
    };
  }
  window.addEventListener("keydown", event => {
    if (!viewer || event.key !== "Escape" || $("about").open || document.pointerLockElement) return;
    if (!$("shade").hidden || $("expand").getAttribute("aria-pressed") === "true") layout();
    else if (!$("paused").hidden) viewer.setViewMode("orbit");
    else inspect(null);
  });

  function clear() {
    detachMode?.();
    detachSpeed?.();
    viewer = null;
    $("advanced").hidden = $("tabs").hidden = $("notice").hidden = true;
    panels(false, false);
    navigation(false);
    body.classList.remove("loaded", "preparing");
  }

  return {
    clear,
    prepare() {
      clear();
      // Frame the schematic at the final canvas size before revealing its controls.
      body.classList.add("preparing");
    },
    show(instance, info, name) {
      viewer = instance;
      filename = name;
      $("advanced").hidden = false;
      body.classList.replace("preparing", "loaded");
      rows($("metadata"), [
        [t.name, name], [t.size, info.size.join(" × ")],
        [t.blocks, info.blockCount.toLocaleString(lang)], [t.unique, info.uniqueBlocks.toLocaleString(lang)],
      ]);
      inspect(null);
      layout();
      $("layers").hidden = true;
      $("slice").setAttribute("aria-expanded", "false");
      $("single").checked = false;
      const range = viewer.layerRange;
      $("slice").disabled = !range;
      if (range) Object.assign(height, { min: range.min, max: range.max, value: range.max });
      detachMode = viewer.onViewModeChange(camera);
      detachSpeed = viewer.onFlySpeedChange(speed);
      camera(viewer.viewMode);
      viewer.setPointerLock($("lock").checked);
      $("sensitivity").oninput();
      viewer.setFlySpeed($("speed").valueAsNumber);
      speed(viewer.flySpeed);
    },
  };
}

function setupFlight($, current) {
  const stick = $("stick");
  stick.onpointerdown = event => {
    stick.setPointerCapture(event.pointerId);
    stick.onpointermove = move => {
      const rect = stick.getBoundingClientRect();
      const x = move.clientX - rect.left - rect.width / 2;
      const y = move.clientY - rect.top - rect.height / 2;
      const scale = Math.max(32, Math.hypot(x, y));
      stick.firstElementChild.style.transform = "translate(" + 32 * x / scale + "px," + 32 * y / scale + "px)";
      current()?.flyMove(-y / scale, x / scale);
    };
    stick.onpointermove(event);
  };
  stick.onlostpointercapture = () => {
    stick.onpointermove = null;
    stick.firstElementChild.style.transform = "";
    current()?.flyMove(0, 0);
  };
  for (const key of ["rise", "descend"]) {
    const button = $(key);
    button.onpointerdown = event => {
      button.setPointerCapture(event.pointerId);
      current()?.flyVertical(key === "rise" ? 1 : -1);
    };
    button.onlostpointercapture = () => current()?.flyVertical(0);
  }
}
