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
      <label class="ambar-checkbox">
        <input id="chkDone" class="ambar-checkbox__input" type="checkbox" checked disabled>
        <span id="chkDoneBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Done</span>
      </label>
      <article id="card" class="ambar-card" data-selected="true">
        <span id="badge" class="ambar-card__badge"><svg id="badgeMark" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor"/></svg>Selected</span>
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
    expect(await cssValue(page, "#btn", "outline-offset")).toBe("2px");

    await page.locator("#btn").hover();
    expect(await cssValue(page, "#btn", "background-color")).toBe(await tokenColor(page, "--ambar-button-primary-bg-hover"));
    const btnBox = await page.locator("#btn").boundingBox();
    await page.mouse.move(btnBox.x + btnBox.width / 2, btnBox.y + btnBox.height / 2);
    await page.mouse.down();
    expect(await cssValue(page, "#btn", "background-color")).toBe(await tokenColor(page, "--ambar-button-primary-bg-active"));
    await page.mouse.up();
    await page.locator("#btnSecondary").hover();
    expect(await cssValue(page, "#btnSecondary", "background-color")).toBe(await tokenColor(page, "--ambar-button-secondary-bg-hover"));
    expect(await cssValue(page, "#btnSecondary", "border-top-color")).toBe(await tokenColor(page, "--ambar-button-secondary-border-color-hover"));
    expect(await cssValue(page, "#btnDanger", "background-color")).toBe(await tokenColor(page, "--ambar-button-danger-bg"));
    expect(await cssValue(page, "#btnDanger", "background-color")).toBe("rgba(0, 0, 0, 0)");
    expect(await cssValue(page, "#btnDanger", "border-top-color")).toBe(await tokenColor(page, "--ambar-button-danger-border-color"));
    await page.locator("#btnDanger").hover();
    expect(await cssValue(page, "#btnDanger", "background-color")).toBe(await tokenColor(page, "--ambar-button-danger-bg-hover"));
    expect(await cssValue(page, "#btnDanger", "color")).toBe(await tokenColor(page, "--ambar-button-danger-color-hover"));
    const dangerBox = await page.locator("#btnDanger").boundingBox();
    await page.mouse.move(dangerBox.x + dangerBox.width / 2, dangerBox.y + dangerBox.height / 2);
    await page.mouse.down();
    expect(await cssValue(page, "#btnDanger", "background-color")).toBe(await tokenColor(page, "--ambar-button-danger-bg-active"));
    expect(await cssValue(page, "#btnDanger", "color")).toBe(await tokenColor(page, "--ambar-button-danger-color-active"));
    await page.mouse.up();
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
    expect(await cssValue(page, "#badge", "background-color")).toBe(await tokenColor(page, "--ambar-card-selected-marker-bg"));
    expect(await cssValue(page, "#badge", "border-top-color")).toBe(await tokenColor(page, "--ambar-card-selected-marker-border-color"));
    expect(await cssValue(page, "#badgeMark", "color")).toBe(await tokenColor(page, "--ambar-card-selected-marker-mark-color"));
    expect(await cssValue(page, "#chkDoneBox", "background-color")).toBe(await tokenColor(page, "--ambar-checkbox-disabled-bg"));
    expect(await cssValue(page, "#chkDoneBox", "border-right-color", "::after")).toBe(
      await tokenColor(page, "--ambar-checkbox-disabled-mark-color"),
    );
  });
}

for (const [outer, inner] of [["dark", "light"], ["light", "dark"]]) {
  test(`${inner} nested in ${outer}: amber button keeps the focus ring gap and nested ring colour`, async ({ page }) => {
    await setFixture(page, {
      theme: outer,
      files: [FILES.button],
      body: `<div id="scope" data-theme="${inner}"><button id="nestedBtn" class="ambar-button" type="button">Go</button></div>`,
    });
    await page.keyboard.press("Tab");
    expect(await activeId(page)).toBe("nestedBtn");
    const result = await page.evaluate(() => {
      const scope = document.getElementById("scope");
      const button = document.getElementById("nestedBtn");
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
      probe.style.color = "var(--ambar-button-focus-ring-color)";
      scope.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      const style = getComputedStyle(button);
      return {
        expected,
        color: style.outlineColor,
        width: style.outlineWidth,
        offset: style.outlineOffset,
        style: style.outlineStyle,
      };
    });
    expect(result.style).toBe("solid");
    expect(result.width).toBe("2px");
    expect(result.offset).toBe("2px");
    expect(result.color).toBe(result.expected);
  });
}

