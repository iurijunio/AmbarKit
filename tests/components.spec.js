import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readCss = (file) => readFileSync(path.join(root, file), "utf8");
const tokensCss = readCss("src/foundations/tokens.css");
const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const FILES = Object.fromEntries(componentNames.map((name) => [name, `src/components/${name}/${name}.css`]));

function stripBaseSelectSupport(css) {
  const start = css.indexOf("@supports (appearance: base-select)");
  if (start === -1) return css;
  let index = css.indexOf("{", start);
  let depth = 0;
  for (; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") {
      depth -= 1;
      if (depth === 0) {
        index += 1;
        break;
      }
    }
  }
  return css.slice(0, start) + css.slice(index);
}

async function measureSelectTextOffset(page, selectCss) {
  await page.setContent(
    `<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><style>${tokensCss}\n${selectCss}</style></head><body><select id="sel" class="ambar-select"><option>Viewer</option><option selected>Editor</option><option>Admin</option></select></body></html>`,
  );
  const client = await page.context().newCDPSession(page);
  try {
    const { root } = await client.send("DOM.getDocument", { depth: -1, pierce: true });
    const findById = (node) => {
      if (node.attributes) {
        for (let i = 0; i < node.attributes.length; i += 2) {
          if (node.attributes[i] === "id" && node.attributes[i + 1] === "sel") return node;
        }
      }
      for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? [])]) {
        const found = findById(child);
        if (found) return found;
      }
      return null;
    };
    const selectNode = findById(root);
    const box = (await client.send("DOM.getBoxModel", { nodeId: selectNode.nodeId })).model.border;
    const ys = [box[1], box[3], box[5], box[7]];
    const selectTop = Math.min(...ys);
    const selectBottom = Math.max(...ys);
    const selectCenter = (selectTop + selectBottom) / 2;
    const centers = [];
    const walk = async (node) => {
      if (node.nodeType === 3 && node.nodeValue?.trim() === "Editor") {
        try {
          const quad = (await client.send("DOM.getBoxModel", { nodeId: node.nodeId })).model.border;
          const textYs = [quad[1], quad[3], quad[5], quad[7]];
          const top = Math.min(...textYs);
          const bottom = Math.max(...textYs);
          if (top >= selectTop - 4 && bottom <= selectBottom + 4) centers.push((top + bottom) / 2);
        } catch {
          // Option text nodes that are not rendered have no box model.
        }
      }
      for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? [])]) await walk(child);
    };
    await walk(selectNode);
    if (centers.length === 0) throw new Error("No rendered selected text box found");
    return {
      height: Number((selectBottom - selectTop).toFixed(2)),
      delta: Number((centers[0] - selectCenter).toFixed(2)),
    };
  } finally {
    await client.detach();
  }
}

test("select text stays vertically centred in base-select and fallback branches", async ({ browser }) => {
  const css = readCss(FILES.select);
  const branches = [
    ["base-select", css],
    ["fallback", stripBaseSelectSupport(css)],
  ];
  for (const coarse of [false, true]) {
    const context = await browser.newContext({ hasTouch: coarse, viewport: { width: 800, height: 400 } });
    const page = await context.newPage();
    try {
      const pointerCoarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
      expect(pointerCoarse).toBe(coarse);
      for (const [branch, branchCss] of branches) {
        const result = await measureSelectTextOffset(page, branchCss);
        console.log(`SELECT_ALIGN ${branch} ${coarse ? "coarse" : "default"} height=${result.height} delta=${result.delta}`);
        expect(result.height, `${branch} ${coarse ? "coarse" : "default"} control height`).toBe(coarse ? 44 : 34);
        expect(Math.abs(result.delta), `${branch} ${coarse ? "coarse" : "default"} text offset`).toBeLessThanOrEqual(1);
      }
    } finally {
      await context.close();
    }
  }
});

async function setFixture(page, { theme = "dark", files = [], body = "" }) {
  const styles = [tokensCss, ...files.map((file) => readCss(file))].join("\n");
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><style>${styles}</style></head><body>${body}</body></html>`,
  );
}

function cssValue(page, selector, property, pseudo = null) {
  return page.evaluate(
    ({ selector, property, pseudo }) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing element: ${selector}`);
      return getComputedStyle(element, pseudo).getPropertyValue(property);
    },
    { selector, property, pseudo },
  );
}

