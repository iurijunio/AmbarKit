import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const tokensCss = read("src/foundations/tokens.css");
const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const FILES = Object.fromEntries(componentNames.map((name) => [name, `src/components/${name}/${name}.css`]));

async function setFixture(page, { theme = "dark", files = [], body = "" }) {
  const styles = [tokensCss, ...files.map(read)].join("\n");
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

async function pressTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

async function release(page) {
  await page.mouse.move(0, 0);
  await page.mouse.up();
}

test("touch context suppresses component :hover while [data-hover] and :active still work", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 900, height: 800 } });
  const page = await context.newPage();
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    const cases = [
      {
        name: "button",
        files: [FILES.button],
        body: `<button id="target" class="ambar-button" type="button">Go</button><button id="preview" class="ambar-button" type="button" data-hover>Go</button>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-button-primary-bg",
        hover: "--ambar-button-primary-bg-hover",
        active: "--ambar-button-primary-bg-active",
        preview: "#preview",
        previewToken: "--ambar-button-primary-bg-hover",
      },
      {
        name: "button secondary",
        files: [FILES.button],
        body: `<button id="target" class="ambar-button" type="button" data-variant="secondary">Cancel</button>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-button-secondary-bg",
        hover: "--ambar-button-secondary-bg-hover",
        active: "--ambar-button-secondary-bg-hover",
      },
      {
        name: "button ghost",
        files: [FILES.button],
        body: `<button id="target" class="ambar-button" type="button" data-variant="ghost">Skip</button>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-button-ghost-bg",
        hover: "--ambar-button-ghost-bg-hover",
        active: "--ambar-button-ghost-bg-hover",
      },
      {
        name: "button danger",
        files: [FILES.button],
        body: `<button id="target" class="ambar-button" type="button" data-variant="danger">Delete</button>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-button-danger-bg",
        hover: "--ambar-button-danger-bg-hover",
        active: "--ambar-button-danger-bg-active",
      },
      {
        name: "input",
        files: [FILES.input],
        body: `<input id="target" class="ambar-input" type="text">`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-input-bg",
        hover: "--ambar-input-bg-hover",
        active: "--ambar-input-bg-hover",
      },
      {
        name: "textarea",
        files: [FILES.textarea],
        body: `<textarea id="target" class="ambar-textarea" rows="3"></textarea>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-textarea-bg",
        hover: "--ambar-textarea-bg-hover",
        active: "--ambar-textarea-bg-hover",
      },
      {
        name: "select",
        files: [FILES.select],
        body: `<select id="target" class="ambar-select"><option>A</option></select>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-select-bg",
        hover: "--ambar-select-bg-hover",
        active: "--ambar-select-bg-hover",
      },
      {
        name: "checkbox",
        files: [FILES.checkbox],
        body: `<label class="ambar-checkbox"><input class="ambar-checkbox__input" type="checkbox"><span id="target" class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Check</span></label>`,
        selector: "#target",
        action: ".ambar-checkbox",
        property: "background-color",
        rest: "--ambar-checkbox-bg",
        hover: "--ambar-checkbox-bg-hover",
        active: "--ambar-checkbox-bg-hover",
      },
      {
        name: "radio",
        files: [FILES.radio],
        body: `<label class="ambar-radio"><input class="ambar-radio__input" type="radio" name="state-radio"><span id="target" class="ambar-radio__mark" aria-hidden="true"></span><span class="ambar-radio__label">Radio</span></label>`,
        selector: "#target",
        action: ".ambar-radio",
        property: "background-color",
        rest: "--ambar-radio-bg",
        hover: "--ambar-radio-bg-hover",
        active: "--ambar-radio-bg-hover",
      },
      {
        name: "switch",
        files: [FILES.switch],
        body: `<label class="ambar-switch"><input class="ambar-switch__input" type="checkbox" role="switch"><span id="target" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Switch</span></label>`,
        selector: "#target",
        action: ".ambar-switch",
        property: "background-color",
        rest: "--ambar-switch-bg",
        hover: "--ambar-switch-bg-hover",
        active: "--ambar-switch-bg-hover",
      },
      {
        name: "card",
        files: [FILES.card],
        body: `<a id="target" class="ambar-card" data-interactive="true" href="#card">Card</a>`,
        selector: "#target",
        action: "#target",
        property: "background-color",
        rest: "--ambar-card-bg",
        hover: "--ambar-card-hover-bg",
        active: "--ambar-card-hover-bg",
      },
    ];
    for (const item of cases) {
      await setFixture(page, item);
      const rest = await tokenColor(page, item.rest);
      expect(await cssValue(page, item.selector, item.property), `${item.name} rest`).toBe(rest);
      await page.locator(item.action).first().hover();
      expect(await cssValue(page, item.selector, item.property), `${item.name} :hover in touch`).toBe(rest);
      if (item.preview) {
        expect(await cssValue(page, item.preview, item.property), `${item.name} data-hover`).toBe(
          await tokenColor(page, item.previewToken),
        );
      }
      await pressTarget(page, item.action);
      expect(await cssValue(page, item.selector, item.property), `${item.name} :active`).toBe(
        await tokenColor(page, item.active),
      );
      await release(page);
    }
  } finally {
    await context.close();
  }
});

