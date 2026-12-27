import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readCss = (file) => readFileSync(path.join(root, file), "utf8");
const tokensCss = readCss("src/foundations/tokens.css");
const checkIcon = readCss("node_modules/lucide-static/icons/check.svg")
  .replace(/<!--[\s\S]*?-->\s*/, "")
  .replace(/\sclass="[^"]*"/, ' class="ambar-icon"')
  .replace("<svg", '<svg id="badgeMark" aria-hidden="true"');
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
        <span id="badge" class="ambar-card__badge">${checkIcon}Selected</span>
      </article>
      <dialog id="dlg" class="ambar-dialog" closedby="any"><h2 class="ambar-dialog__title">Title</h2></dialog>`;
    await setFixture(page, {
      theme,
      files: [FILES.button, FILES.input, FILES.field, FILES.select, FILES.checkbox, FILES.card, FILES.dialog],
      body,
    });

    await page.keyboard.press("Tab");
    expect(await activeId(page)).toBe("btn");
    expect(await cssValue(page, "#btn", "outline-color")).toBe(
      await tokenColor(page, "--ambar-button-focus-ring-color-on-primary"),
    );
    expect(await cssValue(page, "#btn", "outline-width")).toBe("2px");
    expect(await cssValue(page, "#btn", "outline-offset")).toBe("0px");

    await page.locator("#btn").hover();
    expect(await cssValue(page, "#btn", "background-color")).toBe(await tokenColor(page, "--ambar-button-primary-bg-hover"));
    const btnBox = await page.locator("#btn").boundingBox();
    await page.mouse.move(btnBox.x + btnBox.width / 2, btnBox.y + btnBox.height / 2);
    await page.mouse.down();
    expect(await cssValue(page, "#btn", "background-color")).toBe(await tokenColor(page, "--ambar-button-primary-bg-active"));
    await page.mouse.up();
    await page.locator("#btnSecondary").hover();
    expect(await cssValue(page, "#btnSecondary", "background-color")).toBe(await tokenColor(page, "--ambar-button-secondary-bg-hover"));
    expect(await cssValue(page, "#btnDanger", "background-color")).toBe(await tokenColor(page, "--ambar-button-danger-bg"));
    expect(await cssValue(page, "#btnDanger", "border-top-color")).toBe(await tokenColor(page, "--ambar-button-border-color"));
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
    expect(await cssValue(page, "#inpErr", "outline-color")).toBe(await tokenColor(page, "--ambar-input-error-line-color"));
    expect(await cssValue(page, "#inpDis", "background-color")).toBe(await tokenColor(page, "--ambar-input-disabled-bg"));
    expect(await cssValue(page, "#inpDis", "color")).toBe(await tokenColor(page, "--ambar-input-disabled-color"));

    expect(await cssValue(page, "#selErr", "outline-color")).toBe(await tokenColor(page, "--ambar-select-error-line-color"));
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
    expect(await cssValue(page, "#badge", "border-top-width")).toBe("0px");
    expect(await cssValue(page, "#badgeMark", "color")).toBe(await tokenColor(page, "--ambar-card-selected-marker-mark-color"));
    expect(await cssValue(page, "#chkDoneBox", "background-color")).toBe(await tokenColor(page, "--ambar-checkbox-disabled-bg"));
    expect(await cssValue(page, "#chkDone", "cursor")).toBe("not-allowed");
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
      probe.style.color = "var(--ambar-button-focus-ring-color-on-primary)";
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
    expect(result.offset).toBe("0px");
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
      expect(await cssValue(page, `#${id}`, "border-top-color"), `${id} border stays transparent`).toBe(
        await tokenColor(page, "--ambar-button-border-color"),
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
      expect(await cssValue(page, `#${boxId}`, "outline-color"), `${inputId} hover error line`).toBe(
        await tokenColor(page, "--ambar-checkbox-error-line-color"),
      );
    }
    expect(await cssValue(page, "#boxPreview", "outline-color"), "data-hover invalid line").toBe(
      await tokenColor(page, "--ambar-checkbox-error-line-color"),
    );
  });
}