function tokenColor(page, token) {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
}

const activeId = (page) => page.evaluate(() => document.activeElement?.id ?? "");

const ISOLATED = [
  { name: "button", body: `<button id="target" class="ambar-button" type="button">Go</button>`, checks: [["min-height", "34px"], ["border-radius", "2px"]] },
  { name: "input", body: `<input id="target" class="ambar-input" type="text" value="x">`, checks: [["min-height", "34px"], ["border-radius", "2px"]] },
  { name: "field", body: `<div id="target" class="ambar-field"><span class="ambar-field__label">Label</span></div>`, checks: [["display", "flex"], ["row-gap", "4px"]] },
  { name: "select", body: `<select id="target" class="ambar-select"><option>A</option></select>`, checks: [["min-height", "34px"], ["border-radius", "2px"]] },
  { name: "checkbox", body: `<label class="ambar-checkbox"><input class="ambar-checkbox__input" type="checkbox"><span id="target" class="ambar-checkbox__box"></span><span class="ambar-checkbox__label">Label</span></label>`, checks: [["width", "18px"], ["border-radius", "2px"]] },
  { name: "card", body: `<article id="target" class="ambar-card">Card</article>`, checks: [["padding-top", "20px"], ["border-radius", "4px"]] },
  { name: "dialog", body: `<dialog id="target" class="ambar-dialog" open>Dialog</dialog>`, checks: [["max-width", "448px"], ["border-radius", "4px"], ["overflow-y", "auto"]] },
  { name: "tooltip", body: `<div id="target" class="ambar-tooltip" role="tooltip" popover="manual" data-open="true">Tip</div>`, checks: [["display", "block"], ["position", "fixed"], ["border-radius", "2px"], ["padding-left", "10px"]] },
];

for (const name of componentNames) {
  const item = ISOLATED.find((entry) => entry.name === name);
  if (!item) throw new Error(`Missing isolated fixture for ${name}`);
  test(`${item.name}.css works when imported alone with tokens.css`, async ({ page }) => {
    await setFixture(page, { files: [FILES[item.name]], body: item.body });
    for (const [property, expected] of item.checks) {
      expect(await cssValue(page, "#target", property), `${item.name} ${property}`).toBe(expected);
    }
  });
}

test("keyboard: tab order, Space/Enter, checkbox toggle, select, dialog open, Esc and focus return", async ({ page }) => {
  const body = `
    <button id="first" class="ambar-button" type="button">First</button>
    <input id="text" class="ambar-input" type="text" value="x">
    <select id="select" class="ambar-select"><option>Alpha</option><option>Beta</option><option>Gamma</option></select>
    <label class="ambar-checkbox">
      <input id="check" class="ambar-checkbox__input" type="checkbox">
      <span class="ambar-checkbox__box" aria-hidden="true"></span>
      <span class="ambar-checkbox__label">Toggle</span>
    </label>
    <a id="link" class="ambar-button" href="#done" data-variant="secondary">Link</a>
    <button id="opener" class="ambar-button" type="button" commandfor="dlg" command="show-modal">Open</button>
    <dialog id="dlg" class="ambar-dialog" closedby="any" aria-labelledby="dlg-title">
      <h2 id="dlg-title" class="ambar-dialog__title">Title</h2>
      <p class="ambar-dialog__body">Body copy.</p>
      <div class="ambar-dialog__footer">
        <button id="close" class="ambar-button" type="button" commandfor="dlg" command="close">Close</button>
      </div>
    </dialog>`;
  await setFixture(page, {
    files: [FILES.button, FILES.input, FILES.field, FILES.select, FILES.checkbox, FILES.dialog],
    body,
  });
  await page.evaluate(() => {
    window.__clicks = { first: 0, link: 0 };
    document.getElementById("first").addEventListener("click", (event) => {
      event.preventDefault();
      window.__clicks.first += 1;
    });
    document.getElementById("link").addEventListener("click", (event) => {
      event.preventDefault();
      window.__clicks.link += 1;
    });
  });

  await page.keyboard.press("Tab");
  expect(await activeId(page)).toBe("first");
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.__clicks.first)).toBe(2);

  await page.keyboard.press("Tab");
  expect(await activeId(page)).toBe("text");
  await page.keyboard.press("Tab");
  expect(await activeId(page)).toBe("select");
  expect(await page.locator("#select").inputValue()).toBe("Alpha");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator("#select")).toHaveValue("Beta");

  await page.keyboard.press("Tab");
  expect(await activeId(page)).toBe("check");
  await page.keyboard.press("Space");
  await expect(page.locator("#check")).toBeChecked();
  await page.keyboard.press("Space");
  await expect(page.locator("#check")).not.toBeChecked();
  await page.evaluate(() => {
    document.getElementById("check").indeterminate = true;
  });
  expect(await page.locator("#check").evaluate((input) => input.indeterminate)).toBe(true);
  await page.keyboard.press("Space");
  expect(await page.locator("#check").evaluate((input) => input.indeterminate)).toBe(false);
  await expect(page.locator("#check")).toBeChecked();

  await page.keyboard.press("Tab");
  expect(await activeId(page)).toBe("link");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.__clicks.link)).toBe(1);

  await page.keyboard.press("Tab");
  expect(await activeId(page)).toBe("opener");
  await page.keyboard.press("Enter");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(true);
  expect(await activeId(page)).toBe("close");
  await page.keyboard.press("Escape");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);
  expect(await activeId(page)).toBe("opener");

  await page.keyboard.press("Enter");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(true);
  await page.keyboard.press("Enter");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);
});

