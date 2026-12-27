import "../src/foundations/fonts.css";
import "../src/index.css";
import { registerTooltip } from "../src/components/tooltip/tooltip.js";
import { registerDialog } from "../src/components/dialog/dialog.js";
import "./catalog.css";

registerTooltip();
registerDialog();

const THEMES = ["dark", "light"];
const params = new URLSearchParams(location.search);
const state = {
  theme: THEMES.includes(params.get("theme")) ? params.get("theme") : "dark",
};

const root = document.documentElement;
const themeButtons = [...document.querySelectorAll("[data-theme-option]")];
const nestedScope = document.getElementById("nested-scope");
const nestedNote = document.getElementById("nested-note");
const colorTokens = [...document.querySelectorAll("[data-color-token]")];

const indeterminate = document.getElementById("cb-indeterminate");
if (indeterminate) indeterminate.indeterminate = true;

const probe = document.createElement("span");
probe.setAttribute("aria-hidden", "true");
probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
document.body.append(probe);

function hexFromToken(token) {
  probe.style.color = `var(${token})`;
  const rgb = getComputedStyle(probe).color;
  const parts = rgb.match(/\d+(\.\d+)?/g);
  if (!parts || parts.length < 3) return rgb;
  return `#${parts.slice(0, 3).map((value) => Math.round(Number(value)).toString(16).padStart(2, "0")).join("")}`;
}

function syncUrl() {
  const url = new URL(location.href);
  url.searchParams.delete("variant");
  url.searchParams.set("theme", state.theme);
  history.replaceState(null, "", url);
}

function apply() {
  root.dataset.theme = state.theme;
  for (const button of themeButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.themeOption === state.theme));
  }
  const nestedTheme = state.theme === "dark" ? "light" : "dark";
  nestedScope.dataset.theme = nestedTheme;
  nestedNote.textContent = nestedTheme === "light" ? "Light scope inside a dark page." : "Dark scope inside a light page.";
  for (const node of colorTokens) {
    node.textContent = hexFromToken(node.dataset.colorToken);
  }
  syncUrl();
}

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    state.theme = button.dataset.themeOption;
    apply();
  });
}

apply();
