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

const SIZES_BODY = `
  <button id="btnSm" class="ambar-button" type="button" data-size="sm">Small</button>
  <button id="btnMd" class="ambar-button" type="button">Medium</button>
  <button id="btnLg" class="ambar-button" type="button" data-size="lg">Large</button>
  <input id="inpSm" class="ambar-input" data-size="sm" />
  <input id="inpMd" class="ambar-input" />
  <input id="inpLg" class="ambar-input" data-size="lg" />
  <select id="selSm" class="ambar-select" data-size="sm"><option>A</option></select>
  <select id="selMd" class="ambar-select"><option>A</option></select>
  <select id="selLg" class="ambar-select" data-size="lg"><option>A</option></select>
  <textarea id="ta" class="ambar-textarea" rows="3"></textarea>
  <label id="chk" class="ambar-checkbox">
    <input class="ambar-checkbox__input" type="checkbox">
    <span class="ambar-checkbox__box" aria-hidden="true"></span>
    <span class="ambar-checkbox__label">Check</span>
  </label>
  <label id="rad" class="ambar-radio">
    <input class="ambar-radio__input" type="radio" name="rad-size">
    <span class="ambar-radio__mark" aria-hidden="true"></span>
    <span class="ambar-radio__label">Radio</span>
  </label>
  <fieldset id="radStack" class="ambar-radio-group">
    <legend>Delivery</legend>
    <label class="ambar-radio">
      <input id="radA" class="ambar-radio__input" type="radio" name="rad-stack" checked>
      <span class="ambar-radio__mark" aria-hidden="true"></span>
      <span class="ambar-radio__label">First choice</span>
    </label>
    <label class="ambar-radio">
      <input id="radB" class="ambar-radio__input" type="radio" name="rad-stack">
      <span class="ambar-radio__mark" aria-hidden="true"></span>
      <span class="ambar-radio__label">Second choice</span>
    </label>
  </fieldset>
  <article class="ambar-card">
    <p class="ambar-card__body">Card</p>
    <div class="ambar-card__actions"><button id="cardBtn" class="ambar-button" type="button">Action</button></div>
  </article>
  <dialog class="ambar-dialog" open>
    <p class="ambar-dialog__body">Dialog</p>
    <div class="ambar-dialog__footer"><button id="dialogBtn" class="ambar-button" type="button">Close</button></div>
  </dialog>`;

test("desktop sizes stay at 28, 34 and 42 with 14px field text", async ({ page }) => {
  await setFixture(page, { files: [FILES.button, FILES.input, FILES.textarea, FILES.select, FILES.checkbox, FILES.radio, FILES.card, FILES.dialog], body: SIZES_BODY });
  for (const [prefix, sm, md, lg] of [
    ["btn", "28px", "34px", "42px"],
    ["inp", "28px", "34px", "42px"],
    ["sel", "28px", "34px", "42px"],
  ]) {
    expect(await cssValue(page, `#${prefix}Sm`, "min-height")).toBe(sm);
    expect(await cssValue(page, `#${prefix}Md`, "min-height")).toBe(md);
    expect(await cssValue(page, `#${prefix}Lg`, "min-height")).toBe(lg);
  }
  expect(await cssValue(page, "#inpMd", "font-size")).toBe("14px");
  expect(await cssValue(page, "#ta", "font-size")).toBe("14px");
  expect(await cssValue(page, "#selMd", "font-size")).toBe("14px");
  expect(await cssValue(page, "#btnMd", "font-size")).toBe("14px");
});