test("dialog fits a 320px viewport and long content scrolls inside it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  const longCopy = Array.from(
    { length: 24 },
    (_, index) => `<p class="ambar-dialog__body">Paragraph ${index + 1}: long content must scroll inside the dialog.</p>`,
  ).join("");
  const body = `
    <button id="opener" class="ambar-button" type="button" commandfor="dlg" command="show-modal">Open</button>
    <dialog id="dlg" class="ambar-dialog" closedby="any" aria-labelledby="dlg-title">
      <h2 id="dlg-title" class="ambar-dialog__title">Long dialog</h2>
      ${longCopy}
      <div class="ambar-dialog__footer">
        <button id="close" class="ambar-button" type="button" data-variant="secondary" commandfor="dlg" command="close">Close</button>
      </div>
    </dialog>`;
  await setFixture(page, { files: [FILES.button, FILES.input, FILES.field, FILES.dialog], body });
  await page.locator("#opener").click();
  const geometry = await page.evaluate(() => {
    const dialog = document.getElementById("dlg");
    const rect = dialog.getBoundingClientRect();
    return {
      open: dialog.open,
      overflowY: getComputedStyle(dialog).overflowY,
      backdrop: getComputedStyle(dialog, "::backdrop").backgroundColor,
      scrollHeight: dialog.scrollHeight,
      clientHeight: dialog.clientHeight,
      scrollWidth: dialog.scrollWidth,
      clientWidth: dialog.clientWidth,
      left: rect.left,
      right: rect.right,
      innerWidth: window.innerWidth,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  expect(geometry.open).toBe(true);
  expect(geometry.overflowY).toBe("auto");
  expect(geometry.scrollHeight).toBeGreaterThan(geometry.clientHeight);
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(geometry.innerWidth);
  expect(geometry.documentOverflow).toBeLessThanOrEqual(0);
  expect(geometry.backdrop).toBe(await tokenColor(page, "--ambar-dialog-backdrop"));

  const scrolled = await page.evaluate(() => {
    const dialog = document.getElementById("dlg");
    dialog.scrollTop = dialog.scrollHeight;
    const button = document.getElementById("close").getBoundingClientRect();
    const rect = dialog.getBoundingClientRect();
    return { scrollTop: dialog.scrollTop, visible: button.bottom <= rect.bottom + 1 && button.top >= rect.top - 1 };
  });
  expect(scrolled.scrollTop).toBeGreaterThan(0);
  expect(scrolled.visible).toBe(true);
  await page.keyboard.press("Escape");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);
});

