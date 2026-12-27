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
        expect(result.height, `${branch} ${coarse ? "coarse" : "default"} control height`).toBe(coarse ? 40 : 34);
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
  { name: "textarea", body: `<textarea id="target" class="ambar-textarea"></textarea>`, checks: [["display", "block"], ["border-radius", "2px"], ["resize", "vertical"]] },
  { name: "field", body: `<div id="target" class="ambar-field"><span class="ambar-field__label">Label</span></div>`, checks: [["display", "flex"], ["row-gap", "4px"]] },
  { name: "select", body: `<select id="target" class="ambar-select"><option>A</option></select>`, checks: [["min-height", "34px"], ["border-radius", "2px"]] },
  { name: "checkbox", body: `<label class="ambar-checkbox"><input class="ambar-checkbox__input" type="checkbox"><span id="target" class="ambar-checkbox__box"></span><span class="ambar-checkbox__label">Label</span></label>`, checks: [["width", "18px"], ["border-radius", "2px"]] },
  { name: "radio", body: `<label class="ambar-radio"><input class="ambar-radio__input" type="radio"><span id="target" class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">Label</span></label>`, checks: [["width", "18px"], ["border-radius", "50%"]] },
  { name: "switch", body: `<label class="ambar-switch"><input class="ambar-switch__input" type="checkbox" role="switch"><span id="target" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Label</span></label>`, checks: [["width", "40px"], ["height", "20px"], ["border-radius", "10px"]] },
  { name: "card", body: `<article id="target" class="ambar-card">Card</article>`, checks: [["padding-top", "20px"], ["border-radius", "4px"]] },
  { name: "dialog", body: `<dialog id="target" class="ambar-dialog" open>Dialog</dialog>`, checks: [["max-width", "448px"], ["border-radius", "4px"], ["overflow-y", "auto"]] },
  { name: "tooltip", body: `<div id="target" class="ambar-tooltip" role="tooltip" popover="manual" data-open="true">Tip</div>`, checks: [["display", "block"], ["position", "fixed"], ["border-radius", "2px"], ["padding-left", "10px"]] },
  { name: "spinner", body: `<span id="target" class="ambar-spinner" aria-hidden="true"></span>`, checks: [["display", "inline-flex"], ["font-size", "14px"]] },
  { name: "skeleton", body: `<span id="target" class="ambar-skeleton" aria-hidden="true"></span>`, checks: [["display", "block"], ["height", "12px"], ["border-radius", "2px"]] },
  { name: "progress", body: `<progress id="target" class="ambar-progress" max="100" value="50"></progress>`, checks: [["display", "block"], ["height", "6px"], ["border-radius", "2px"]] },
  { name: "badge", body: `<span id="target" class="ambar-badge">Ready</span>`, checks: [["display", "inline-flex"], ["height", "20px"], ["border-radius", "2px"]] },
  { name: "alert", body: `<div id="target" class="ambar-alert">Ready</div>`, checks: [["display", "flex"], ["border-radius", "4px"], ["padding-top", "16px"]] },
  { name: "toast", body: `<div id="target" class="ambar-toast">Saved</div>`, checks: [["display", "flex"], ["border-radius", "4px"], ["padding-top", "12px"]] },
  { name: "empty", body: `<div id="target" class="ambar-empty"><h3 class="ambar-empty__title">Empty</h3></div>`, checks: [["display", "flex"], ["max-width", "448px"], ["text-align", "center"]] },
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