test("coarse pointers give distinct 32, 40 and 48 heights, 16px field text and 44px hit areas", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await setFixture(page, { files: [FILES.button, FILES.input, FILES.textarea, FILES.select, FILES.checkbox, FILES.radio, FILES.card, FILES.dialog], body: SIZES_BODY });
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    for (const [prefix, sm, md, lg] of [
      ["btn", "32px", "40px", "48px"],
      ["inp", "32px", "40px", "48px"],
      ["sel", "32px", "40px", "48px"],
    ]) {
      expect(await cssValue(page, `#${prefix}Sm`, "min-height"), `${prefix} sm`).toBe(sm);
      expect(await cssValue(page, `#${prefix}Md`, "min-height"), `${prefix} md`).toBe(md);
      expect(await cssValue(page, `#${prefix}Lg`, "min-height"), `${prefix} lg`).toBe(lg);
    }
    expect(await cssValue(page, "#cardBtn", "min-height")).toBe("40px");
    expect(await cssValue(page, "#dialogBtn", "min-height")).toBe("40px");
    expect(await cssValue(page, "#inpMd", "font-size")).toBe("16px");
    expect(await cssValue(page, "#ta", "font-size")).toBe("16px");
    expect(await cssValue(page, "#selMd", "font-size")).toBe("16px");
    expect(await cssValue(page, "#inpSm", "font-size")).toBe("16px");
    expect(await cssValue(page, "#btnMd", "font-size")).toBe("14px");

    const btnHits = await page.evaluate(() => {
      return ["btnSm", "btnMd"].map((id) => {
        const button = document.getElementById(id);
        const rect = button.getBoundingClientRect();
        const offset = rect.height < 36 ? 3 : 1;
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top - offset);
        return { target: hit?.id ?? "", pseudoHeight: getComputedStyle(button, "::after").height };
      });
    });
    expect(btnHits).toEqual([
      { target: "btnSm", pseudoHeight: "44px" },
      { target: "btnMd", pseudoHeight: "44px" },
    ]);

    for (const id of ["chk", "rad"]) {
      const target = await page.evaluate((targetId) => {
        const label = document.getElementById(targetId);
        const input = label.querySelector("input");
        const style = getComputedStyle(label);
        const labelRect = label.getBoundingClientRect();
        const inputRect = input.getBoundingClientRect();
        return {
          minHeight: style.minHeight,
          minWidth: style.minWidth,
          height: labelRect.height,
          hitWidth: inputRect.width,
          hitHeight: inputRect.height,
          leftInside: inputRect.left >= labelRect.left - 0.5,
          rightInside: inputRect.right <= labelRect.right + 0.5,
        };
      }, id);
      expect(target.minHeight, `${id} min-height`).toBe("44px");
      expect(target.minWidth, `${id} min-width`).toBe("44px");
      expect(target.height, `${id} height`).toBeGreaterThanOrEqual(44);
      expect(target.hitWidth, `${id} hit width`).toBe(44);
      expect(target.hitHeight, `${id} hit height`).toBe(44);
      expect(target.leftInside, `${id} input stays inside start`).toBe(true);
      expect(target.rightInside, `${id} input stays inside end`).toBe(true);
    }

    const group = page.locator("#radStack");
    await group.scrollIntoViewIfNeeded();
    const boxes = await page.evaluate(() => {
      const rect = (id) => {
        const box = document.getElementById(id).closest(".ambar-radio").getBoundingClientRect();
        return { left: box.left, top: box.top, bottom: box.bottom };
      };
      return { first: rect("radA"), second: rect("radB") };
    });
    expect(boxes.first.bottom, "stacked radio hit areas do not overlap").toBeLessThanOrEqual(boxes.second.top);
    await page.touchscreen.tap(boxes.first.left + 10, boxes.first.bottom - 1);
    await expect(page.locator("#radA")).toBeChecked();
    await page.touchscreen.tap(boxes.second.left + 10, boxes.second.top + 1);
    await expect(page.locator("#radB")).toBeChecked();
  } finally {
    await context.close();
  }
});