for (const theme of ["dark", "light"]) {
  test(`${theme}: rendered states map to component tokens`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const body = `
      <button id="btn" class="ambar-button" type="button">Go</button>
      <button id="btnSecondary" class="ambar-button" type="button" data-variant="secondary">Cancel</button>
      <button id="btnDanger" class="ambar-button" type="button" data-variant="danger">Delete</button>
      <button id="btnDisabled" class="ambar-button" type="button" disabled>Off</button>
      <input id="inpOk" class="ambar-input" type="text" value="ok">
      <input id="inpErr" class="ambar-input" type="text" value="bad" aria-invalid="true">
      <input id="inpDis" class="ambar-input" type="text" value="off" disabled>
      <select id="selErr" class="ambar-select" aria-invalid="true"><option>A</option></select>
      <label class="ambar-checkbox">
        <input id="chk" class="ambar-checkbox__input" type="checkbox" checked>
        <span id="chkBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Checked</span>
      </label>
      <label class="ambar-checkbox">
        <input id="chkMixed" class="ambar-checkbox__input" type="checkbox">
        <span id="mixedBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Mixed</span>
      </label>
      <article id="card" class="ambar-card" data-selected="true">
        <span id="badge" class="ambar-card__badge">Selected</span>
      </article>
      <dialog id="dlg" class="ambar-dialog" closedby="any"><h2 class="ambar-dialog__title">Title</h2></dialog>`;
    await setFixture(page, {
      theme,
      files: [FILES.button, FILES.input, FILES.field, FILES.select, FILES.checkbox, FILES.card, FILES.dialog],
      body,
    });

    await page.keyboard.press("Tab");
    expect(await activeId(page)).toBe("btn");
    expect(await cssValue(page, "#btn", "outline-color")).toBe(await tokenColor(page, "--ambar-button-focus-ring-color"));
    expect(await cssValue(page, "#btn", "outline-width")).toBe("2px");

    await page.locator("#btn").hover();
    expect(await cssValue(page, "#btn", "background-color")).toBe(await tokenColor(page, "--ambar-button-primary-bg-hover"));
    await page.locator("#btnSecondary").hover();
    expect(await cssValue(page, "#btnSecondary", "background-color")).toBe(await tokenColor(page, "--ambar-button-secondary-bg-hover"));
    expect(await cssValue(page, "#btnSecondary", "border-top-color")).toBe(await tokenColor(page, "--ambar-button-secondary-border-color-hover"));
    expect(await cssValue(page, "#btnDanger", "background-color")).toBe(await tokenColor(page, "--ambar-button-danger-bg"));
    expect(await cssValue(page, "#btnDisabled", "background-color")).toBe(await tokenColor(page, "--ambar-button-disabled-bg"));
    expect(await cssValue(page, "#btnDisabled", "color")).toBe(await tokenColor(page, "--ambar-button-disabled-color"));

    await page.locator("#inpOk").hover();
    expect(await cssValue(page, "#inpOk", "background-color")).toBe(await tokenColor(page, "--ambar-input-bg-hover"));
    await page.locator("#inpOk").focus();
    expect(await cssValue(page, "#inpOk", "outline-color")).toBe(await tokenColor(page, "--ambar-input-focus-ring-color"));
    expect(await cssValue(page, "#inpErr", "border-top-color")).toBe(await tokenColor(page, "--ambar-input-border-color-error"));
    expect(await cssValue(page, "#inpDis", "background-color")).toBe(await tokenColor(page, "--ambar-input-disabled-bg"));
    expect(await cssValue(page, "#inpDis", "color")).toBe(await tokenColor(page, "--ambar-input-disabled-color"));

    expect(await cssValue(page, "#selErr", "border-top-color")).toBe(await tokenColor(page, "--ambar-select-border-color-error"));
    expect(await cssValue(page, "#chkBox", "background-color")).toBe(await tokenColor(page, "--ambar-checkbox-checked-bg"));
    await page.evaluate(() => {
      document.getElementById("chkMixed").indeterminate = true;
    });
    expect(await cssValue(page, "#mixedBox", "background-color")).toBe(await tokenColor(page, "--ambar-checkbox-checked-bg"));
    expect(await cssValue(page, "#mixedBox", "opacity", "::after")).toBe("1");
    expect(await cssValue(page, "#mixedBox", "border-top-width", "::after")).toBe("2px");

    expect(await cssValue(page, "#card", "border-top-color")).toBe(await tokenColor(page, "--ambar-card-selected-border-color"));
    expect(await cssValue(page, "#badge", "display")).not.toBe("none");
    expect(await cssValue(page, "#badge", "color")).toBe(await tokenColor(page, "--ambar-card-selected-marker-color"));
  });
}

