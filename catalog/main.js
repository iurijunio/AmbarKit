import "../src/foundations/fonts.css";
import "../src/index.css";
import { registerTooltip } from "../src/components/tooltip/tooltip.js";
import { registerDialog } from "../src/components/dialog/dialog.js";
import { toast } from "../src/components/toast/toast.js";
import { refreshValues } from "./tokens.js";
import { highlight } from "./highlight.js";
import { icon } from "./icon.js";
import { CATEGORIES, CATEGORY_DETAILS_NAME, OVERVIEW_GROUP, categoryPath } from "./categories.js";
import chevronIcon from "lucide-static/icons/chevron-right.svg?raw";
import "./catalog.css";
import "./navigation.css";
import "./snippets.css";

registerTooltip();
registerDialog();

const PAGE_MODULES = import.meta.glob("./pages/*.js", { eager: true });
const pages = Object.entries(PAGE_MODULES)
  .map(([file, module]) => {
    const id = file.split("/").pop().replace(/\.js$/, "");
    const page = module.default;
    if (!page?.title || !page?.content) throw new Error(`Invalid catalog page: ${file}`);
    if (page.group !== OVERVIEW_GROUP && !CATEGORIES.includes(page.group)) {
      throw new Error(`Unknown catalog category "${page.group}" in ${file}`);
    }
    const route = page.group === OVERVIEW_GROUP ? "/" : `/${categoryPath(page.group)}/${id}`;
    return { ...page, id, route };
  })
  .sort((a, b) => {
    const rank = (group) => (group === OVERVIEW_GROUP ? -1 : CATEGORIES.indexOf(group));
    return rank(a.group) - rank(b.group) || a.order - b.order || a.title.localeCompare(b.title);
  });
const pagesByRoute = new Map(pages.map((page) => [page.route, page]));
const overviewPage = pages.find((page) => page.group === "Overview") ?? pages[0];

const root = document.documentElement;
const nav = document.getElementById("catalog-nav");
const navContent = document.getElementById("menu-content");
const pageRoot = document.getElementById("page-content");
const mainRegion = document.getElementById("main-content");
const footer = document.querySelector(".footer");
const menuButton = document.getElementById("menu-toggle");
const menuClose = document.getElementById("menu-close");
const topbar = document.querySelector(".topbar");
const desktopQuery = window.matchMedia("(min-width: 961px)");
const skipLink = document.querySelector(".skip-link");
const themeToggle = document.getElementById("theme-toggle");
const state = {
  theme: new URLSearchParams(location.search).get("theme") === "light" ? "light" : "dark",
  menuOpen: false,
};

let themeAnimationTimer;
function stopThemeAnimation() {
  clearTimeout(themeAnimationTimer);
  delete root.dataset.themeAnimating;
}
function animateThemeToggle() {
  clearTimeout(themeAnimationTimer);
  root.dataset.themeAnimating = "true";
  themeAnimationTimer = setTimeout(() => delete root.dataset.themeAnimating, 160);
}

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

function applyTheme({ sync = true } = {}) {
  root.dataset.theme = state.theme;
  if (themeToggle) themeToggle.checked = state.theme === "dark";
  updateNestedScopes();
  refreshValues(document);
  if (sync) syncUrl();
}

function updateTopbarHeight() {
  root.style.setProperty("--catalog-topbar-height", `${topbar.getBoundingClientRect().height}px`);
}

function syncMenuState() {
  const locked = state.menuOpen && !desktopQuery.matches;
  topbar.inert = locked;
  mainRegion.inert = locked;
  footer.inert = locked;
  if (skipLink) skipLink.inert = locked;
  nav.inert = !state.menuOpen && !desktopQuery.matches;
  root.style.overflowY = locked ? "hidden" : "";
}

let menuAnimationTimer;
function stopMenuAnimation() {
  clearTimeout(menuAnimationTimer);
  delete root.dataset.menuAnimating;
}

function setMenu(open, { returnFocus = false, animate = true } = {}) {
  const wasOpen = state.menuOpen;
  const mobile = !desktopQuery.matches;
  if (animate && mobile && wasOpen !== open) {
    clearTimeout(menuAnimationTimer);
    root.dataset.menuAnimating = "true";
    menuAnimationTimer = setTimeout(() => delete root.dataset.menuAnimating, 220);
  } else if (!animate || !mobile) {
    stopMenuAnimation();
  }
  state.menuOpen = open;
  if (open) updateTopbarHeight();
  menuButton.setAttribute("aria-expanded", String(open));
  root.dataset.menuOpen = String(open);
  syncMenuState();
  if (open && mobile) menuClose.focus();
  else if (!open && returnFocus && wasOpen) (mobile ? menuButton : pageRoot.querySelector("h1"))?.focus({ preventScroll: true });
}

function buildNav() {
  const overview = pages.find((page) => page.group === OVERVIEW_GROUP);
  const links = overview ? [`<a class="nav-link" data-route="/" href="#/">${overview.title}</a>`] : [];
  for (const category of CATEGORIES) {
    const items = pages.filter((page) => page.group === category);
    if (items.length === 0) continue;
    links.push(
      `<details class="nav-group" name="${CATEGORY_DETAILS_NAME}" data-category="${category}">
        <summary class="nav-summary">
          <span class="nav-summary__label">${category}</span>
          <span class="nav-summary__current">Current</span>
          <span class="nav-summary__count">${items.length}</span>
          ${icon(chevronIcon)}
        </summary>
        <div class="nav-items">${items
          .map((page) => `<a class="nav-link" data-route="${page.route}" href="#${page.route}">${page.title}</a>`)
          .join("")}</div>
      </details>`,
    );
  }
  navContent.innerHTML = `<nav class="nav" aria-label="Catalog">${links.join("")}</nav>`;
}

function setActiveNav(route) {
  const active = pagesByRoute.get(route);
  const activeCategory = active && active.group !== OVERVIEW_GROUP ? active.group : null;
  for (const link of nav.querySelectorAll("a[data-route]")) {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  for (const group of nav.querySelectorAll("details.nav-group")) {
    const current = group.dataset.category === activeCategory;
    group.open = current;
    group.dataset.current = String(current);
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

themeToggle.addEventListener("change", () => {
  animateThemeToggle();
  state.theme = themeToggle.checked ? "dark" : "light";
  applyTheme();
});

menuButton.addEventListener("click", () => setMenu(!state.menuOpen));
menuClose.addEventListener("click", () => setMenu(false, { returnFocus: true }));
nav.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;
  setMenu(false);
  if (link.getAttribute("href") === `#${currentRoute()}`) {
    pageRoot.querySelector("h1")?.focus({ preventScroll: true });
  }
});
desktopQuery.addEventListener("change", (event) => {
  if (event.matches) setMenu(false, { returnFocus: true });
  else syncMenuState();
});
updateTopbarHeight();
window.addEventListener("resize", updateTopbarHeight);
if ("ResizeObserver" in window) new ResizeObserver(updateTopbarHeight).observe(topbar);

document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || !state.menuOpen) return;
    if (document.querySelector("dialog[open]")) return;
    setMenu(false, { returnFocus: true });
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

window.addEventListener("popstate", () => {
  const theme = new URLSearchParams(location.search).get("theme") === "light" ? "light" : "dark";
  if (theme !== state.theme) {
    stopThemeAnimation();
    state.theme = theme;
    applyTheme({ sync: false });
  }
  if ((currentRoute() ?? "/") !== renderedRoute) renderRoute({ focus: true, scroll: true });
});

stopThemeAnimation();
applyTheme();
renderRoute({ focus: false, scroll: false });
