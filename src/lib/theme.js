const device = window.matchMedia("(prefers-color-scheme: dark)");

export function getTheme() {
  const stored = localStorage.getItem("mcodexTheme");
  return stored === "dark" || stored === "light" ? stored : "system";
}

function applyTheme() {
  const theme = getTheme();
  document.documentElement.dataset.theme = theme === "system" ? (device.matches ? "dark" : "light") : theme;
}

export function setTheme(theme) {
  if (theme === "system") localStorage.removeItem("mcodexTheme");
  else localStorage.setItem("mcodexTheme", theme);
  applyTheme();
}

applyTheme();
device.addEventListener("change", applyTheme);
if (import.meta.hot) import.meta.hot.dispose(() => device.removeEventListener("change", applyTheme));