test("reduced motion zeroes component transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setFixture(page, { files: [FILES.button], body: `<button id="btn" class="ambar-button" type="button">Go</button>` });
  const durations = await cssValue(page, "#btn", "transition-duration");
  expect(durations.split(",").every((value) => value.trim() === "0s"), durations).toBe(true);
});

test("forced colors maps checked, invalid, button and tooltip edges to system colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await setFixture(page, {
    files: [FILES.button, FILES.input, FILES.checkbox, FILES.tooltip],
    body: `
      <button id="btn" class="ambar-button" type="button">Go</button>
      <input id="inp" class="ambar-input" type="text" aria-invalid="true">
      <label class="ambar-checkbox">
        <input class="ambar-checkbox__input" type="checkbox" checked>
        <span id="box" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Check</span>
      </label>
      <div id="tip" class="ambar-tooltip" role="tooltip" popover="manual" data-open="true">Tip</div>`,
  });
  const systemColors = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const read = (value) => {
      probe.style.color = "";
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const colors = {
      ButtonText: read("ButtonText"),
      Highlight: read("Highlight"),
      HighlightText: read("HighlightText"),
      Mark: read("Mark"),
      CanvasText: read("CanvasText"),
    };
    probe.remove();
    return colors;
  });
  expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
  expect(await cssValue(page, "#btn", "border-top-color")).toBe(systemColors.ButtonText);
  expect(await cssValue(page, "#box", "background-color")).toBe(systemColors.Highlight);
  expect(await cssValue(page, "#box", "border-right-color", "::after")).toBe(systemColors.HighlightText);
  expect(await cssValue(page, "#inp", "border-top-color")).toBe(systemColors.Mark);
  expect(await cssValue(page, "#tip", "border-top-width")).toBe("1px");
  expect(await cssValue(page, "#tip", "border-top-color")).toBe(systemColors.CanvasText);
  expect(await cssValue(page, "#tip", "border-top-width", "::after")).toBe("1px");
  expect(await cssValue(page, "#tip", "border-top-color", "::after")).toBe(systemColors.CanvasText);
});

test("coarse pointer lifts controls to a 44px touch target", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await setFixture(page, {
    files: [FILES.button, FILES.input, FILES.select, FILES.checkbox],
    body: `
      <button id="btn" class="ambar-button" type="button">Go</button>
      <input id="inp" class="ambar-input" type="text">
      <select id="sel" class="ambar-select"><option>A</option></select>
      <label id="chk" class="ambar-checkbox">
        <input class="ambar-checkbox__input" type="checkbox">
        <span class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Check</span>
      </label>`,
  });
  const coarse = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  expect(coarse).toBe(true);
  expect(await cssValue(page, "#btn", "min-height")).toBe("44px");
  expect(await cssValue(page, "#inp", "min-height")).toBe("44px");
  expect(await cssValue(page, "#sel", "min-height")).toBe("44px");
  expect(await cssValue(page, "#chk", "min-height")).toBe("44px");
  await context.close();
});

for (const theme of ["dark", "light"]) {
  test(`catalog ${theme}: no horizontal overflow at 320px and dialog fits`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/?theme=${theme}`);
    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      body: document.body.scrollWidth - document.body.clientWidth,
    }));
    expect(overflow.document).toBeLessThanOrEqual(0);
    expect(overflow.body).toBeLessThanOrEqual(0);

    await page.locator('[commandfor="demo-dialog"][command="show-modal"]').click();
    const fits = await page.evaluate(() => {
      const dialog = document.querySelector("dialog.ambar-dialog");
      const rect = dialog.getBoundingClientRect();
      return { open: dialog.open, left: rect.left, right: rect.right, innerWidth: window.innerWidth };
    });
    expect(fits.open).toBe(true);
    expect(fits.left).toBeGreaterThanOrEqual(0);
    expect(fits.right).toBeLessThanOrEqual(fits.innerWidth);
    await page.keyboard.press("Escape");
    expect(await page.locator("dialog.ambar-dialog").evaluate((dialog) => dialog.open)).toBe(false);
  });
}
