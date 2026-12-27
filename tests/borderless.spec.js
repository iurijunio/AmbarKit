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
const ALL_FILES = componentNames.map((name) => FILES[name]);

async function setFixture(page, { theme = "dark", files = ALL_FILES, body = "" }) {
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

function ratio(first, second) {
  const luminance = (value) => {
    const [r, g, b] = value
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map((channel) => {
        const c = Number(channel) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const REST_BODY = `
  <button id="btnPrimary" class="ambar-button" type="button">Save</button>
  <button id="btnSecondary" class="ambar-button" type="button" data-variant="secondary">Cancel</button>
  <button id="btnGhost" class="ambar-button" type="button" data-variant="ghost">Skip</button>
  <button id="btnDanger" class="ambar-button" type="button" data-variant="danger">Delete</button>
  <button id="btnDisabled" class="ambar-button" type="button" disabled>Off</button>
  <input id="inp" class="ambar-input" type="text" value="ok">
  <textarea id="ta" class="ambar-textarea" rows="3">Message</textarea>
  <select id="sel" class="ambar-select"><option>A</option></select>
  <label class="ambar-radio">
    <input class="ambar-radio__input" type="radio" name="rest-radio">
    <span id="radMark" class="ambar-radio__mark" aria-hidden="true"></span>
    <span class="ambar-radio__label">Unchecked</span>
  </label>
  <label class="ambar-radio">
    <input class="ambar-radio__input" type="radio" name="rest-radio" checked>
    <span id="radMarkChecked" class="ambar-radio__mark" aria-hidden="true"></span>
    <span class="ambar-radio__label">Checked</span>
  </label>
  <label class="ambar-checkbox">
    <input class="ambar-checkbox__input" type="checkbox">
    <span id="chkBox" class="ambar-checkbox__box" aria-hidden="true"></span>
    <span class="ambar-checkbox__label">Unchecked</span>
  </label>
  <label class="ambar-checkbox">
    <input class="ambar-checkbox__input" type="checkbox" checked>
    <span id="chkBoxChecked" class="ambar-checkbox__box" aria-hidden="true"></span>
    <span class="ambar-checkbox__label">Checked</span>
  </label>
  <label class="ambar-switch">
    <input class="ambar-switch__input" type="checkbox" role="switch">
    <span id="swTrack" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
    <span class="ambar-switch__label">Off</span>
  </label>
  <label class="ambar-switch">
    <input class="ambar-switch__input" type="checkbox" role="switch" checked>
    <span id="swTrackChecked" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
    <span class="ambar-switch__label">On</span>
  </label>
  <article id="card" class="ambar-card" tabindex="0">Card</article>
  <dialog id="dlg" class="ambar-dialog" open>Dialog</dialog>
  <div id="tip" class="ambar-tooltip" role="tooltip" popover="manual" data-open="true">Tip</div>`;

for (const theme of ["dark", "light"]) {
  test(`${theme}: only input, select, textarea, unchecked checkbox and unchecked radio have a 1px control line at rest`, async ({ page }) => {
    await setFixture(page, { theme, body: REST_BODY });
    const lineTokens = {
      "#inp": "--ambar-input-border-color",
      "#ta": "--ambar-textarea-border-color",
      "#sel": "--ambar-select-border-color",
      "#chkBox": "--ambar-checkbox-border-color",
      "#radMark": "--ambar-radio-border-color",
    };
    for (const [selector, token] of Object.entries(lineTokens)) {
      const style = await page.locator(selector).evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          borderWidth: computed.borderTopWidth,
          borderColor: computed.borderTopColor,
          outlineStyle: computed.outlineStyle,
          outlineWidth: computed.outlineWidth,
        };
      });
      expect(style.borderWidth, `${selector} rest line width`).toBe("1px");
      expect(style.borderColor, `${selector} rest line color`).toBe(await tokenColor(page, token));
      expect(style.borderColor, `${selector} uses muted text`).toBe(await tokenColor(page, "--ambar-color-muted-text"));
      expect(style.outlineStyle === "none" || style.outlineWidth === "0px", `${selector} rest outline`).toBe(true);
    }
    expect(await cssValue(page, "#chkBox", "background-color")).toBe(await tokenColor(page, "--ambar-color-field"));
    expect(await cssValue(page, "#ta", "background-color")).toBe(await tokenColor(page, "--ambar-color-field"));
    expect(await cssValue(page, "#radMark", "background-color")).toBe(await tokenColor(page, "--ambar-color-field"));
    const selectors = [
      "#btnPrimary",
      "#btnSecondary",
      "#btnGhost",
      "#btnDanger",
      "#btnDisabled",
      "#chkBoxChecked",
      "#radMarkChecked",
      "#swTrack",
      "#swTrackChecked",
      "#card",
      "#dlg",
      "#tip",
    ];
    for (const selector of selectors) {
      const style = await page.locator(selector).evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          borderWidth: computed.borderTopWidth,
          borderColor: computed.borderTopColor,
          outlineStyle: computed.outlineStyle,
          outlineWidth: computed.outlineWidth,
          boxShadow: computed.boxShadow,
        };
      });
      const borderInvisible = style.borderWidth === "0px" || /rgba\([^)]*,\s*0\)/.test(style.borderColor);
      expect(borderInvisible, `${selector} rest border (${style.borderWidth} ${style.borderColor})`).toBe(true);
      expect(style.outlineStyle === "none" || style.outlineWidth === "0px", `${selector} rest outline`).toBe(true);
    }
    expect(await cssValue(page, "#tip", "box-shadow")).toBe("none");
  });

  test(`${theme}: focus is one 2px line with zero gap and no second border`, async ({ page }) => {
    const body = `
      <button id="btn" class="ambar-button" type="button" data-focus>Save</button>
      <input id="inp" class="ambar-input" data-focus />
      <input id="inpErr" class="ambar-input" aria-invalid="true" data-focus />
      <textarea id="ta" class="ambar-textarea" data-focus>Focus</textarea>
      <textarea id="taErr" class="ambar-textarea" aria-invalid="true" data-focus>Invalid</textarea>
      <select id="sel" class="ambar-select" data-focus><option>A</option></select>
      <label class="ambar-radio" data-focus>
        <input class="ambar-radio__input" type="radio" name="focus-radio-off">
        <span id="rad" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Unchecked</span>
      </label>
      <label class="ambar-radio" data-focus>
        <input class="ambar-radio__input" type="radio" name="focus-radio-on" checked>
        <span id="radChecked" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Checked</span>
      </label>
      <label class="ambar-radio" data-focus>
        <input class="ambar-radio__input" type="radio" name="focus-radio-err" aria-invalid="true">
        <span id="radErr" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Invalid</span>
      </label>
      <label class="ambar-checkbox" data-focus>
        <input class="ambar-checkbox__input" type="checkbox" checked>
        <span id="chk" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Checked</span>
      </label>
      <label class="ambar-checkbox" data-focus>
        <input class="ambar-checkbox__input" type="checkbox" aria-invalid="true">
        <span id="chkErr" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Invalid</span>
      </label>
      <label class="ambar-switch" data-focus>
        <input class="ambar-switch__input" type="checkbox" role="switch">
        <span id="swFocusOff" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
        <span class="ambar-switch__label">Off</span>
      </label>
      <label class="ambar-switch" data-focus>
        <input class="ambar-switch__input" type="checkbox" role="switch" checked>
        <span id="swFocusOn" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
        <span class="ambar-switch__label">On</span>
      </label>
      <label class="ambar-switch" data-focus>
        <input class="ambar-switch__input" type="checkbox" role="switch" checked aria-label="Icon switch">
        <span id="swFocusIcon" class="ambar-switch__track" aria-hidden="true"><svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg><svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg><span class="ambar-switch__thumb"></span></span>
      </label>
      <a id="card" class="ambar-card" data-interactive="true" data-selected="true" data-focus href="#/components/card">Selected card</a>`;
    await setFixture(page, { theme, body });
    const regularFocus = await tokenColor(page, "--ambar-focus-ring-color");
    const onPrimaryFocus = await tokenColor(page, "--ambar-color-focus-on-primary");
    const focusBySelector = {
      "#btn": onPrimaryFocus,
      "#inp": regularFocus,
      "#inpErr": regularFocus,
      "#ta": regularFocus,
      "#taErr": regularFocus,
      "#sel": regularFocus,
      "#chk": onPrimaryFocus,
      "#chkErr": regularFocus,
      "#rad": regularFocus,
      "#radChecked": onPrimaryFocus,
      "#radErr": regularFocus,
      "#swFocusOff": regularFocus,
      "#swFocusOn": onPrimaryFocus,
      "#swFocusIcon": regularFocus,
      "#card": regularFocus,
    };
    for (const selector of Object.keys(focusBySelector)) {
      const style = await page.locator(selector).evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          outlineStyle: computed.outlineStyle,
          outlineWidth: computed.outlineWidth,
          outlineOffset: computed.outlineOffset,
          outlineColor: computed.outlineColor,
          borderWidth: computed.borderTopWidth,
          borderColor: computed.borderTopColor,
        };
      });
      expect(style.outlineStyle, `${selector} focus style`).toBe("solid");
      expect(style.outlineWidth, `${selector} focus width`).toBe("2px");
      expect(style.outlineOffset, `${selector} focus gap`).toBe("0px");
      expect(style.outlineColor, `${selector} focus color`).toBe(focusBySelector[selector]);
      const borderInvisible = style.borderWidth === "0px" || /rgba\([^)]*,\s*0\)/.test(style.borderColor);
      expect(borderInvisible, `${selector} border hidden while focused`).toBe(true);
    }
  });

  test(`${theme}: prefers-contrast more keeps a neutral control edge`, async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    await setFixture(page, { theme, body: REST_BODY });
    const expected = await tokenColor(page, "--ambar-color-control");
    for (const selector of ["#btnPrimary", "#btnSecondary", "#inp", "#ta", "#sel", "#chkBox", "#radMark"]) {
      expect(await cssValue(page, selector, "border-top-color"), `${selector} contrast edge`).toBe(expected);
    }
    expect(await cssValue(page, "#chkBoxChecked", "border-top-color"), "checked checkbox has no grey line in contrast").toBe(
      await tokenColor(page, "--ambar-transparent"),
    );
    expect(await cssValue(page, "#radMarkChecked", "border-top-color"), "checked radio has no grey line in contrast").toBe(
      await tokenColor(page, "--ambar-transparent"),
    );
    expect(await cssValue(page, "#swTrack", "box-shadow"), "switch edge in contrast").toContain(expected);
    expect(await cssValue(page, "#inp", "border-top-color")).toBe(expected);
  });
}

