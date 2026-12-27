import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const tokensCss = read("src/foundations/tokens.css");
const FILES = {
  input: "src/components/input/input.css",
  button: "src/components/button/button.css",
  field: "src/components/field/field.css",
};
const SVG = `<svg class="ambar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

async function setFixture(page, { theme = "dark", files = [], body = "" }) {
  const styles = [tokensCss, ...files.map((file) => read(file))].join("\n");
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><style>${styles}</style></head><body>${body}</body></html>`,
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

test("touch action target is 44px wide with matching reserved space and does not steal taps from the input or nearby fields", async ({ browser }) => {
  const orders = [
    ["input-first", [FILES.input, FILES.button]],
    ["button-first", [FILES.button, FILES.input]],
  ];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  const results = {};
  try {
    for (const [order, files] of orders) {
      await setFixture(page, {
        files,
        body: `
          <div id="standaloneWrap" style="width:320px"><button id="standalone" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Standalone">${SVG}</button></div>
          ${["sm", "md", "lg"]
            .map(
              (size) => `
            <div id="${order}Group-${size}" class="ambar-input-group" style="width:320px">
              ${SVG}
              <input id="${order}Input-${size}" class="ambar-input" data-size="${size}" type="text" value="Amber Studio" aria-label="${size} field">
              <button id="${order}Action-${size}" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="${size} clear">${SVG}</button>
            </div>`,
            )
            .join("")}`,
      });
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
      results[order] = await page.evaluate((key) => {
        const rect = (id) => document.getElementById(id).getBoundingClientRect();
        const standaloneRect = rect("standalone");
        const standaloneStyle = getComputedStyle(document.getElementById("standalone"));
        const standaloneHit = parseFloat(getComputedStyle(document.getElementById("standalone"), "::after").height);
        const standaloneExtension = Math.max(0, (standaloneHit - standaloneRect.height) / 2);
        return {
          standaloneExtension,
          sizes: Object.fromEntries(
            ["sm", "md", "lg"].map((size) => {
              const group = document.getElementById(`${key}Group-${size}`);
              const input = document.getElementById(`${key}Input-${size}`);
              const button = document.getElementById(`${key}Action-${size}`);
              const groupRect = group.getBoundingClientRect();
              const inputRect = input.getBoundingClientRect();
              const buttonRect = button.getBoundingClientRect();
              const inputStyle = getComputedStyle(input);
              const pseudo = getComputedStyle(button, "::after");
              const contentRight = inputRect.right - parseFloat(inputStyle.borderRightWidth) - parseFloat(inputStyle.paddingRight);
              const y = inputRect.top + inputRect.height / 2;
              const buttonLeft = buttonRect.left;
              const contentPoint = document.elementFromPoint(contentRight - 2, y)?.id ?? "";
              const buttonLeftPoint = document.elementFromPoint(buttonLeft - 1, y)?.id ?? "";
              const buttonCenter = document.elementFromPoint(buttonRect.left + buttonRect.width / 2, y)?.id ?? "";
              return [
                size,
                {
                  groupHeight: groupRect.height,
                  inputHeight: inputRect.height,
                  buttonWidth: buttonRect.width,
                  buttonHeight: buttonRect.height,
                  paddingRight: inputStyle.paddingRight,
                  contentGap: buttonRect.left - contentRight,
                  pseudoWidth: pseudo.width,
                  pseudoHeight: pseudo.height,
                  pseudoExtension: Math.max(0, (parseFloat(pseudo.height) - groupRect.height) / 2),
                  contentPoint,
                  buttonLeftPoint,
                  buttonCenter,
                  inputId: input.id,
                  buttonId: button.id,
                },
              ];
            }),
          ),
        };
      }, order);
      const touchResult = results[order];
      for (const [size, item] of Object.entries(touchResult.sizes)) {
        expect(item.inputHeight, `${order} ${size} height`).toBe({ sm: 32, md: 40, lg: 48 }[size]);
        expect(item.groupHeight, `${order} ${size} group height`).toBe(item.inputHeight);
        expect(item.buttonWidth, `${order} ${size} target width`).toBe(44);
        expect(item.buttonHeight, `${order} ${size} button height`).toBe(26);
        expect(item.paddingRight, `${order} ${size} reserved end padding`).toBe("60px");
        expect(Math.abs(item.contentGap - 7), `${order} ${size} text gap`).toBeLessThanOrEqual(0.5);
        expect(item.pseudoWidth, `${order} ${size} hit width`).toBe("44px");
        expect(item.pseudoHeight, `${order} ${size} hit height`).toBe("44px");
        expect(item.pseudoExtension, `${order} ${size} vertical hit extension`).toBeLessThanOrEqual(touchResult.standaloneExtension + 0.5);
        expect(item.pseudoExtension, `${order} ${size} vertical hit extension`).toBeLessThanOrEqual(6);
        expect(item.contentPoint, `${order} ${size} text area tap`).toBe(item.inputId);
        expect(item.buttonLeftPoint, `${order} ${size} gap tap`).toBe(item.inputId);
        expect(item.buttonCenter, `${order} ${size} action tap`).toBe(item.buttonId);
      }
    }
    expect(results["button-first"].standaloneExtension).toBe(results["input-first"].standaloneExtension);
    for (const size of ["sm", "md", "lg"]) {
      const pick = (item) => ({
        groupHeight: item.groupHeight,
        inputHeight: item.inputHeight,
        buttonWidth: item.buttonWidth,
        buttonHeight: item.buttonHeight,
        paddingRight: item.paddingRight,
        contentGap: item.contentGap,
        pseudoWidth: item.pseudoWidth,
        pseudoHeight: item.pseudoHeight,
        pseudoExtension: item.pseudoExtension,
      });
      expect(pick(results["button-first"].sizes[size]), `${size} order independent`).toEqual(
        pick(results["input-first"].sizes[size]),
      );
    }
  } finally {
    await context.close();
  }
});

