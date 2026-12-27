import "../src/foundations/fonts.css";
import "../src/index.css";
import { registerTooltip } from "../src/components/tooltip/tooltip.js";
import { registerDialog } from "../src/components/dialog/dialog.js";
import { toast } from "../src/components/toast/toast.js";
import { refreshValues } from "./tokens.js";
import { highlight } from "./highlight.js";
import "./catalog.css";
import "./snippets.css";

registerTooltip();
registerDialog();

const PAGE_MODULES = import.meta.glob("./pages/*.js", { eager: true });
const GROUP_ORDER = ["Overview", "Foundations", "Controls", "Surfaces", "Feedback"];
const GROUP_PATH = { Foundations: "foundations", Controls: "components", Surfaces: "components", Feedback: "components" };
const pages = Object.entries(PAGE_MODULES)
  .map(([file, module]) => {
    const id = file.split("/").pop().replace(/\.js$/, "");
    const page = module.default;
    if (!page?.title || !page?.content) throw new Error(`Invalid catalog page: ${file}`);
    const route = page.group === "Overview" ? "/" : `/${GROUP_PATH[page.group] ?? "components"}/${id}`;
    return { ...page, id, route };
  })
  .sort(
    (a, b) =>
      GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) ||
      a.order - b.order ||
      a.title.localeCompare(b.title),
  );
const pagesByRoute = new Map(pages.map((page) => [page.route, page]));
const overviewPage = pages.find((page) => page.group === "Overview") ?? pages[0];

const root = document.documentElement;
const nav = document.getElementById("catalog-nav");
const pageRoot = document.getElementById("page-content");
const mainRegion = document.getElementById("main-content");
const menuButton = document.getElementById("menu-toggle");
const topbar = document.querySelector(".topbar");
const desktopQuery = window.matchMedia("(min-width: 961px)");
const skipLink = document.querySelector(".skip-link");
const themeButtons = [...document.querySelectorAll("[data-theme-option]")];
const state = {
  theme: new URLSearchParams(location.search).get("theme") === "light" ? "light" : "dark",
  menuOpen: false,
};

function syncUrl() {
  const url = new URL(location.href);
  url.searchParams.delete("variant");
  url.searchParams.set("theme", state.theme);
  history.replaceState(null, "", url);
}

function updateNestedScopes() {
  const nestedTheme = state.theme === "dark" ? "light" : "dark";
  for (const scope of document.querySelectorAll("[data-nested-scope]")) {
    scope.dataset.theme = nestedTheme;
    const note = scope.querySelector("[data-nested-note]");
    if (note) note.textContent = nestedTheme === "light" ? "Light scope inside a dark page." : "Dark scope inside a light page.";
  }
}

function applyTheme() {
  root.dataset.theme = state.theme;
  for (const button of themeButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.themeOption === state.theme));
  }
  updateNestedScopes();
  refreshValues(document);
  syncUrl();
}

function updateTopbarHeight() {
  root.style.setProperty("--catalog-topbar-height", `${topbar.getBoundingClientRect().height}px`);
}

function syncMenuState() {
  const locked = state.menuOpen && !desktopQuery.matches;
  mainRegion.inert = locked;
  if (skipLink) skipLink.inert = locked;
  root.style.overflowY = locked ? "hidden" : "";
}

function setMenu(open) {
  state.menuOpen = open;
  if (open) updateTopbarHeight();
  menuButton.setAttribute("aria-expanded", String(open));
  root.dataset.menuOpen = String(open);
  syncMenuState();
}

function buildNav() {
  const overview = pages.find((page) => page.group === "Overview");
  const links = overview ? [`<a class="nav-link" data-route="/" href="#/">${overview.title}</a>`] : [];
  for (const group of ["Foundations", "Controls", "Surfaces", "Feedback"]) {
    const items = pages.filter((page) => page.group === group);
    if (items.length === 0) continue;
    links.push(
      `<div class="nav-group"><p class="nav-heading">${group}</p>${items
        .map((page) => `<a class="nav-link" data-route="${page.route}" href="#${page.route}">${page.title}</a>`)
        .join("")}</div>`,
    );
  }
  nav.innerHTML = `<nav class="nav" aria-label="Catalog">${links.join("")}</nav>`;
}