test("touch context suppresses catalog link :hover while :active keeps working", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?theme=dark#/");
    await page.locator('#catalog-nav details[data-category="Actions"] > summary').tap();
    expect(await page.evaluate(() => matchMedia("(hover: hover)").matches)).toBe(false);
    for (const [selector, activeToken] of [
      ['#catalog-nav a[href="#/components/button"]', "--ambar-color-secondary"],
      [".directory-card", "--ambar-color-secondary"],
    ]) {
      const locator = page.locator(selector).first();
      const rest = await locator.evaluate((element) => getComputedStyle(element).backgroundColor);
      await locator.hover();
      expect(await locator.evaluate((element) => getComputedStyle(element).backgroundColor), `${selector} hover`).toBe(rest);
      await pressTarget(page, selector);
      const active = await tokenColor(page, activeToken);
      expect(await locator.evaluate((element) => getComputedStyle(element).backgroundColor), `${selector} active`).toBe(active);
      await release(page);
    }
  } finally {
    await context.close();
  }
});

test("checkbox toggles from a plain input with and without a wrapping label and aligns on coarse pointers", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await setFixture(page, {
      theme: "dark",
      files: [FILES.checkbox],
      body: `
        <div class="ambar-checkbox"><input id="unwrapped" class="ambar-checkbox__input" type="checkbox"><span id="boxUnwrapped" class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Unwrapped</span></div>
        <label class="ambar-checkbox"><input id="wrapped" class="ambar-checkbox__input" type="checkbox"><span id="boxWrapped" class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Wrapped</span></label>`,
    });
    for (const [inputId, boxId] of [["unwrapped", "boxUnwrapped"], ["wrapped", "boxWrapped"]]) {
      const inputBox = await page.locator(`#${inputId}`).boundingBox();
      const boxBox = await page.locator(`#${boxId}`).boundingBox();
      const inputCenter = inputBox.y + inputBox.height / 2;
      const boxCenter = boxBox.y + boxBox.height / 2;
      expect(Math.abs(inputCenter - boxCenter), `${inputId} input centers on box`).toBeLessThanOrEqual(1);
      expect(inputBox.height, `${inputId} coarse hit height`).toBe(44);
      expect(await cssValue(page, `#${boxId}`, "pointer-events"), `${boxId} pointer events`).toBe("none");
      const input = page.locator(`#${inputId}`);
      await input.check();
      expect(await input.isChecked(), `${inputId} checked`).toBe(true);
      await input.uncheck();
      expect(await input.isChecked(), `${inputId} unchecked`).toBe(false);
    }
  } finally {
    await context.close();
  }
});