for (const theme of ["dark", "light"]) {
  test(`${theme}: default and explicit primary buttons and links get active fill`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const body = `
      <button id="btnDefault" class="ambar-button" type="button">Save</button>
      <button id="btnPrimary" class="ambar-button" type="button" data-variant="primary">Save</button>
      <a id="linkDefault" class="ambar-button" href="#go">Save</a>
      <a id="linkPrimary" class="ambar-button" data-variant="primary" href="#go">Save</a>
      <script>for (const link of document.querySelectorAll("a")) link.addEventListener("click", (event) => event.preventDefault());</script>`;
    await setFixture(page, { theme, files: [FILES.button], body });
    for (const id of ["btnDefault", "btnPrimary", "linkDefault", "linkPrimary"]) {
      const box = await page.locator(`#${id}`).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      expect(await cssValue(page, `#${id}`, "background-color"), `${id} active background`).toBe(
        await tokenColor(page, "--ambar-button-primary-bg-active"),
      );
      expect(await cssValue(page, `#${id}`, "color"), `${id} active label`).toBe(
        await tokenColor(page, "--ambar-button-primary-color-active"),
      );
      expect(await cssValue(page, `#${id}`, "border-top-color"), `${id} active border`).toBe(
        await tokenColor(page, "--ambar-button-primary-border-color-active"),
      );
      await page.mouse.up();
      await page.mouse.move(0, 0);
    }
  });

  test(`${theme}: selected interactive card keeps amber border on hover`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const body = `
      <a id="hoverCard" class="ambar-card" data-interactive="true" data-selected="true" href="#card">Selected</a>
      <article id="staticHoverCard" class="ambar-card" data-interactive="true" data-selected="true" data-hover>Selected</article>`;
    await setFixture(page, { theme, files: [FILES.card], body });
    await page.locator("#hoverCard").hover();
    expect(await cssValue(page, "#hoverCard", "border-top-color")).toBe(await tokenColor(page, "--ambar-card-selected-border-color"));
    expect(await cssValue(page, "#hoverCard", "background-color")).toBe(await tokenColor(page, "--ambar-card-hover-bg"));
    expect(await cssValue(page, "#staticHoverCard", "border-top-color")).toBe(
      await tokenColor(page, "--ambar-card-selected-border-color"),
    );
    expect(await cssValue(page, "#staticHoverCard", "background-color")).toBe(await tokenColor(page, "--ambar-card-hover-bg"));
  });

  test(`${theme}: invalid checkbox error border survives hover for unchecked, checked and indeterminate`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const body = `
      <label class="ambar-checkbox">
        <input id="invalidUnchecked" class="ambar-checkbox__input" type="checkbox" aria-invalid="true">
        <span id="boxUnchecked" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Unchecked</span>
      </label>
      <label class="ambar-checkbox">
        <input id="invalidChecked" class="ambar-checkbox__input" type="checkbox" checked aria-invalid="true">
        <span id="boxChecked" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Checked</span>
      </label>
      <label class="ambar-checkbox">
        <input id="invalidMixed" class="ambar-checkbox__input" type="checkbox" aria-invalid="true">
        <span id="boxMixed" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Mixed</span>
      </label>
      <label class="ambar-checkbox" data-hover>
        <input id="previewUnchecked" class="ambar-checkbox__input" type="checkbox" aria-invalid="true">
        <span id="boxPreview" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Preview</span>
      </label>`;
    await setFixture(page, { theme, files: [FILES.checkbox], body });
    await page.evaluate(() => {
      document.getElementById("invalidMixed").indeterminate = true;
    });
    for (const [inputId, boxId] of [
      ["invalidUnchecked", "boxUnchecked"],
      ["invalidChecked", "boxChecked"],
      ["invalidMixed", "boxMixed"],
    ]) {
      await page.locator(`label:has(#${inputId})`).hover();
      expect(await cssValue(page, `#${boxId}`, "border-top-color"), `${inputId} hover border`).toBe(
        await tokenColor(page, "--ambar-checkbox-border-color-error"),
      );
    }
    expect(await cssValue(page, "#boxPreview", "border-top-color"), "data-hover invalid border").toBe(
      await tokenColor(page, "--ambar-checkbox-border-color-error"),
    );
  });
}