const CORNER_TAP_CASES = [
  {
    name: "vertical radio group",
    files: [FILES.radio],
    first: "vertical-first",
    second: "vertical-second",
    body: `
      <fieldset class="ambar-radio-group">
        <legend>Delivery</legend>
        <label class="ambar-radio"><input id="vertical-first" class="ambar-radio__input" type="radio" name="vertical" checked><span class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">First</span></label>
        <label class="ambar-radio"><input id="vertical-second" class="ambar-radio__input" type="radio" name="vertical"><span class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">Second</span></label>
      </fieldset>`,
  },
  {
    name: "horizontal radio group",
    files: [FILES.radio],
    first: "horizontal-first",
    second: "horizontal-second",
    body: `
      <fieldset class="ambar-radio-group" data-orientation="horizontal">
        <legend>Delivery</legend>
        <label class="ambar-radio"><input id="horizontal-first" class="ambar-radio__input" type="radio" name="horizontal" checked><span class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">First</span></label>
        <label class="ambar-radio"><input id="horizontal-second" class="ambar-radio__input" type="radio" name="horizontal"><span class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">Second</span></label>
      </fieldset>`,
  },
  {
    name: "stacked checkboxes",
    files: [FILES.checkbox],
    first: "checkbox-first",
    second: "checkbox-second",
    body: `
      <div style="display:flex;flex-direction:column;gap:var(--ambar-spacing-xs);width:220px">
        <label class="ambar-checkbox"><input id="checkbox-first" class="ambar-checkbox__input" type="checkbox"><span class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">First</span></label>
        <label class="ambar-checkbox"><input id="checkbox-second" class="ambar-checkbox__input" type="checkbox"><span class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Second</span></label>
      </div>`,
  },
  {
    name: "stacked switches",
    files: [FILES.switch],
    first: "switch-first",
    second: "switch-second",
    body: `
      <div style="display:flex;flex-direction:column;gap:var(--ambar-spacing-xs);width:220px">
        <label class="ambar-switch"><input id="switch-first" class="ambar-switch__input" type="checkbox" role="switch"><span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">First</span></label>
        <label class="ambar-switch"><input id="switch-second" class="ambar-switch__input" type="checkbox" role="switch"><span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Second</span></label>
      </div>`,
  },
];

for (const item of CORNER_TAP_CASES) {
  test(`coarse corner tap selects the second ${item.name}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const page = await context.newPage();
    try {
      await setFixture(page, { files: item.files, body: item.body });
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
      const corner = await page.evaluate((id) => {
        const rect = document.getElementById(id).closest("label").getBoundingClientRect();
        return { x: rect.left + 2, y: rect.top + 2 };
      }, item.second);
      await page.touchscreen.tap(corner.x, corner.y);
      await expect(page.locator(`#${item.second}`), `${item.name} second selected`).toBeChecked();
      await expect(page.locator(`#${item.first}`), `${item.name} first stays clear`).not.toBeChecked();
    } finally {
      await context.close();
    }
  });
}

test("coarse button hit areas are 44x44 around narrow and tooltip-width triggers", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await setFixture(page, {
      files: [FILES.button],
      body: `
        <div style="position:fixed;left:100px;top:160px;">
          <button id="narrow24" class="ambar-button" type="button" data-size="sm" style="width:24px;padding:0" aria-label="Narrow"></button>
        </div>
        <div style="position:fixed;left:220px;top:160px;">
          <button id="wide42" class="ambar-button" type="button" style="width:42px;padding:0" aria-label="Tooltip width"></button>
        </div>`,
    });
    const result = await page.evaluate(() => {
      const inspect = (id) => {
        const button = document.getElementById(id);
        const rect = button.getBoundingClientRect();
        const pseudo = getComputedStyle(button, "::after");
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const points = {
          left: [cx - 21, cy],
          right: [cx + 21, cy],
          top: [cx, cy - 21],
          bottom: [cx, cy + 21],
          center: [cx, cy],
        };
        return {
          width: pseudo.width,
          height: pseudo.height,
          box: { width: rect.width, height: rect.height },
          targets: Object.fromEntries(
            Object.entries(points).map(([key, [x, y]]) => [key, document.elementFromPoint(x, y)?.closest("button")?.id ?? ""]),
          ),
        };
      };
      return { narrow: inspect("narrow24"), trigger: inspect("wide42") };
    });
    expect(result.narrow).toEqual({
      width: "44px",
      height: "44px",
      box: { width: 24, height: 32 },
      targets: { left: "narrow24", right: "narrow24", top: "narrow24", bottom: "narrow24", center: "narrow24" },
    });
    expect(result.trigger).toEqual({
      width: "44px",
      height: "44px",
      box: { width: 42, height: 40 },
      targets: { left: "wide42", right: "wide42", top: "wide42", bottom: "wide42", center: "wide42" },
    });
  } finally {
    await context.close();
  }
});