for (const theme of ["dark", "light"]) {
  test(`${theme}: amber-filled components use the on-primary focus token and neutral ones the regular token`, async ({ page }) => {
    const body = `
      <button id="primaryDefault" class="ambar-button" type="button" data-focus>Save</button>
      <button id="primaryExplicit" class="ambar-button" type="button" data-variant="primary" data-focus>Save</button>
      <button id="secondary" class="ambar-button" type="button" data-variant="secondary" data-focus>Cancel</button>
      <button id="ghost" class="ambar-button" type="button" data-variant="ghost" data-focus>Skip</button>
      <button id="danger" class="ambar-button" type="button" data-variant="danger" data-focus>Delete</button>
      <input id="input" class="ambar-input" type="text" value="x" data-focus>
      <textarea id="textarea" class="ambar-textarea" data-focus>Text</textarea>
      <select id="select" class="ambar-select" data-focus><option>A</option></select>
      <label class="ambar-radio" data-focus>
        <input id="radioUnchecked" class="ambar-radio__input" type="radio" name="amber-radio-off">
        <span id="radioUncheckedMark" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Unchecked</span>
      </label>
      <label class="ambar-radio" data-focus>
        <input id="radioChecked" class="ambar-radio__input" type="radio" name="amber-radio-on" checked>
        <span id="radioCheckedMark" class="ambar-radio__mark" aria-hidden="true"></span>
        <span class="ambar-radio__label">Checked</span>
      </label>
      <label class="ambar-checkbox" data-focus>
        <input id="unchecked" class="ambar-checkbox__input" type="checkbox">
        <span id="uncheckedBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Unchecked</span>
      </label>
      <label class="ambar-checkbox" data-focus>
        <input id="checked" class="ambar-checkbox__input" type="checkbox" checked>
        <span id="checkedBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Checked</span>
      </label>
      <label class="ambar-checkbox" data-focus>
        <input id="mixed" class="ambar-checkbox__input" type="checkbox">
        <span id="mixedBox" class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Mixed</span>
      </label>
      <label class="ambar-switch" data-focus>
        <input class="ambar-switch__input" type="checkbox" role="switch">
        <span id="swUnchecked" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
        <span class="ambar-switch__label">Off</span>
      </label>
      <label class="ambar-switch" data-focus>
        <input class="ambar-switch__input" type="checkbox" role="switch" checked>
        <span id="swChecked" class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
        <span class="ambar-switch__label">On</span>
      </label>
      <label class="ambar-switch" data-focus>
        <input class="ambar-switch__input" type="checkbox" role="switch" checked aria-label="Icon switch">
        <span id="swCheckedIcon" class="ambar-switch__track" aria-hidden="true"><svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg><svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg><span class="ambar-switch__thumb"></span></span>
      </label>
      <a id="card" class="ambar-card" data-interactive="true" data-focus href="#/components/card">Card</a>`;
    await setFixture(page, { theme, body });
    await page.evaluate(() => {
      document.getElementById("mixed").indeterminate = true;
    });
    const regular = await tokenColor(page, "--ambar-color-focus");
    const onPrimary = await tokenColor(page, "--ambar-color-focus-on-primary");
    for (const id of ["primaryDefault", "primaryExplicit"]) {
      expect(await cssValue(page, `#${id}`, "outline-color"), `${id} on-primary focus`).toBe(onPrimary);
    }
    for (const id of ["checkedBox", "mixedBox", "radioCheckedMark", "swChecked"]) {
      expect(await cssValue(page, `#${id}`, "outline-color"), `${id} on-primary focus`).toBe(onPrimary);
    }
    for (const id of ["secondary", "ghost", "danger", "input", "textarea", "select", "uncheckedBox", "radioUncheckedMark", "swUnchecked", "swCheckedIcon", "card"]) {
      expect(await cssValue(page, `#${id}`, "outline-color"), `${id} regular focus`).toBe(regular);
    }
    await page.goto(`/?theme=${theme}#/components/button`);
    await page.evaluate(() => document.fonts.ready);
    await page.keyboard.press("Tab");
    const catalogFocus = await page.evaluate(() => getComputedStyle(document.activeElement).outlineColor);
    expect(catalogFocus, "catalog chrome regular focus").toBe(regular);
  });
}