test("coarse field gap keeps the action hit area off the label and hint", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await setFixture(page, {
      files: [FILES.field, FILES.input, FILES.button],
      body: `
        <div id="field" class="ambar-field" style="width:300px">
          <label id="label" class="ambar-field__label" for="fieldInput">Email address</label>
          <div id="group" class="ambar-input-group">
            <input id="fieldInput" class="ambar-input" data-size="sm" type="text" value="Amber Studio">
            <button id="action" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear">${SVG}</button>
          </div>
          <p id="hint" class="ambar-field__hint">We only use this for receipts.</p>
        </div>`,
    });
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const result = await page.evaluate(() => {
      const field = document.getElementById("field");
      const label = document.getElementById("label").getBoundingClientRect();
      const hint = document.getElementById("hint").getBoundingClientRect();
      const action = document.getElementById("action").getBoundingClientRect();
      const x = action.left + action.width / 2;
      const hit = (y) => {
        const element = document.elementFromPoint(x, y);
        return { id: element?.id ?? "", button: element?.closest("button")?.id ?? "" };
      };
      return {
        rowGap: parseFloat(getComputedStyle(field).rowGap),
        labelPoint: hit(label.bottom - 1),
        hintPoint: hit(hint.top + 1),
      };
    });
    expect(result.rowGap).toBeGreaterThanOrEqual(6);
    expect(result.labelPoint.button, `label bottom tap hit ${result.labelPoint.id}`).toBe("");
    expect(result.hintPoint.button, `hint top tap hit ${result.hintPoint.id}`).toBe("");
  } finally {
    await context.close();
  }
});

test("group keeps forced-colors, prefers-contrast and search-cancel behaviour on the input", async ({ page }) => {
  const body = `
    <input id="standPlain" class="ambar-input" type="text" value="plain">
    <input id="standInvalid" class="ambar-input" type="text" aria-invalid="true" value="bad">
    <input id="standDisabled" class="ambar-input" type="text" disabled value="off">
    <div id="invalidGroup" class="ambar-input-group">${SVG}<input id="invalidInput" class="ambar-input" type="text" aria-invalid="true" value="bad"></div>
    <div id="focusGroup" class="ambar-input-group">${SVG}<input id="focusInput" class="ambar-input" type="text" value="focus"></div>
    <div id="disabledGroup" class="ambar-input-group">${SVG}<input id="disabledInput" class="ambar-input" type="text" disabled value="off"></div>
    <div class="ambar-input-group">${SVG}<input id="searchIn" class="ambar-input" type="search" value="find"></div>
    <input id="searchOut" class="ambar-input" type="search" value="find">`;
  await page.emulateMedia({ contrast: "more", reducedMotion: "reduce" });
  await setFixture(page, { theme: "light", files: [FILES.input], body });
  expect(await page.locator("#searchIn").evaluate((input) => getComputedStyle(input).borderTopColor)).toBe(
    await page.locator("#standPlain").evaluate((input) => getComputedStyle(input).borderTopColor),
  );
  expect(await page.locator("#invalidGroup").evaluate((group) => getComputedStyle(group).borderTopWidth)).toBe("0px");
  expect(await page.locator("#invalidInput").evaluate((input) => getComputedStyle(input).outlineColor)).toBe(
    await tokenColor(page, "--ambar-input-error-line-color"),
  );
  expect(await page.locator("#disabledGroup").evaluate((group) => getComputedStyle(group).backgroundColor)).toBe("rgba(0, 0, 0, 0)");

  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await setFixture(page, { theme: "light", files: [FILES.input], body });
  const system = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const read = (value) => {
      probe.style.color = "";
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const colors = { ButtonText: read("ButtonText"), Highlight: read("Highlight"), Mark: read("Mark"), GrayText: read("GrayText") };
    probe.remove();
    return colors;
  });
  const forced = await page.evaluate(() => {
    const style = (id) => getComputedStyle(document.getElementById(id));
    return {
      groupBorder: style("invalidGroup").borderTopWidth,
      groupOutline: style("invalidGroup").outlineStyle,
      invalidBorder: style("invalidInput").borderTopColor,
      invalidOutline: style("invalidInput").outlineColor,
      disabledBorder: style("disabledInput").borderTopColor,
      disabledColor: style("disabledInput").color,
      standDisabledBorder: style("standDisabled").borderTopColor,
      standDisabledColor: style("standDisabled").color,
    };
  });
  expect(await page.locator("#invalidInput").evaluate((input) => getComputedStyle(input).outlineColor)).toBe(system.Mark);
  expect(forced.invalidOutline).toBe(system.Mark);
  expect(forced.disabledBorder).toBe(forced.standDisabledBorder);
  expect(forced.disabledColor).toBe(forced.standDisabledColor);
  expect(forced.groupBorder).toBe("0px");
  expect(forced.groupOutline).toBe("none");
  await page.locator("#focusInput").focus();
  expect(await page.locator("#focusInput").evaluate((input) => getComputedStyle(input).outlineColor)).toBe(system.Highlight);
  expect(await page.locator("#focusGroup").evaluate((group) => getComputedStyle(group).outlineStyle)).toBe("none");

  const inputCss = read(FILES.input);
  expect(inputCss).toContain('.ambar-input-group > .ambar-input[type="search"]::-webkit-search-cancel-button');
  expect(inputCss.match(/::-webkit-search-cancel-button/g)?.length, "search cancel is hidden only inside groups").toBe(1);
});