test("coarse icon-only buttons and input group actions keep 44px targets without covering the input", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  const svg = `<svg class="ambar-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
  try {
    await setFixture(page, {
      files: [FILES.button, FILES.input],
      body: `
        <button id="iconSm" class="ambar-button" type="button" data-size="sm" data-icon-only aria-label="Small icon">${svg}</button>
        <button id="iconLg" class="ambar-button" type="button" data-size="lg" data-icon-only aria-label="Large icon">${svg}</button>
        <div style="position:fixed;left:20px;top:180px;width:300px">
          <div id="group" class="ambar-input-group">
            ${svg}
            <input id="groupInput" class="ambar-input" data-size="md" type="text" value="Amber Studio" aria-label="Field">
            <button id="groupAction" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear">${svg}</button>
          </div>
        </div>`,
    });
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const result = await page.evaluate(() => {
      const box = (id) => {
        const rect = document.getElementById(id).getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
      };
      const pseudo = (id) => {
        const style = getComputedStyle(document.getElementById(id), "::after");
        return { content: style.content, width: style.width, height: style.height };
      };
      const input = box("groupInput");
      const action = box("groupAction");
      const y = input.top + input.height / 2;
      const inputPoints = [0.05, 0.25, 0.5, 0.75, 0.98].map((ratio) => {
        const x = input.left + input.width * ratio;
        return document.elementFromPoint(x, y)?.id ?? "";
      });
      const nearInputEdge = document.elementFromPoint(input.right - 1, y)?.id ?? "";
      const actionCenter = document.elementFromPoint(action.left + action.width / 2, action.top + action.height / 2)?.id ?? "";
      const sm = box("iconSm");
      const lg = box("iconLg");
      return {
        sm,
        smPseudo: pseudo("iconSm"),
        smAboveHit: document.elementFromPoint(sm.left + sm.width / 2, sm.top - 3)?.id ?? "",
        lg,
        lgPseudo: pseudo("iconLg"),
        groupHeight: box("group").height,
        input,
        action,
        actionPseudo: pseudo("groupAction"),
        inputPoints,
        nearInputEdge,
        actionCenter,
      };
    });
    expect(result.sm.width).toBe(32);
    expect(result.sm.height).toBe(32);
    expect(result.smPseudo).toEqual({ content: '""', width: "44px", height: "44px" });
    expect(result.smAboveHit).toBe("iconSm");
    expect(result.lg.width).toBe(48);
    expect(result.lg.height).toBe(48);
    expect(result.lgPseudo.content).toBe("none");
    expect(result.groupHeight).toBe(40);
    expect(result.action.width).toBeGreaterThanOrEqual(44);
    expect(result.actionPseudo.width).toBe("44px");
    expect(result.actionPseudo.height).toBe("44px");
    expect(result.actionPseudo.width).toBe(`${result.action.width}px`);
    expect(result.inputPoints).toEqual(["groupInput", "groupInput", "groupInput", "groupInput", "groupInput"]);
    expect(result.nearInputEdge).toBe("groupInput");
    expect(result.actionCenter).toBe("groupAction");
  } finally {
    await context.close();
  }
});

test("coarse buttons at the 10px touch gap keep their visible edges in stacked, wrapped, card and dialog rows", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 800, height: 700 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await setFixture(page, {
      files: [FILES.button, FILES.card, FILES.dialog],
      body: `
        <div id="stacked" style="position:fixed;left:60px;top:80px;display:flex;flex-direction:column;gap:var(--ambar-spacing-sm)">
          <button id="stackA" class="ambar-button" type="button" data-size="sm" style="width:24px;padding:0" aria-label="A"></button>
          <button id="stackB" class="ambar-button" type="button" data-size="sm" style="width:24px;padding:0" aria-label="B"></button>
        </div>
        <div id="wrapped" style="position:fixed;left:160px;top:80px;width:40px;display:flex;flex-wrap:wrap;gap:var(--ambar-spacing-sm)">
          <button id="wrapA" class="ambar-button" type="button" data-size="sm" style="width:24px;padding:0" aria-label="A"></button>
          <button id="wrapB" class="ambar-button" type="button" data-size="sm" style="width:24px;padding:0" aria-label="B"></button>
        </div>
        <article class="ambar-card" style="position:fixed;left:260px;top:80px;width:180px">
          <div class="ambar-card__actions" id="cardActions">
            <button id="cardA" class="ambar-button" type="button" style="width:24px;padding:0" aria-label="Card A"></button>
            <button id="cardB" class="ambar-button" type="button" style="width:24px;padding:0" aria-label="Card B"></button>
          </div>
        </article>
        <dialog class="ambar-dialog" open style="position:fixed;left:480px;top:80px;width:220px;margin:0">
          <div class="ambar-dialog__footer" id="dialogActions">
            <button id="dialogA" class="ambar-button" type="button" style="width:24px;padding:0" aria-label="Dialog A"></button>
            <button id="dialogB" class="ambar-button" type="button" style="width:24px;padding:0" aria-label="Dialog B"></button>
          </div>
        </dialog>`,
    });
    const result = await page.evaluate(() => {
      const edgeTargets = (id) => {
        const element = document.getElementById(id);
        const rect = element.getBoundingClientRect();
        const points = [
          [rect.left + 1, rect.top + 1],
          [rect.right - 1, rect.top + 1],
          [rect.left + 1, rect.bottom - 1],
          [rect.right - 1, rect.bottom - 1],
          [rect.left + rect.width / 2, rect.top + 1],
          [rect.left + rect.width / 2, rect.bottom - 1],
        ];
        return points.map(([x, y]) => document.elementFromPoint(x, y)?.closest("button")?.id ?? "");
      };
      const gapOf = (selector) => {
        const style = getComputedStyle(document.querySelector(selector));
        return { row: parseFloat(style.rowGap), column: parseFloat(style.columnGap) };
      };
      const pseudoOf = (id) => {
        const style = getComputedStyle(document.getElementById(id), "::after");
        return [style.width, style.height];
      };
      return {
        ids: ["stackA", "stackB", "wrapA", "wrapB", "cardA", "cardB", "dialogA", "dialogB"].map((id) => ({
          id,
          targets: edgeTargets(id),
          pseudo: pseudoOf(id),
        })),
        gaps: { card: gapOf("#cardActions"), dialog: gapOf("#dialogActions") },
        documentedGap: parseFloat(getComputedStyle(document.getElementById("stacked")).rowGap),
      };
    });
    expect(result.documentedGap).toBe(10);
    expect(result.gaps.card.column).toBeGreaterThanOrEqual(10);
    expect(result.gaps.dialog.column).toBeGreaterThanOrEqual(10);
    for (const item of result.ids) {
      expect(item.pseudo, `${item.id} target`).toEqual(["44px", "44px"]);
      expect(item.targets, `${item.id} visible edges`).toEqual([item.id, item.id, item.id, item.id, item.id, item.id]);
    }
  } finally {
    await context.close();
  }
});