test("long unbroken switch, checkbox and radio labels wrap at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await setFixture(page, {
    files: [FILES.switch, FILES.checkbox, FILES.radio],
    body: `<style>body{margin:0}</style>
      <div id="swBox" style="width:200px"><label class="ambar-switch"><input class="ambar-switch__input" type="checkbox" role="switch"><span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span><span id="swLabel" class="ambar-switch__label">notifications@company.example.com</span></label></div>
      <div id="cbBox" style="width:200px"><label class="ambar-checkbox"><input class="ambar-checkbox__input" type="checkbox"><span class="ambar-checkbox__box" aria-hidden="true"></span><span id="cbLabel" class="ambar-checkbox__label">notifications@company.example.com</span></label></div>
      <div id="radBox" style="width:200px"><label class="ambar-radio"><input class="ambar-radio__input" type="radio" name="long-radio"><span class="ambar-radio__mark" aria-hidden="true"></span><span id="radLabel" class="ambar-radio__label">notifications@company.example.com</span></label></div>`,
  });
  const result = await page.evaluate(() => {
    const rect = (selector) => {
      const { left, right } = document.querySelector(selector).getBoundingClientRect();
      return { left, right };
    };
    return {
      viewport: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      switchBox: rect("#swBox"),
      switchLabel: rect("#swLabel"),
      checkboxBox: rect("#cbBox"),
      checkboxLabel: rect("#cbLabel"),
      radioBox: rect("#radBox"),
      radioLabel: rect("#radLabel"),
    };
  });
  expect(result.switchLabel.right, "switch label inside its box").toBeLessThanOrEqual(result.switchBox.right);
  expect(result.checkboxLabel.right, "checkbox label inside its box").toBeLessThanOrEqual(result.checkboxBox.right);
  expect(result.radioLabel.right, "radio label inside its box").toBeLessThanOrEqual(result.radioBox.right);
  expect(result.scrollWidth, "document width").toBeLessThanOrEqual(result.viewport);
});

test("radio group uses native arrow keys and a form reset restores the default", async ({ page }) => {
  await setFixture(page, {
    files: [FILES.radio],
    body: `
      <form id="radioForm">
        <fieldset class="ambar-radio-group">
          <legend>Delivery</legend>
          <label class="ambar-radio">
            <input id="standard" class="ambar-radio__input" type="radio" name="delivery" value="standard" checked>
            <span class="ambar-radio__mark" aria-hidden="true"></span>
            <span class="ambar-radio__label">Standard delivery</span>
          </label>
          <label class="ambar-radio">
            <input id="express" class="ambar-radio__input" type="radio" name="delivery" value="express">
            <span class="ambar-radio__mark" aria-hidden="true"></span>
            <span class="ambar-radio__label">Express delivery</span>
          </label>
        </fieldset>
        <button id="reset" type="reset">Reset</button>
      </form>`,
  });
  const value = () => page.evaluate(() => new FormData(document.getElementById("radioForm")).get("delivery"));
  expect(await value()).toBe("standard");
  await page.locator("#standard").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#express")).toBeChecked();
  await expect(page.locator("#standard")).not.toBeChecked();
  expect(await value()).toBe("express");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#standard")).toBeChecked();
  expect(await value()).toBe("standard");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#express")).toBeChecked();
  await page.locator("#reset").click();
  await expect(page.locator("#standard")).toBeChecked();
  await expect(page.locator("#express")).not.toBeChecked();
  expect(await value()).toBe("standard");
});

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

test("reduced motion zeroes component transitions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setFixture(page, {
    files: [FILES.button, FILES.radio, FILES.textarea],
    body: `<button id="btn" class="ambar-button" type="button">Go</button>
      <label class="ambar-radio"><input class="ambar-radio__input" type="radio" name="rm-radio"><span id="rmRadio" class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">Radio</span></label>
      <textarea id="rmTextarea" class="ambar-textarea"></textarea>`,
  });
  for (const selector of ["#btn", "#rmRadio", "#rmTextarea"]) {
    const durations = await cssValue(page, selector, "transition-duration");
    expect(durations.split(",").every((value) => value.trim() === "0s"), `${selector} ${durations}`).toBe(true);
  }
});