function setActiveNav(route) {
  for (const link of nav.querySelectorAll("a[data-route]")) {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function currentRoute() {
  const hash = location.hash;
  if (!hash || hash === "#") return "/";
  if (!hash.startsWith("#/")) return null;
  return hash.slice(1) || "/";
}

function enhanceSnippets() {
  for (const snippet of pageRoot.querySelectorAll(".snippet")) {
    const block = document.createElement("div");
    block.className = "snippet-block";
    const actions = document.createElement("div");
    actions.className = "snippet-actions";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ambar-button";
    button.dataset.variant = "secondary";
    button.dataset.size = "sm";
    button.dataset.copySnippet = "";
    button.textContent = "Copy";
    const snippetLabel = snippet.dataset.label ?? "snippet";
    const example = /^.+?\s+(import example|HTML example)$/.exec(snippetLabel)?.[1];
    button.setAttribute("aria-label", `Copy ${example ?? snippetLabel}`);
    const status = document.createElement("span");
    status.className = "copy-status";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.dataset.copyStatus = "";
    actions.append(button, status);
    const code = snippet.querySelector("code");
    if (code) code.innerHTML = highlight(code.textContent ?? "");
    snippet.replaceWith(block);
    block.append(snippet, actions);
  }
}

function hydratePage() {
  for (const input of pageRoot.querySelectorAll("[data-indeterminate]")) {
    if ("indeterminate" in input) input.indeterminate = true;
  }
  enhanceSnippets();
  updateNestedScopes();
  refreshValues(document);
}

let renderedRoute = null;
function renderRoute({ focus = true, scroll = true } = {}) {
  const route = currentRoute() ?? "/";
  const page = pagesByRoute.get(route) ?? overviewPage;
  renderedRoute = page.route;
  const content = typeof page.content === "function" ? page.content({ pages, page }) : page.content;
  const kicker = page.group === page.title ? "" : `<p class="page-kicker">${page.group}</p>`;
  pageRoot.innerHTML = `<article class="page">
    <header class="page-header">
      ${kicker}
      <h1 class="page-title" tabindex="-1">${page.title}</h1>
      <p class="page-summary">${page.summary}</p>
    </header>
    ${content}
  </article>`;
  document.title = `${page.title} — Ambar`;
  setActiveNav(page.route);
  setMenu(false);
  hydratePage();
  if (focus) pageRoot.querySelector("h1")?.focus({ preventScroll: true });
  if (scroll) window.scrollTo(0, 0);
}

buildNav();
setMenu(false);

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    const next = button.dataset.themeOption;
    if (next !== "dark" && next !== "light") return;
    state.theme = next;
    applyTheme();
  });
}

menuButton.addEventListener("click", () => setMenu(!state.menuOpen));
nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.querySelector(".brand")?.addEventListener("click", () => setMenu(false));
document.addEventListener("pointerdown", (event) => {
  if (!state.menuOpen || event.target.closest("#catalog-nav, #menu-toggle")) return;
  setMenu(false);
});
desktopQuery.addEventListener("change", (event) => {
  if (event.matches) setMenu(false);
});
updateTopbarHeight();
window.addEventListener("resize", updateTopbarHeight);
if ("ResizeObserver" in window) new ResizeObserver(updateTopbarHeight).observe(topbar);

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || !state.menuOpen) return;
    if (document.querySelector("dialog[open]")) return;
    setMenu(false);
    menuButton.focus();
  },
  true,
);

skipLink?.addEventListener("click", (event) => {
  event.preventDefault();
  if (state.menuOpen) setMenu(false);
  mainRegion.focus();
});

pageRoot.addEventListener("click", async (event) => {
  const link = event.target.closest('a[href^="#/"]');
  if (
    link &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    link.getAttribute("href").slice(1) === currentRoute()
  ) {
    event.preventDefault();
    return;
  }
  const clear = event.target.closest("[data-demo-clear]");
  if (clear) {
    const input = document.getElementById(clear.dataset.demoClear);
    if (input instanceof HTMLInputElement) {
      input.value = "";
      input.focus();
    }
    return;
  }
  const deleteButton = event.target.closest("[data-demo-delete]");
  if (deleteButton) {
    const status = document.getElementById(deleteButton.dataset.demoDelete);
    if (status) {
      const count = Number(status.dataset.count ?? 0) + 1;
      status.dataset.count = String(count);
      status.textContent = `${count} ${count === 1 ? "delete" : "deletes"}`;
    }
    return;
  }
  const passwordToggle = event.target.closest("[data-demo-password]");
  if (passwordToggle) {
    const input = document.getElementById(passwordToggle.dataset.demoPassword);
    if (!(input instanceof HTMLInputElement)) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    passwordToggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    for (const icon of passwordToggle.querySelectorAll("[data-password-icon]")) {
      icon.style.display = icon.dataset.passwordIcon === (show ? "hide" : "show") ? "" : "none";
    }
    return;
  }
  const toastButton = event.target.closest("[data-demo-toast]");
  if (toastButton) {
    const { demoToast, toastTitle, toastMessage, toastAction } = toastButton.dataset;
    const options = {};
    if (demoToast === "success" || demoToast === "danger") options.variant = demoToast;
    if (toastTitle) options.title = toastTitle;
    if (toastAction) {
      options.action = {
        label: toastAction,
        onClick: () => {
          const status = document.getElementById("toast-demo-status");
          if (status) status.textContent = `${toastAction} clicked.`;
        },
      };
    }
    toast(toastMessage ?? "", options);
    return;
  }
  const button = event.target.closest("[data-copy-snippet]");
  if (!button) return;
  const block = button.closest(".snippet-block");
  const snippet = block?.querySelector(".snippet");
  const status = block?.querySelector(".copy-status");
  if (!snippet || !status) return;
  const text = snippet.querySelector("code")?.textContent ?? snippet.textContent ?? "";
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
      throw new Error("Clipboard unavailable");
    }
    await navigator.clipboard.writeText(text);
    status.textContent = "Copied to clipboard.";
  } catch {
    status.textContent = "Clipboard unavailable. Select the snippet to copy.";
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(snippet);
    selection.removeAllRanges();
    selection.addRange(range);
  }
});

window.addEventListener("hashchange", () => {
  if ((currentRoute() ?? "/") === renderedRoute) return;
  renderRoute({ focus: true, scroll: true });
});

applyTheme();
renderRoute({ focus: false, scroll: false });
