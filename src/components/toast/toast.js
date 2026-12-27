// Toast: stacked notices in one shared region with paused timers and modal dialog support.
const REGISTRY = Symbol.for("@gemakit/ambar.toast");
const SVG_NS = "http://www.w3.org/2000/svg";
const MAX_VISIBLE = 3;
const DEFAULT_DURATION = 5000;
const FALLBACK_EXIT_MS = 160;
const LIVE_CLEAR_MS = 1000;

function topModal(doc) {
  const dialogs = doc.querySelectorAll("dialog[open]");
  for (let index = dialogs.length - 1; index >= 0; index -= 1) {
    const dialog = dialogs[index];
    let modal = true;
    try {
      modal = dialog.matches(":modal");
    } catch {
      modal = true;
    }
    if (modal) return dialog;
  }
  return null;
}

function createSvg(doc, shape) {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ambar-icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("xmlns", SVG_NS);
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "24");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const add = (tag, attributes) => {
    const node = doc.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    svg.append(node);
  };
  if (shape === "x") {
    add("path", { d: "M18 6 6 18" });
    add("path", { d: "m6 6 12 12" });
  } else {
    add("circle", { cx: "12", cy: "12", r: "10" });
    if (shape === "success") {
      add("path", { d: "m16 9-5.5 5.5L8 12" });
    } else {
      add("line", { x1: "12", x2: "12", y1: "8", y2: "12" });
      add("line", { x1: "12", x2: "12.01", y1: "16", y2: "16" });
    }
  }
  return svg;
}

function createLive(doc, channel) {
  const live = doc.createElement("div");
  live.className = "ambar-toast-region__live";
  live.setAttribute("aria-live", channel);
  live.setAttribute("aria-atomic", "true");
  return live;
}

function createRegion(doc) {
  const region = doc.createElement("div");
  region.className = "ambar-toast-region";
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "Notifications");
  region.tabIndex = -1;
  region.append(createLive(doc, "polite"), createLive(doc, "assertive"));
  return region;
}

function startObserver(state) {
  if (state.observer || typeof MutationObserver === "undefined") return;
  const root = state.doc.documentElement;
  if (!root) return;
  state.observer = new MutationObserver(() => {
    if (state.records.length > 0 && !state.region.isConnected) state.place();
  });
  state.observer.observe(root, { childList: true, subtree: true });
}

function stopObserver(state) {
  if (!state.observer) return;
  state.observer.disconnect();
  state.observer = null;
}

function announce(state, variant, text, record) {
  if (!text) return;
  const channel = variant === "danger" ? "assertive" : "polite";
  const live = channel === "assertive" ? state.assertive : state.polite;
  const id = ++state.announceIds[channel];
  setTimeout(() => {
    if (record.closed) return;
    live.textContent = text;
    setTimeout(() => {
      if (state.announceIds[channel] === id) live.textContent = "";
    }, LIVE_CLEAR_MS);
  }, 0);
}

function pauseTimer(record) {
  if (!record.timer) return;
  clearTimeout(record.timer);
  record.timer = 0;
  record.remaining = Math.max(0, record.remaining - (Date.now() - record.startedAt));
}

function startTimer(record) {
  if (!record.auto || record.closed || record.timer) return;
  const { doc } = record.state;
  if (doc.visibilityState === "hidden" || record.hovered || record.focused) return;
  if (record.remaining <= 0) {
    dismiss(record.state, record, false);
    return;
  }
  record.startedAt = Date.now();
  record.timer = setTimeout(() => {
    record.timer = 0;
    record.remaining = 0;
    dismiss(record.state, record, false);
  }, record.remaining);
}

function focusFallback(state, closing) {
  const { doc, region } = state;
  for (const record of state.records) {
    if (record.closed || !record.el.isConnected) continue;
    const target = record.el.querySelector(".ambar-toast__close, .ambar-toast__action, button, [href], input, select, textarea");
    if (target && typeof target.focus === "function") {
      target.focus({ preventScroll: true });
      if (doc.activeElement !== doc.body) return;
    }
  }
  const previous = closing.previousFocus;
  if (
    previous &&
    previous !== doc.body &&
    previous !== doc.documentElement &&
    previous.isConnected &&
    !closing.el.contains(previous) &&
    typeof previous.focus === "function"
  ) {
    previous.focus({ preventScroll: true });
    if (doc.activeElement !== doc.body) return;
  }
  const dialog = region.closest("dialog");
  if (dialog) {
    const target = dialog.querySelector(
      ".ambar-toast__close, .ambar-toast__action, button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
    );
    if (target && typeof target.focus === "function") {
      target.focus({ preventScroll: true });
      if (doc.activeElement !== doc.body) return;
    }
    if (typeof dialog.focus === "function") {
      dialog.focus({ preventScroll: true });
      if (doc.activeElement !== doc.body) return;
    }
  }
  region.focus({ preventScroll: true });
}

function dismiss(state, record, immediate) {
  if (record.closed) return;
  record.closed = true;
  pauseTimer(record);
  const index = state.records.indexOf(record);
  if (index !== -1) state.records.splice(index, 1);
  if (state.records.length === 0) stopObserver(state);
  const active = state.doc.activeElement;
  if (active && record.el.contains(active)) focusFallback(state, record);
  if (immediate) {
    record.el.remove();
    return;
  }
  record.el.dataset.state = "closing";
  let delay = FALLBACK_EXIT_MS;
  try {
    const first = (getComputedStyle(record.el).animationDuration || "").split(",")[0].trim();
    if (first.endsWith("ms")) delay = parseFloat(first);
    else if (first.endsWith("s")) delay = parseFloat(first) * 1000;
  } catch {
    delay = FALLBACK_EXIT_MS;
  }
  if (!Number.isFinite(delay) || delay < 0) delay = FALLBACK_EXIT_MS;
  if (delay === 0) record.el.remove();
  else setTimeout(() => record.el.remove(), delay);
}