for (const theme of ["dark", "light"]) {
  test(`${theme}: control lines stay muted at rest and hover, then hand off to focus, error, checked or disabled`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await setFixture(page, {
      theme,
      files: [FILES.input, FILES.textarea, FILES.select, FILES.checkbox, FILES.radio],
      body: `
        <input id="inp" class="ambar-input" type="text" value="ok">
        <textarea id="ta" class="ambar-textarea" rows="3">ok</textarea>
        <select id="sel" class="ambar-select"><option>A</option></select>
        <label id="radLabel" class="ambar-radio">
          <input id="rad" class="ambar-radio__input" type="radio" name="state-radio">
          <span id="radMark" class="ambar-radio__mark" aria-hidden="true"></span>
          <span class="ambar-radio__label">Unchecked</span>
        </label>
        <label class="ambar-radio">
          <input id="radChecked" class="ambar-radio__input" type="radio" name="state-radio" checked>
          <span id="radCheckedMark" class="ambar-radio__mark" aria-hidden="true"></span>
          <span class="ambar-radio__label">Checked</span>
        </label>
        <label id="chkLabel" class="ambar-checkbox">
          <input id="chk" class="ambar-checkbox__input" type="checkbox">
          <span id="chkBox" class="ambar-checkbox__box" aria-hidden="true"></span>
          <span class="ambar-checkbox__label">Unchecked</span>
        </label>
        <label class="ambar-checkbox">
          <input id="checked" class="ambar-checkbox__input" type="checkbox" checked>
          <span id="checkedBox" class="ambar-checkbox__box" aria-hidden="true"></span>
          <span class="ambar-checkbox__label">Checked</span>
        </label>
        <label class="ambar-checkbox">
          <input id="mixed" class="ambar-checkbox__input" type="checkbox">
          <span id="mixedBox" class="ambar-checkbox__box" aria-hidden="true"></span>
          <span class="ambar-checkbox__label">Mixed</span>
        </label>`,
    });
    await page.evaluate(() => {
      document.getElementById("mixed").indeterminate = true;
    });
    const lineColor = await tokenColor(page, "--ambar-color-control");
    expect(lineColor).toBe(await tokenColor(page, "--ambar-color-muted-text"));
    for (const [selector, token] of [
      ["#inp", "--ambar-input-border-color"],
      ["#ta", "--ambar-textarea-border-color"],
      ["#sel", "--ambar-select-border-color"],
      ["#chkBox", "--ambar-checkbox-border-color"],
      ["#radMark", "--ambar-radio-border-color"],
    ]) {
      expect(await cssValue(page, selector, "border-top-color"), `${selector} rest line`).toBe(lineColor);
      expect(await tokenColor(page, token), `${token} role`).toBe(lineColor);
    }
    expect(await cssValue(page, "#chkBox", "background-color")).toBe(await tokenColor(page, "--ambar-color-field"));
    expect(await cssValue(page, "#ta", "background-color")).toBe(await tokenColor(page, "--ambar-color-field"));
    expect(await cssValue(page, "#radMark", "background-color")).toBe(await tokenColor(page, "--ambar-color-field"));

    await page.locator("#inp").hover();
    expect(await cssValue(page, "#inp", "border-top-color"), "input hover keeps line").toBe(lineColor);
    expect(await cssValue(page, "#inp", "background-color"), "input hover fill").toBe(await tokenColor(page, "--ambar-input-bg-hover"));
    await page.locator("#ta").hover();
    expect(await cssValue(page, "#ta", "border-top-color"), "textarea hover keeps line").toBe(lineColor);
    expect(await cssValue(page, "#ta", "background-color"), "textarea hover fill").toBe(await tokenColor(page, "--ambar-textarea-bg-hover"));
    await page.locator("#sel").hover();
    expect(await cssValue(page, "#sel", "border-top-color"), "select hover keeps line").toBe(lineColor);
    expect(await cssValue(page, "#sel", "background-color"), "select hover fill").toBe(await tokenColor(page, "--ambar-select-bg-hover"));
    await page.evaluate(() => document.getElementById("radLabel").setAttribute("data-hover", ""));
    expect(await cssValue(page, "#radMark", "border-top-color"), "radio hover keeps line").toBe(lineColor);
    expect(await cssValue(page, "#radMark", "background-color"), "radio hover fill").toBe(await tokenColor(page, "--ambar-radio-bg-hover"));
    await page.evaluate(() => document.getElementById("radLabel").removeAttribute("data-hover"));
    await page.evaluate(() => document.getElementById("chkLabel").setAttribute("data-hover", ""));
    expect(await cssValue(page, "#chkBox", "border-top-color"), "checkbox hover keeps line").toBe(lineColor);
    expect(await cssValue(page, "#chkBox", "background-color"), "checkbox hover fill").toBe(
      await tokenColor(page, "--ambar-checkbox-bg-hover"),
    );
    await page.evaluate(() => document.getElementById("chkLabel").removeAttribute("data-hover"));
    await page.mouse.move(0, 0);

    for (const id of ["inp", "ta", "sel"]) await page.locator(`#${id}`).evaluate((element) => element.setAttribute("data-focus", ""));
    await page.evaluate(() => document.getElementById("radLabel").setAttribute("data-focus", ""));
    await page.evaluate(() => document.getElementById("chkLabel").setAttribute("data-focus", ""));
    for (const [selector, color] of [
      ["#inp", "--ambar-input-focus-ring-color"],
      ["#ta", "--ambar-textarea-focus-ring-color"],
      ["#sel", "--ambar-select-focus-ring-color"],
      ["#radMark", "--ambar-radio-focus-ring-color"],
      ["#chkBox", "--ambar-checkbox-focus-ring-color"],
    ]) {
      expect(await cssValue(page, selector, "outline-width"), `${selector} focus width`).toBe("2px");
      expect(await cssValue(page, selector, "outline-color"), `${selector} focus color`).toBe(await tokenColor(page, color));
      expect(await cssValue(page, selector, "border-top-color"), `${selector} focus hides rest line`).toBe(
        await tokenColor(page, "--ambar-transparent"),
      );
    }
    for (const id of ["inp", "ta", "sel"]) await page.locator(`#${id}`).evaluate((element) => element.removeAttribute("data-focus"));
    await page.evaluate(() => document.getElementById("radLabel").removeAttribute("data-focus"));
    await page.evaluate(() => document.getElementById("chkLabel").removeAttribute("data-focus"));

    for (const id of ["inp", "ta", "sel", "rad"]) await page.locator(`#${id}`).evaluate((element) => element.setAttribute("aria-invalid", "true"));
    await page.locator("#chk").evaluate((element) => element.setAttribute("aria-invalid", "true"));
    for (const [selector, color] of [
      ["#inp", "--ambar-input-error-line-color"],
      ["#ta", "--ambar-textarea-error-line-color"],
      ["#sel", "--ambar-select-error-line-color"],
      ["#radMark", "--ambar-radio-error-line-color"],
      ["#chkBox", "--ambar-checkbox-error-line-color"],
    ]) {
      expect(await cssValue(page, selector, "outline-width"), `${selector} invalid width`).toBe("2px");
      expect(await cssValue(page, selector, "outline-color"), `${selector} invalid color`).toBe(await tokenColor(page, color));
      expect(await cssValue(page, selector, "border-top-color"), `${selector} invalid hides rest line`).toBe(
        await tokenColor(page, "--ambar-transparent"),
      );
    }
    for (const id of ["inp", "ta", "sel", "rad", "chk"]) await page.locator(`#${id}`).evaluate((element) => element.removeAttribute("aria-invalid"));

    for (const id of ["checkedBox", "mixedBox"]) {
      expect(await cssValue(page, `#${id}`, "border-top-color"), `${id} checked has no grey line`).toBe(
        await tokenColor(page, "--ambar-transparent"),
      );
      expect(await cssValue(page, `#${id}`, "background-color"), `${id} checked fill`).toBe(
        await tokenColor(page, "--ambar-checkbox-checked-bg"),
      );
    }
    expect(await cssValue(page, "#radCheckedMark", "border-top-color"), "checked radio has no grey line").toBe(
      await tokenColor(page, "--ambar-transparent"),
    );
    expect(await cssValue(page, "#radCheckedMark", "background-color"), "checked radio fill").toBe(
      await tokenColor(page, "--ambar-radio-checked-bg"),
    );

    await page.evaluate(() => {
      for (const id of ["inp", "ta", "sel", "rad", "radChecked", "chk"]) document.getElementById(id).disabled = true;
    });
    for (const [selector, token] of [
      ["#inp", "--ambar-input-disabled-border-color"],
      ["#ta", "--ambar-textarea-disabled-border-color"],
      ["#sel", "--ambar-select-disabled-border-color"],
      ["#radMark", "--ambar-radio-disabled-border-color"],
      ["#radCheckedMark", "--ambar-radio-disabled-border-color"],
      ["#chkBox", "--ambar-checkbox-disabled-border-color"],
    ]) {
      const disabledLine = await tokenColor(page, token);
      expect(await cssValue(page, selector, "border-top-color"), `${selector} disabled line`).toBe(disabledLine);
      expect(disabledLine, `${token} is fainter than the rest line`).not.toBe(lineColor);
    }
  });
}