test("forced colors maps checked, invalid, button and tooltip edges to system colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await setFixture(page, {
    files: [FILES.button, FILES.input, FILES.textarea, FILES.checkbox, FILES.radio, FILES.tooltip],
    body: `
      <button id="btn" class="ambar-button" type="button">Go</button>
      <input id="inp" class="ambar-input" type="text" aria-invalid="true">
      <textarea id="ta" class="ambar-textarea" aria-invalid="true">Invalid</textarea>
      <label class="ambar-checkbox">
        <input class="ambar-checkbox__input" type="checkbox" checked>
        <span id="box" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Check</span>
      </label>
      <label class="ambar-checkbox">
        <input class="ambar-checkbox__input" type="checkbox" checked disabled>
        <span id="disabledBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Done</span>
      </label>
      <label class="ambar-radio">
        <input class="ambar-radio__input" type="radio" name="fc-radio" checked>
        <span id="radioMark" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Radio</span>
      </label>
      <label class="ambar-radio">
        <input class="ambar-radio__input" type="radio" name="fc-radio-disabled" checked disabled>
        <span id="radioDisabled" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Disabled</span>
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
      GrayText: read("GrayText"),
    };
    probe.remove();
    return colors;
  });
  expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
  expect(await cssValue(page, "#btn", "border-top-color")).toBe(systemColors.ButtonText);
  expect(await cssValue(page, "#box", "background-color")).toBe(systemColors.Highlight);
  expect(await cssValue(page, "#box", "border-right-color", "::after")).toBe(systemColors.HighlightText);
  expect(await cssValue(page, "#disabledBox", "background-color")).toBe(systemColors.GrayText);
  expect(await cssValue(page, "#disabledBox", "border-top-color")).toBe(systemColors.GrayText);
  expect(await cssValue(page, "#inp", "outline-color")).toBe(systemColors.Mark);
  expect(await cssValue(page, "#ta", "border-top-color")).toBe(systemColors.ButtonText);
  expect(await cssValue(page, "#ta", "outline-color")).toBe(systemColors.Mark);
  expect(await cssValue(page, "#radioMark", "background-color")).toBe(systemColors.Highlight);
  expect(await cssValue(page, "#radioMark", "border-top-color")).toBe(systemColors.Highlight);
  expect(await cssValue(page, "#radioMark", "background-color", "::after")).toBe(systemColors.HighlightText);
  expect(await cssValue(page, "#radioDisabled", "background-color")).toBe(systemColors.GrayText);
  expect(await cssValue(page, "#radioDisabled", "border-top-color")).toBe(systemColors.GrayText);
  expect(await cssValue(page, "#tip", "border-top-width")).toBe("1px");
  expect(await cssValue(page, "#tip", "border-top-color")).toBe(systemColors.CanvasText);
  expect(await cssValue(page, "#tip", "border-top-width", "::after")).toBe("1px");
  expect(await cssValue(page, "#tip", "border-top-color", "::after")).toBe(systemColors.CanvasText);
});

for (const theme of ["dark", "light"]) {
  test(`catalog ${theme}: no horizontal overflow at 320px and dialog fits`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/?theme=${theme}#/components/dialog`);
    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      body: document.body.scrollWidth - document.body.clientWidth,
    }));
    expect(overflow.document).toBeLessThanOrEqual(0);
    expect(overflow.body).toBeLessThanOrEqual(0);

    await page.locator("#demo-dialog-open").click();
    const fits = await page.evaluate(() => {
      const dialog = document.querySelector("dialog.ambar-dialog");
      const rect = dialog.getBoundingClientRect();
      return { open: dialog.open, left: rect.left, right: rect.right, innerWidth: window.innerWidth };
    });
    expect(fits.open).toBe(true);
    expect(fits.left).toBeGreaterThanOrEqual(0);
    expect(fits.right).toBeLessThanOrEqual(fits.innerWidth);
    await page.keyboard.press("Escape");
    expect(await page.locator("#demo-dialog").evaluate((dialog) => dialog.open)).toBe(false);
  });
}