test("dark: hovered interactive card keeps its controls above its surface", async ({ page }) => {
  await setFixture(page, {
    theme: "dark",
    files: [FILES.card, FILES.button, FILES.input],
    body: `<a id="card" class="ambar-card" data-interactive="true" data-hover href="#card">
      <button id="btn" class="ambar-button" type="button" data-variant="secondary">Compare</button>
      <input id="inp" class="ambar-input" type="text" value="x">
    </a>`,
  });
  const cardBg = await cssValue(page, "#card", "background-color");
  const btnBg = await cssValue(page, "#btn", "background-color");
  const fieldBg = await cssValue(page, "#inp", "background-color");
  expect(cardBg).toBe(await tokenColor(page, "--ambar-card-hover-bg"));
  expect(btnBg).toBe(await tokenColor(page, "--ambar-color-secondary"));
  expect(fieldBg).toBe(await tokenColor(page, "--ambar-color-field"));
  expect(ratio(fieldBg, cardBg)).toBeGreaterThan(1.1);
  expect(ratio(btnBg, cardBg)).toBeGreaterThan(1.1);
});

test("catalog chrome focus uses the same 2px zero-gap line", async ({ page }) => {
  await page.goto("/?theme=dark#/components/button");
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.press("Tab");
  const readRing = () =>
    page.evaluate(() => {
      const style = getComputedStyle(document.activeElement);
      return { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset };
    });
  expect(await readRing()).toEqual({ style: "solid", width: "2px", offset: "0px" });
  await page.locator(".table-wrap").focus();
  expect(await readRing()).toEqual({ style: "solid", width: "2px", offset: "0px" });
});