for (const theme of ["dark", "light"]) {
  for (const mode of ["default", "prefers-contrast", "forced-colors"]) {
    test(`${theme} ${mode}: disabled invalid input and select keep the disabled line without an error outline`, async ({ page }) => {
      const media = mode === "prefers-contrast" ? { contrast: "more" } : mode === "forced-colors" ? { forcedColors: "active" } : {};
      await page.emulateMedia({ reducedMotion: "reduce", ...media });
      await setFixture(page, {
        theme,
        files: [FILES.input, FILES.select],
        body: `
          <form id="invalidForm">
            <input id="inpUserInvalid" class="ambar-input" type="text" required>
            <select id="selUserInvalid" class="ambar-select" required><option value="">Choose</option><option value="A">A</option></select>
            <button id="submit" type="submit">Check</button>
          </form>
          <input id="inpInvalid" class="ambar-input" type="text" aria-invalid="true">
          <select id="selInvalid" class="ambar-select" aria-invalid="true"><option>A</option></select>
          <input id="inpDisabledInvalid" class="ambar-input" type="text" aria-invalid="true" disabled>
          <select id="selDisabledInvalid" class="ambar-select" aria-invalid="true" disabled><option>A</option></select>
          <input id="inpDisabled" class="ambar-input" type="text" disabled>
          <select id="selDisabled" class="ambar-select" disabled><option>A</option></select>`,
      });
      await page.evaluate(() => {
        document.getElementById("invalidForm").addEventListener("submit", (event) => event.preventDefault());
      });
      await page.locator("#submit").click();
      const read = () =>
        page.evaluate(() =>
          Object.fromEntries(
            ["inpUserInvalid", "selUserInvalid", "inpInvalid", "selInvalid", "inpDisabledInvalid", "selDisabledInvalid", "inpDisabled", "selDisabled"].map(
              (id) => {
                const element = document.getElementById(id);
                const style = getComputedStyle(element);
                return [
                  id,
                  {
                    userInvalid: element.matches(":user-invalid"),
                    outlineStyle: style.outlineStyle,
                    outlineWidth: style.outlineWidth,
                    borderTopColor: style.borderTopColor,
                  },
                ];
              },
            ),
          ),
        );
      const result = await read();
      expect(result.inpUserInvalid.userInvalid, "input :user-invalid setup").toBe(true);
      expect(result.selUserInvalid.userInvalid, "select :user-invalid setup").toBe(true);
      for (const id of ["inpUserInvalid", "selUserInvalid", "inpInvalid", "selInvalid"]) {
        expect(result[id].outlineStyle, `${id} error outline style`).toBe("solid");
        expect(result[id].outlineWidth, `${id} error outline width`).toBe("2px");
      }
      for (const [invalidId, disabledId] of [
        ["inpDisabledInvalid", "inpDisabled"],
        ["selDisabledInvalid", "selDisabled"],
      ]) {
        expect(
          result[invalidId].outlineStyle === "none" || result[invalidId].outlineWidth === "0px",
          `${invalidId} must not show an error outline`,
        ).toBe(true);
        expect(result[invalidId].borderTopColor, `${invalidId} keeps the disabled line`).toBe(result[disabledId].borderTopColor);
        expect(result[invalidId].borderTopColor, `${invalidId} disabled line is visible`).not.toBe("rgba(0, 0, 0, 0)");
      }
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        document.getElementById("inpUserInvalid").disabled = true;
        document.getElementById("selUserInvalid").disabled = true;
      });
      const afterDisable = await read();
      for (const [id, disabledId] of [
        ["inpUserInvalid", "inpDisabled"],
        ["selUserInvalid", "selDisabled"],
      ]) {
        expect(
          afterDisable[id].outlineStyle === "none" || afterDisable[id].outlineWidth === "0px",
          `${id} disabled :user-invalid branch has no outline`,
        ).toBe(true);
        expect(afterDisable[id].borderTopColor, `${id} disabled user-invalid line`).toBe(afterDisable[disabledId].borderTopColor);
      }
    });
  }
}