test("button and checkbox box block selection while card and checkbox label text stay selectable", async ({ page }) => {
  await setFixture(page, {
    theme: "dark",
    files: [FILES.button, FILES.card, FILES.checkbox, FILES.radio],
    body: `
      <button id="btn" class="ambar-button" type="button">Save</button>
      <a id="card" class="ambar-card" data-interactive="true" href="#card">Card text</a>
      <label class="ambar-checkbox"><input class="ambar-checkbox__input" type="checkbox"><span id="box" class="ambar-checkbox__box" aria-hidden="true"></span><span id="label" class="ambar-checkbox__label">Check text</span></label>
      <label class="ambar-radio"><input class="ambar-radio__input" type="radio" name="select-radio"><span id="radioMark" class="ambar-radio__mark" aria-hidden="true"></span><span id="radioLabel" class="ambar-radio__label">Radio text</span></label>`,
  });
  expect(await cssValue(page, "#btn", "user-select")).toBe("none");
  expect(await cssValue(page, "#card", "user-select")).not.toBe("none");
  expect(await cssValue(page, "#label", "user-select")).not.toBe("none");
  expect(await cssValue(page, "#box", "user-select")).toBe("none");
  expect(await cssValue(page, "#radioMark", "user-select")).toBe("none");
  expect(await cssValue(page, "#radioLabel", "user-select")).not.toBe("none");
});

for (const theme of ["dark", "light"]) {
  test(`${theme}: invalid input and select show one focus line when keyboard focused`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await setFixture(page, {
      theme,
      files: [FILES.input, FILES.select],
      body: `<input id="inp" class="ambar-input" aria-invalid="true"><select id="sel" class="ambar-select" aria-invalid="true"><option>A</option></select>`,
    });
    for (const [id, focusToken] of [
      ["inp", "--ambar-input-focus-ring-color"],
      ["sel", "--ambar-select-focus-ring-color"],
    ]) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.activeElement?.id)).toBe(id);
      expect(await cssValue(page, `#${id}`, "outline-color"), `${id} focus line`).toBe(
        await tokenColor(page, focusToken),
      );
      expect(await cssValue(page, `#${id}`, "outline-width"), `${id} line width`).toBe("2px");
      expect(await cssValue(page, `#${id}`, "outline-offset"), `${id} gap`).toBe("0px");
      expect(await cssValue(page, `#${id}`, "border-top-color"), `${id} border hidden`).toBe("rgba(0, 0, 0, 0)");
    }
  });

  test(`${theme}: checkbox keeps the invalid line while active in every checked state`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await setFixture(page, {
      theme,
      files: [FILES.checkbox],
      body: `
        <label class="ambar-checkbox"><input id="invalidUnchecked" class="ambar-checkbox__input" type="checkbox" aria-invalid="true"><span id="boxUnchecked" class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Unchecked</span></label>
        <label class="ambar-checkbox"><input id="invalidChecked" class="ambar-checkbox__input" type="checkbox" checked aria-invalid="true"><span id="boxChecked" class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Checked</span></label>
        <label class="ambar-checkbox"><input id="invalidMixed" class="ambar-checkbox__input" type="checkbox" aria-invalid="true"><span id="boxMixed" class="ambar-checkbox__box" aria-hidden="true"></span><span class="ambar-checkbox__label">Mixed</span></label>`,
    });
    await page.evaluate(() => {
      document.getElementById("invalidMixed").indeterminate = true;
    });
    for (const [inputId, boxId] of [
      ["invalidUnchecked", "boxUnchecked"],
      ["invalidChecked", "boxChecked"],
      ["invalidMixed", "boxMixed"],
    ]) {
      const box = await page.locator(`#${boxId}`).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      expect(await cssValue(page, `#${boxId}`, "outline-color"), `${inputId} active invalid line`).toBe(
        await tokenColor(page, "--ambar-checkbox-error-line-color"),
      );
      await release(page);
    }
  });
}
