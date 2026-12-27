// Tooltip behavior: WCAG 1.4.13 hover/focus, dismissible with Esc, hoverable, persistent.
const REGISTRY = Symbol.for("@gemakit/ambar.tooltip");
const TRIGGER = "[data-tooltip]";
const TAP_TRIGGER = '[data-tooltip-trigger="tap"]';
const LONG_PRESS_MS = 500;
const MOVE_LIMIT = 10;

function register() {
  if (typeof document === "undefined" || typeof window === "undefined") return () => {};
  const doc = document;
  const states = new WeakMap();
  const byTooltip = new WeakMap();
  let activeTrigger = null;
  let focusedTrigger = null;
  let cancelGuard = false;
  let cancelTimer = 0;
  let hintSupport;
  let entry;
  let press = null;
  let swallowClick = false;

  const getState = (trigger) => {
    let state = states.get(trigger);
    if (!state) {
      state = {
        dismissed: false,
        open: false,
        tooltip: null,
        mode: null,
        observer: null,
        hover: false,
        focus: false,
        touch: false,
        popover: null,
        lengths: null,
      };
      states.set(trigger, state);
    }
    return state;
  };

  const findTooltip = (trigger) => {
    const ids = (trigger.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (ids.length === 0) return null;
    const scope = trigger.getRootNode();
    const lookup = scope && typeof scope.getElementById === "function" ? scope : trigger.ownerDocument;
    for (const id of ids) {
      const node = lookup.getElementById(id);
      if (node instanceof HTMLElement && node.getAttribute("role") === "tooltip" && node.hasAttribute("popover")) {
        return node;
      }
    }
    return null;
  };

  const popoverMode = (tooltip) => {
    if (typeof tooltip.showPopover !== "function" || !("popover" in HTMLElement.prototype)) return "none";
    if (hintSupport === undefined) {
      const probe = doc.createElement("div");
      probe.setAttribute("popover", "hint");
      hintSupport = probe.popover === "hint";
    }
    return hintSupport ? "hint" : "manual";
  };

  const isPopoverOpen = (tooltip) => {
    try {
      return tooltip.matches(":popover-open");
    } catch {
      return false;
    }
  };

  const readLengths = (element, tokens) => {
    const probe = doc.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;";
    element.append(probe);
    const lengths = {};
    for (const [key, token] of Object.entries(tokens)) {
      probe.style.width = `var(${token})`;
      lengths[key] = probe.getBoundingClientRect().width;
    }
    probe.remove();
    return lengths;
  };

  const positionTooltip = (trigger, tooltip, lengths) => {
    const { gap, margin, arrow } = lengths;
    const triggerRect = trigger.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    const viewportWidth = doc.documentElement.clientWidth || window.innerWidth;
    const viewportHeight = doc.documentElement.clientHeight || window.innerHeight;
    const belowTop = triggerRect.bottom + gap;
    let placement = "top";
    let top = triggerRect.top - tipRect.height - gap;
    if (top < margin) {
      const spaceAbove = triggerRect.top - gap - margin;
      const spaceBelow = viewportHeight - margin - belowTop;
      placement = spaceBelow > spaceAbove ? "bottom" : "top";
      top = placement === "bottom" ? belowTop : top;
    }
    top = Math.min(Math.max(top, margin), Math.max(margin, viewportHeight - tipRect.height - margin));
    let left = triggerRect.left + triggerRect.width / 2 - tipRect.width / 2;
    left = Math.min(Math.max(left, margin), Math.max(margin, viewportWidth - tipRect.width - margin));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.dataset.placement = placement;
    const center = triggerRect.left + triggerRect.width / 2;
    const arrowX = Math.min(Math.max(center - left, arrow / 2), Math.max(arrow / 2, tipRect.width - arrow / 2));
    tooltip.style.setProperty("--ambar-tooltip-arrow-x", `${arrowX}px`);
  };

  const watch = (trigger, state) => {
    if (typeof MutationObserver !== "function") return;
    const tooltip = state.tooltip;
    const observer = new MutationObserver(() => {
      if (!state.open) return;
      if (!trigger.isConnected || !tooltip.isConnected || findTooltip(trigger) !== tooltip) {
        state.hover = false;
        state.focus = false;
        state.dismissed = false;
        if (focusedTrigger === trigger) focusedTrigger = null;
        close(trigger, { skipHide: !tooltip.isConnected, suppressRestore: true });
      }
    });
    observer.observe(trigger.getRootNode(), { childList: true, subtree: true });
    state.observer = observer;
  };

  const close = (trigger, options = {}) => {
    const state = states.get(trigger);
    if (!state?.open) return;
    const { tooltip, mode } = state;
    const restorePopover = state.popover;
    state.open = false;
    state.touch = false;
    state.popover = null;
    state.tooltip = null;
    state.mode = null;
    state.lengths = null;
    state.observer?.disconnect();
    state.observer = null;
    let candidate = null;
    if (!options.dismiss && !options.suppressRestore && focusedTrigger && focusedTrigger !== trigger) {
      const focusedState = states.get(focusedTrigger);
      if (!focusedTrigger.isConnected) {
        focusedTrigger = null;
      } else if (doc.activeElement === focusedTrigger && focusedState?.focus && !focusedState.dismissed && !focusedState.open) {
        const focusedTooltip = findTooltip(focusedTrigger);
        if (focusedTooltip?.isConnected) candidate = { trigger: focusedTrigger, tooltip: focusedTooltip };
      }
    }
    const keepOpen = Boolean(candidate && tooltip && candidate.tooltip === tooltip);
    if (tooltip && !options.skipHide && !keepOpen) {
      try {
        if (mode === "none") tooltip.removeAttribute("data-open");
        else if (typeof tooltip.hidePopover === "function" && isPopoverOpen(tooltip)) tooltip.hidePopover();
      } catch {
        // The tooltip may already be detached.
      }
    }
    if (restorePopover !== null && tooltip?.isConnected) tooltip.setAttribute("popover", restorePopover);
    if (options.dismiss) state.dismissed = true;
    if (activeTrigger === trigger) activeTrigger = null;
    if (candidate) open(candidate.trigger, candidate.tooltip);
  };

  const settle = (trigger, state) => {
    if (!state) return;
    if (state.open && !state.hover && !state.focus && !state.touch) close(trigger);
    if (state.dismissed && !state.hover && !state.focus && !state.touch) state.dismissed = false;
  };

  const open = (trigger, tooltip, touch = false) => {
    const state = getState(trigger);
    if (state.dismissed || !tooltip.isConnected) return false;
    if (state.open && state.tooltip === tooltip) {
      if (touch) state.touch = true;
      return true;
    }
    if (activeTrigger && activeTrigger !== trigger) {
      const previousTooltip = states.get(activeTrigger)?.tooltip;
      close(activeTrigger, { suppressRestore: true, skipHide: previousTooltip === tooltip });
    }
    if (state.open) close(trigger, { suppressRestore: true });
    const nativeMode = popoverMode(tooltip);
    const mode = touch && nativeMode !== "none" ? "manual" : nativeMode;
    const previousPopover = tooltip.getAttribute("popover");
    try {
      if (mode === "none") {
        tooltip.setAttribute("data-open", "true");
      } else {
        if (mode === "manual" && previousPopover !== "manual") tooltip.setAttribute("popover", "manual");
        if (!isPopoverOpen(tooltip)) tooltip.showPopover();
      }
    } catch {
      return false;
    }
    state.open = true;
    state.tooltip = tooltip;
    state.mode = mode;
    state.touch = touch;
    state.popover = touch && mode === "manual" && previousPopover !== "manual" ? previousPopover : null;
    byTooltip.set(tooltip, trigger);
    activeTrigger = trigger;
    state.lengths = readLengths(tooltip, {
      gap: "--ambar-tooltip-gap",
      margin: "--ambar-tooltip-viewport-margin",
      arrow: "--ambar-tooltip-arrow-size",
    });
    positionTooltip(trigger, tooltip, state.lengths);
    watch(trigger, state);
    return true;
  };

  const resolvePath = (path) => {
    for (const node of path) {
      if (!(node instanceof Element)) continue;
      if (node.matches(TRIGGER)) return { trigger: node, tooltip: null };
      const owner = byTooltip.get(node);
      if (owner) return { trigger: owner, tooltip: node };
    }
    return { trigger: null, tooltip: null };
  };

  const onPointerOver = (event) => {
    const { trigger } = resolvePath(event.composedPath());
    if (!trigger) return;
    const state = getState(trigger);
    if (event.pointerType === "touch") {
      state.hover = false;
      settle(trigger, state);
      return;
    }
    state.hover = true;
    state.touch = false;
    if (state.dismissed) return;
    const tooltip = findTooltip(trigger);
    if (tooltip) open(trigger, tooltip);
  };

  const onPointerOut = (event) => {
    const related = event.relatedTarget;
    const { trigger } = resolvePath(event.composedPath());
    if (!trigger) return;
    const state = states.get(trigger);
    if (!state) return;
    const tooltip = state.tooltip ?? findTooltip(trigger);
    if (related && (trigger.contains(related) || tooltip?.contains(related))) return;
    state.hover = false;
    settle(trigger, state);
  };

  const onPointerCancel = (event) => {
    if (press?.pointerId === event.pointerId) clearPress();
    swallowClick = false;
    const { trigger } = resolvePath(event.composedPath());
    if (!trigger) return;
    const state = states.get(trigger);
    if (!state) return;
    state.hover = false;
    settle(trigger, state);
  };

  const onFocusIn = (event) => {
    const { trigger } = resolvePath(event.composedPath());
    if (activeTrigger) {
      const active = states.get(activeTrigger);
      if (active?.open && active.touch && trigger !== activeTrigger) close(activeTrigger);
    }
    if (!trigger) return;
    const state = getState(trigger);
    if (!trigger.matches(":focus-visible")) {
      if (focusedTrigger === trigger) focusedTrigger = null;
      state.focus = false;
      settle(trigger, state);
      return;
    }
    state.touch = false;
    state.focus = true;
    focusedTrigger = trigger;
    if (state.dismissed) return;
    const tooltip = findTooltip(trigger);
    if (tooltip) open(trigger, tooltip);
  };

  const onFocusOut = (event) => {
    const { trigger } = resolvePath(event.composedPath());
    if (!trigger) return;
    const state = states.get(trigger);
    if (!state) return;
    const related = event.relatedTarget;
    const tooltip = state.tooltip ?? findTooltip(trigger);
    if (related && (trigger.contains(related) || tooltip?.contains(related))) return;
    state.focus = false;
    if (focusedTrigger === trigger) focusedTrigger = null;
    settle(trigger, state);
  };

  const triggerInPath = (path) => path.find((node) => node instanceof Element && node.matches(TRIGGER)) ?? null;
  const clearPress = () => {
    if (press) clearTimeout(press.timer);
    press = null;
  };
  const onPointerDown = (event) => {
    swallowClick = false;
    const trigger = triggerInPath(event.composedPath());
    const activeState = activeTrigger ? states.get(activeTrigger) : null;
    const onTooltip = activeState?.open && activeState.touch && activeState.tooltip?.contains(event.target);
    if (activeState?.open && activeState.touch && !onTooltip && trigger !== activeTrigger) close(activeTrigger);
    if (event.pointerType !== "touch") return;
    clearPress();
    if (!trigger) return;
    const tooltip = findTooltip(trigger);
    if (!tooltip) return;
    const current = { trigger, tooltip, pointerId: event.pointerId, x: event.clientX, y: event.clientY, timer: 0, opened: false };
    press = current;
    current.timer = setTimeout(() => {
      if (press !== current) return;
      current.timer = 0;
      current.opened = open(trigger, tooltip, true);
      if (current.opened) swallowClick = true;
    }, LONG_PRESS_MS);
  };
  const onPointerMove = (event) => {
    if (press && event.pointerId === press.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > MOVE_LIMIT) {
      clearPress();
    }
  };
  const onPointerUp = (event) => {
    if (!press || event.pointerId !== press.pointerId) return;
    const current = press;
    clearPress();
    if (!current.opened && current.trigger.matches(TAP_TRIGGER)) open(current.trigger, current.tooltip, true);
  };
  const onClickCapture = (event) => {
    if (!swallowClick) return;
    swallowClick = false;
    if (event.detail === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const onContextMenu = (event) => {
    if (press && triggerInPath(event.composedPath()) === press.trigger) event.preventDefault();
  };

  const armCancelGuard = () => {
    cancelGuard = true;
    clearTimeout(cancelTimer);
    cancelTimer = setTimeout(() => {
      cancelGuard = false;
    }, 0);
  };

  const onKeyDown = (event) => {
    if (event.key !== "Escape") return;
    const state = activeTrigger ? states.get(activeTrigger) : null;
    if (!state?.open) {
      cancelGuard = false;
      clearTimeout(cancelTimer);
      return;
    }
    if (event.defaultPrevented) return;
    const trigger = activeTrigger;
    event.preventDefault();
    event.stopPropagation();
    close(trigger, { dismiss: true });
    armCancelGuard();
  };

  const onCancel = (event) => {
    if (!cancelGuard) return;
    cancelGuard = false;
    clearTimeout(cancelTimer);
    event.preventDefault();
    event.stopPropagation();
  };

  const onToggle = (event) => {
    const tooltip = event.target;
    if (!(tooltip instanceof Element) || event.newState !== "closed") return;
    const trigger = byTooltip.get(tooltip);
    if (!trigger) return;
    const state = states.get(trigger);
    if (state?.open && state.tooltip === tooltip) {
      state.hover = false;
      close(trigger, { skipHide: true });
      settle(trigger, state);
    }
  };

  const onViewportChange = () => {
    if (press) clearPress();
    if (!activeTrigger) return;
    const state = states.get(activeTrigger);
    if (!state?.open) return;
    const tooltip = findTooltip(activeTrigger);
    if (!activeTrigger.isConnected || !tooltip || tooltip !== state.tooltip) {
      close(activeTrigger, { skipHide: !tooltip?.isConnected });
      return;
    }
    positionTooltip(activeTrigger, tooltip, state.lengths);
  };

  doc.addEventListener("pointerover", onPointerOver);
  doc.addEventListener("pointerout", onPointerOut);
  doc.addEventListener("pointercancel", onPointerCancel);
  doc.addEventListener("pointerdown", onPointerDown, true);
  doc.addEventListener("pointermove", onPointerMove, true);
  doc.addEventListener("pointerup", onPointerUp, true);
  doc.addEventListener("click", onClickCapture, true);
  doc.addEventListener("contextmenu", onContextMenu, true);
  doc.addEventListener("focusin", onFocusIn);
  doc.addEventListener("focusout", onFocusOut);
  doc.addEventListener("keydown", onKeyDown, true);
  doc.addEventListener("cancel", onCancel, true);
  doc.addEventListener("toggle", onToggle, true);
  window.addEventListener("scroll", onViewportChange, { capture: true, passive: true });
  window.addEventListener("resize", onViewportChange, { passive: true });

  const cleanup = () => {
    if (globalThis[REGISTRY] !== entry) return;
    if (activeTrigger) close(activeTrigger, { suppressRestore: true });
    focusedTrigger = null;
    clearPress();
    swallowClick = false;
    clearTimeout(cancelTimer);
    doc.removeEventListener("pointerover", onPointerOver);
    doc.removeEventListener("pointerout", onPointerOut);
    doc.removeEventListener("pointercancel", onPointerCancel);
    doc.removeEventListener("pointerdown", onPointerDown, true);
    doc.removeEventListener("pointermove", onPointerMove, true);
    doc.removeEventListener("pointerup", onPointerUp, true);
    doc.removeEventListener("click", onClickCapture, true);
    doc.removeEventListener("contextmenu", onContextMenu, true);
    doc.removeEventListener("focusin", onFocusIn);
    doc.removeEventListener("focusout", onFocusOut);
    doc.removeEventListener("keydown", onKeyDown, true);
    doc.removeEventListener("cancel", onCancel, true);
    doc.removeEventListener("toggle", onToggle, true);
    window.removeEventListener("scroll", onViewportChange, true);
    window.removeEventListener("resize", onViewportChange);
    delete globalThis[REGISTRY];
  };
  entry = { cleanup };
  globalThis[REGISTRY] = entry;
  return cleanup;
}

export function registerTooltip() {
  if (typeof document === "undefined" || typeof window === "undefined") return () => {};
  const existing = globalThis[REGISTRY];
  if (existing) return existing.cleanup;
  return register();
}
