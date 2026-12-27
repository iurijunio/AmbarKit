// Dialog fallback: command buttons when commandForElement is missing, closedby when closedBy is missing.
const REGISTRY = Symbol.for("@gemakit/ambar.dialog");

function register() {
  if (typeof document === "undefined" || typeof window === "undefined") return () => {};
  const doc = document;
  const backdropPress = new WeakMap();
  let requestCloseDialog = null;
  let entry;

  const needsCommands = !(typeof HTMLButtonElement !== "undefined" && "commandForElement" in HTMLButtonElement.prototype);
  const needsClosedBy = !(typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype);

  const inPath = (path, test) => {
    for (const node of path) {
      if (node instanceof Element && test(node)) return node;
    }
    return null;
  };

  const isDisabled = (trigger) => trigger.matches(":disabled") || trigger.getAttribute("aria-disabled") === "true";
  const closedBy = (dialog) => (dialog.getAttribute("closedby") ?? "").toLowerCase();

  const onCommandClick = (event) => {
    if (event.defaultPrevented) return;
    const trigger = inPath(event.composedPath(), (node) => node.hasAttribute("commandfor") && node.hasAttribute("command"));
    if (!trigger || isDisabled(trigger)) return;
    const id = trigger.getAttribute("commandfor");
    const dialog = id ? doc.getElementById(id) : null;
    if (!(dialog instanceof HTMLDialogElement)) return;
    const command = trigger.getAttribute("command");
    const closeDialog = () => {
      if (trigger.hasAttribute("value")) dialog.close(trigger.getAttribute("value"));
      else dialog.close();
    };
    if (command === "show-modal") {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          // Already open or not connected.
        }
      }
    } else if (command === "close") {
      if (dialog.open) closeDialog();
    } else if (command === "request-close") {
      if (dialog.open) {
        const cancel = new Event("cancel", { cancelable: true });
        const previousRequestCloseDialog = requestCloseDialog;
        requestCloseDialog = dialog;
        let proceed = false;
        try {
          proceed = dialog.dispatchEvent(cancel);
        } finally {
          requestCloseDialog = previousRequestCloseDialog;
        }
        if (proceed) closeDialog();
      }
    } else {
      return;
    }
    // Suppress a native command default when both engines run in the same browser.
    event.preventDefault();
  };

  const isModal = (dialog) => {
    try {
      return dialog.matches(":modal");
    } catch {
      return true;
    }
  };

  const isBackdropPoint = (dialog, x, y) => {
    const rect = dialog.getBoundingClientRect();
    return x < rect.left || x > rect.right || y < rect.top || y > rect.bottom;
  };

  const openBackdropDialog = (event) => {
    const dialog = inPath(event.composedPath(), (node) => node instanceof HTMLDialogElement);
    if (!dialog) return null;
    if (closedBy(dialog) !== "any" || !dialog.open || !isModal(dialog)) {
      backdropPress.delete(dialog);
      return null;
    }
    return dialog;
  };

  const onPointerDown = (event) => {
    const dialog = openBackdropDialog(event);
    if (!dialog) return;
    if (event.target === dialog && isBackdropPoint(dialog, event.clientX, event.clientY)) {
      backdropPress.set(dialog, true);
    } else {
      backdropPress.delete(dialog);
    }
  };

  const onPointerCancel = (event) => {
    const dialog = inPath(event.composedPath(), (node) => node instanceof HTMLDialogElement);
    if (dialog) backdropPress.delete(dialog);
  };

  const onBackdropClick = (event) => {
    if (event.defaultPrevented) return;
    const dialog = inPath(event.composedPath(), (node) => node instanceof HTMLDialogElement);
    if (!dialog) return;
    const started = backdropPress.get(dialog);
    backdropPress.delete(dialog);
    if (!started) return;
    if (closedBy(dialog) !== "any" || !dialog.open || !isModal(dialog)) return;
    if (event.target !== dialog || !isBackdropPoint(dialog, event.clientX, event.clientY)) return;
    dialog.close();
  };

  const onCancel = (event) => {
    const dialog = event.target;
    if (!(dialog instanceof HTMLDialogElement)) return;
    if (dialog === requestCloseDialog) return;
    if (closedBy(dialog) === "none") event.preventDefault();
  };

  if (needsCommands) doc.addEventListener("click", onCommandClick);
  if (needsClosedBy) {
    doc.addEventListener("click", onBackdropClick);
    doc.addEventListener("pointerdown", onPointerDown);
    doc.addEventListener("pointercancel", onPointerCancel);
    doc.addEventListener("cancel", onCancel, true);
  }

  const cleanup = () => {
    if (globalThis[REGISTRY] !== entry) return;
    if (needsCommands) doc.removeEventListener("click", onCommandClick);
    if (needsClosedBy) {
      doc.removeEventListener("click", onBackdropClick);
      doc.removeEventListener("pointerdown", onPointerDown);
      doc.removeEventListener("pointercancel", onPointerCancel);
      doc.removeEventListener("cancel", onCancel, true);
    }
    delete globalThis[REGISTRY];
  };
  entry = { cleanup };
  globalThis[REGISTRY] = entry;
  return cleanup;
}

export function registerDialog() {
  if (typeof document === "undefined" || typeof window === "undefined") return () => {};
  const existing = globalThis[REGISTRY];
  if (existing) return existing.cleanup;
  return register();
}