function addToast(state, message, options) {
  const { doc, region } = state;
  const settings = options && typeof options === "object" ? options : {};
  const variant = settings.variant === "success" || settings.variant === "danger" ? settings.variant : "neutral";
  const action =
    settings.action && typeof settings.action.label === "string" && settings.action.label !== "" ? settings.action : null;
  const closeLabel = typeof settings.closeLabel === "string" && settings.closeLabel !== "" ? settings.closeLabel : "Close";
  const duration =
    typeof settings.duration === "number" && Number.isFinite(settings.duration) && settings.duration > 0
      ? settings.duration
      : DEFAULT_DURATION;
  if (typeof settings.regionLabel === "string" && settings.regionLabel !== "") {
    region.setAttribute("aria-label", settings.regionLabel);
  }
  state.place();
  if (state.records.length >= MAX_VISIBLE) {
    const evict = state.records.find((record) => record.auto);
    if (evict) dismiss(state, evict, true);
  }

  const el = doc.createElement("div");
  el.className = "ambar-toast";
  if (variant !== "neutral") el.dataset.variant = variant;
  region.append(el);

  if (variant !== "neutral") {
    const icon = doc.createElement("span");
    icon.className = "ambar-toast__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.append(createSvg(doc, variant === "success" ? "success" : "danger"));
    el.append(icon);
  }
  const content = doc.createElement("div");
  content.className = "ambar-toast__content";
  const titleText = settings.title == null ? "" : String(settings.title);
  if (titleText !== "") {
    const title = doc.createElement("p");
    title.className = "ambar-toast__title";
    title.textContent = titleText;
    content.append(title);
  }
  const messageText = message == null ? "" : String(message);
  if (messageText !== "") {
    const text = doc.createElement("p");
    text.className = "ambar-toast__message";
    text.textContent = messageText;
    content.append(text);
  }
  const record = {
    state,
    el,
    auto: variant !== "danger" && !action,
    closed: false,
    hovered: false,
    focused: false,
    timer: 0,
    startedAt: 0,
    remaining: 0,
    previousFocus: doc.activeElement instanceof HTMLElement ? doc.activeElement : null,
    close: null,
  };
  record.close = () => dismiss(state, record, false);
  if (action) {
    const actions = doc.createElement("div");
    actions.className = "ambar-toast__actions";
    const button = doc.createElement("button");
    button.type = "button";
    button.className = "ambar-button ambar-toast__action";
    button.dataset.variant = "secondary";
    button.dataset.size = "sm";
    button.textContent = action.label;
    button.addEventListener("click", () => {
      try {
        if (typeof action.onClick === "function") action.onClick();
      } finally {
        dismiss(state, record, false);
      }
    });
    actions.append(button);
    content.append(actions);
  }
  el.append(content);

  const close = doc.createElement("button");
  close.type = "button";
  close.className = "ambar-button ambar-toast__close";
  close.dataset.variant = "ghost";
  close.dataset.size = "sm";
  close.dataset.iconOnly = "";
  close.setAttribute("aria-label", closeLabel);
  close.append(createSvg(doc, "x"));
  close.addEventListener("click", () => dismiss(state, record, false));
  el.append(close);

  state.records.push(record);
  if (state.records.length === 1) startObserver(state);
  announce(state, variant, [titleText, messageText].filter(Boolean).join(" "), record);
  if (record.auto) {
    record.remaining = duration;
    startTimer(record);
  }
  el.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    record.hovered = true;
    pauseTimer(record);
  });
  el.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    record.hovered = false;
    startTimer(record);
  });
  el.addEventListener("focusin", () => {
    record.focused = true;
    pauseTimer(record);
  });
  el.addEventListener("focusout", (event) => {
    if (el.contains(event.relatedTarget)) return;
    record.focused = false;
    startTimer(record);
  });
  return record.close;
}

function createState(doc) {
  const region = doc.querySelector(".ambar-toast-region") ?? createRegion(doc);
  let polite = region.querySelector('.ambar-toast-region__live[aria-live="polite"]');
  if (!polite) {
    polite = createLive(doc, "polite");
    region.prepend(polite);
  }
  let assertive = region.querySelector('.ambar-toast-region__live[aria-live="assertive"]');
  if (!assertive) {
    assertive = createLive(doc, "assertive");
    polite.after(assertive);
  }
  const state = {
    doc,
    region,
    polite,
    assertive,
    records: [],
    announceIds: { polite: 0, assertive: 0 },
    observer: null,
    place() {
      const host = topModal(doc) ?? doc.body ?? doc.documentElement;
      if (!host || region.parentNode === host) return;
      polite.textContent = "";
      assertive.textContent = "";
      host.append(region);
    },
    add(message, options) {
      return addToast(state, message, options);
    },
  };
  state.place();
  const syncDialog = () => state.place();
  doc.addEventListener("toggle", syncDialog, true);
  doc.addEventListener("close", syncDialog, true);
  doc.addEventListener("visibilitychange", () => {
    for (const record of state.records) {
      if (doc.visibilityState === "hidden") pauseTimer(record);
      else startTimer(record);
    }
  });
  return state;
}

function getState(doc) {
  const existing = globalThis[REGISTRY];
  if (existing && existing.doc === doc) return existing;
  const state = createState(doc);
  globalThis[REGISTRY] = state;
  return state;
}

export function toast(message, options = {}) {
  if (typeof document === "undefined" || typeof window === "undefined") return () => {};
  return getState(document).add(message, options);
}
