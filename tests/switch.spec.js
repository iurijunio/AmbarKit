import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tokensCss = readFileSync(path.join(root, "src/foundations/tokens.css"), "utf8");
const switchCss = readFileSync(path.join(root, "src/components/switch/switch.css"), "utf8");

async function setFixture(page, { theme = "dark", dir = "ltr", body = "" } = {}) {
  await page.setContent(
    `<!doctype html><html data-theme="${theme}" dir="${dir}"><head><meta charset="utf-8"><style>${tokensCss}\n${switchCss}</style></head><body>${body}</body></html>`,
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

const ICON = (id) => `<svg id="${id}" class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/></svg>`;

test("native switch toggles by keyboard and label while the icon version stays neutral", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setFixture(page, {
    body: `
      <label class="ambar-switch">
        <input id="plain" class="ambar-switch__input" type="checkbox" role="switch">
        <span id="plainTrack" class="ambar-switch__track" aria-hidden="true"><span id="plainThumb" class="ambar-switch__thumb"></span></span>
        <span class="ambar-switch__label">Email notifications</span>
      </label>
      <label class="ambar-switch">
        <input id="icon" class="ambar-switch__input" type="checkbox" role="switch" aria-label="Dark theme">
        <span id="iconTrack" class="ambar-switch__track" aria-hidden="true">${ICON("sun")}${ICON("moon")}<span id="iconThumb" class="ambar-switch__thumb"></span></span>
      </label>`,
  });
  await expect(page.getByRole("switch", { name: "Email notifications" })).toHaveCount(1);
  await expect(page.getByRole("switch", { name: "Dark theme" })).toHaveCount(1);
  await expect(page.locator("#iconTrack .ambar-icon")).toHaveCount(2);
  await expect(page.locator("#iconTrack .ambar-icon").first()).toHaveAttribute("aria-hidden", "true");

  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("plain");
  await page.keyboard.press("Space");
  await expect(page.locator("#plain")).toBeChecked();
  expect(await cssValue(page, "#plainTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-checked-bg"));
  expect(await cssValue(page, "#plainThumb", "background-color")).toBe(
    await tokenColor(page, "--ambar-switch-thumb-checked-bg"),
  );
  await page.locator("label:has(#plain)").click({ position: { x: 40, y: 10 } });
  await expect(page.locator("#plain")).not.toBeChecked();

  expect(await cssValue(page, "#iconTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-icon-bg"));
  expect(await cssValue(page, "#sun", "color")).toBe(await tokenColor(page, "--ambar-switch-icon-active-color"));
  expect(await cssValue(page, "#moon", "color")).toBe(await tokenColor(page, "--ambar-switch-icon-color"));
  await page.locator("#icon").focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#icon")).toBeChecked();
  expect(await cssValue(page, "#iconTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-icon-bg"));
  expect(await cssValue(page, "#iconTrack", "background-color")).not.toBe(await tokenColor(page, "--ambar-color-primary"));
  expect(await cssValue(page, "#iconThumb", "background-color")).toBe(await tokenColor(page, "--ambar-switch-icon-thumb-bg"));
  expect(await cssValue(page, "#sun", "color")).toBe(await tokenColor(page, "--ambar-switch-icon-color"));
  expect(await cssValue(page, "#moon", "color")).toBe(await tokenColor(page, "--ambar-switch-icon-active-color"));
});

test("thumb travels left in RTL and motion follows duration tokens", async ({ page }) => {
  const body = `<label class="ambar-switch"><input id="sw" class="ambar-switch__input" type="checkbox" role="switch" checked><span id="track" class="ambar-switch__track"><span id="thumb" class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">On</span></label>`;
  for (const [dir, side] of [["ltr", "right"], ["rtl", "left"]]) {
    await setFixture(page, { dir, body });
    const geometry = await page.evaluate(() => {
      const track = document.getElementById("track").getBoundingClientRect();
      const thumb = document.getElementById("thumb").getBoundingClientRect();
      return { trackCenter: track.left + track.width / 2, thumbCenter: thumb.left + thumb.width / 2 };
    });
    expect(geometry.thumbCenter > geometry.trackCenter, `${dir} checked thumb side`).toBe(side === "right");
  }
  await setFixture(page, { body: body.replace(" checked", "") });
  const durations = (await cssValue(page, "#thumb", "transition-duration")).split(",").map((value) => parseFloat(value));
  expect(durations.every((value) => value > 0 && value <= 0.2)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setFixture(page, { body });
  const reduced = (await cssValue(page, "#thumb", "transition-duration")).split(",").map((value) => parseFloat(value));
  expect(reduced.every((value) => value === 0)).toBe(true);
});

for (const theme of ["dark", "light"]) {
  test(`${theme}: switch states map to component tokens`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await setFixture(page, {
      theme,
      body: `
        <label class="ambar-switch">
          <input id="off" class="ambar-switch__input" type="checkbox" role="switch">
          <span id="offTrack" class="ambar-switch__track"><span id="offThumb" class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Off</span>
        </label>
        <label class="ambar-switch">
          <input id="on" class="ambar-switch__input" type="checkbox" role="switch" checked>
          <span id="onTrack" class="ambar-switch__track"><span id="onThumb" class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">On</span>
        </label>
        <label class="ambar-switch" data-hover>
          <input id="hover" class="ambar-switch__input" type="checkbox" role="switch">
          <span id="hoverTrack" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Hover</span>
        </label>
        <label class="ambar-switch" data-focus>
          <input id="focusOn" class="ambar-switch__input" type="checkbox" role="switch" checked>
          <span id="focusOnTrack" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Focus</span>
        </label>
        <label class="ambar-switch" data-focus>
          <input id="focusIcon" class="ambar-switch__input" type="checkbox" role="switch" checked aria-label="Icon focus">
          <span id="focusIconTrack" class="ambar-switch__track">${ICON("fSun")}${ICON("fMoon")}<span class="ambar-switch__thumb"></span></span>
        </label>
        <label class="ambar-switch">
          <input id="disabled" class="ambar-switch__input" type="checkbox" role="switch" disabled>
          <span id="disabledTrack" class="ambar-switch__track"><span id="disabledThumb" class="ambar-switch__thumb"></span></span>
          <span id="disabledLabel" class="ambar-switch__label">Disabled</span>
        </label>
        <label class="ambar-switch">
          <input id="disabledOn" class="ambar-switch__input" type="checkbox" role="switch" checked disabled>
          <span id="disabledOnTrack" class="ambar-switch__track"><span id="disabledOnThumb" class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Disabled on</span>
        </label>
        <label class="ambar-switch">
          <input id="invalid" class="ambar-switch__input" type="checkbox" role="switch" aria-invalid="true">
          <span id="invalidTrack" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Invalid</span>
        </label>`,
    });
    expect(await cssValue(page, "#offTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-bg"));
    expect(await cssValue(page, "#offThumb", "background-color")).toBe(await tokenColor(page, "--ambar-switch-thumb-bg"));
    expect(await cssValue(page, "#onTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-checked-bg"));
    expect(await cssValue(page, "#onThumb", "background-color")).toBe(await tokenColor(page, "--ambar-switch-thumb-checked-bg"));
    expect(await cssValue(page, "#hoverTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-bg-hover"));
    expect(await cssValue(page, "#focusOnTrack", "outline-color")).toBe(
      await tokenColor(page, "--ambar-switch-focus-ring-color-on-primary"),
    );
    expect(await cssValue(page, "#focusIconTrack", "outline-color")).toBe(
      await tokenColor(page, "--ambar-switch-focus-ring-color"),
    );
    expect(await cssValue(page, "#disabledTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-disabled-bg"));
    expect(await cssValue(page, "#disabledThumb", "background-color")).toBe(
      await tokenColor(page, "--ambar-switch-disabled-thumb-bg"),
    );
    expect(await cssValue(page, "#disabledLabel", "color")).toBe(await tokenColor(page, "--ambar-switch-disabled-label-color"));
    expect(await cssValue(page, "#disabled", "cursor")).toBe("not-allowed");
    expect(await cssValue(page, "#disabledOnTrack", "background-color")).toBe(await tokenColor(page, "--ambar-switch-disabled-bg"));
    expect(await cssValue(page, "#disabledOnThumb", "background-color")).toBe(
      await tokenColor(page, "--ambar-switch-disabled-thumb-bg"),
    );
    expect(await cssValue(page, "#invalidTrack", "outline-color")).toBe(await tokenColor(page, "--ambar-switch-error-line-color"));
    expect(await cssValue(page, "#invalidTrack", "outline-width")).toBe("2px");
    expect(await cssValue(page, "#fSun", "color")).toBe(await tokenColor(page, "--ambar-switch-icon-color"));
    expect(await cssValue(page, "#fMoon", "color")).toBe(await tokenColor(page, "--ambar-switch-icon-active-color"));
  });
}

test("switch keeps 44px coarse hit area, forced-colors mapping and prefers-contrast edge", async ({ browser, page }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 } });
  const touchPage = await context.newPage();
  try {
    await setFixture(touchPage, {
      body: `
        <label id="target" class="ambar-switch">
          <input id="sw" class="ambar-switch__input" type="checkbox" role="switch">
          <span class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Touch</span>
        </label>`,
    });
    expect(await touchPage.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const size = await touchPage.locator("#target").evaluate((element) => {
      const input = element.querySelector("input").getBoundingClientRect();
      return {
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
        hitWidth: input.width,
        hitHeight: input.height,
      };
    });
    expect(size.height).toBeGreaterThanOrEqual(44);
    expect(size.width).toBeGreaterThanOrEqual(44);
    expect(size.hitWidth).toBeGreaterThanOrEqual(44);
    expect(size.hitHeight).toBeGreaterThanOrEqual(44);
    await touchPage.locator("#target").tap();
    await expect(touchPage.locator("#sw")).toBeChecked();
  } finally {
    await context.close();
  }

  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await setFixture(page, {
    body: `
      <label class="ambar-switch"><input id="fcOff" class="ambar-switch__input" type="checkbox" role="switch"><span id="fcOffTrack" class="ambar-switch__track"><span id="fcOffThumb" class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Off</span></label>
      <label class="ambar-switch"><input id="fcOn" class="ambar-switch__input" type="checkbox" role="switch" checked><span id="fcOnTrack" class="ambar-switch__track"><span id="fcOnThumb" class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">On</span></label>
      <label class="ambar-switch"><input id="fcIcon" class="ambar-switch__input" type="checkbox" role="switch" checked aria-label="Icon"><span id="fcIconTrack" class="ambar-switch__track">${ICON("fcSun")}${ICON("fcMoon")}<span id="fcIconThumb" class="ambar-switch__thumb"></span></span></label>
      <label class="ambar-switch"><input id="fcDisabled" class="ambar-switch__input" type="checkbox" role="switch" disabled><span id="fcDisabledTrack" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span><span id="fcDisabledLabel" class="ambar-switch__label">Disabled</span></label>
      <label class="ambar-switch"><input id="fcInvalid" class="ambar-switch__input" type="checkbox" role="switch" aria-invalid="true"><span id="fcInvalidTrack" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Invalid</span></label>`,
  });
  const system = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const read = (value) => {
      probe.style.color = "";
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const colors = {
      ButtonFace: read("ButtonFace"),
      ButtonText: read("ButtonText"),
      Canvas: read("Canvas"),
      CanvasText: read("CanvasText"),
      GrayText: read("GrayText"),
      Highlight: read("Highlight"),
      HighlightText: read("HighlightText"),
      Mark: read("Mark"),
    };
    probe.remove();
    return colors;
  });
  expect(await cssValue(page, "#fcOffTrack", "background-color")).toBe(system.ButtonFace);
  expect(await cssValue(page, "#fcOffThumb", "background-color")).toBe(system.ButtonText);
  expect(await cssValue(page, "#fcOnTrack", "background-color")).toBe(system.Highlight);
  expect(await cssValue(page, "#fcOnThumb", "background-color")).toBe(system.HighlightText);
  expect(await cssValue(page, "#fcIconTrack", "background-color")).toBe(system.ButtonFace);
  expect(await cssValue(page, "#fcIconThumb", "background-color")).toBe(system.ButtonText);
  expect(await cssValue(page, "#fcSun", "color")).toBe(system.ButtonText);
  expect(await cssValue(page, "#fcMoon", "color")).toBe(system.ButtonFace);
  expect(await cssValue(page, "#fcDisabledTrack", "background-color")).toBe(system.GrayText);
  expect(await cssValue(page, "#fcDisabledLabel", "color")).toBe(system.GrayText);
  expect(await cssValue(page, "#fcInvalidTrack", "outline-color")).toBe(system.Mark);
  await page.locator("#fcOn").focus();
  expect(await cssValue(page, "#fcOnTrack", "outline-color")).toBe(system.Highlight);

  await page.emulateMedia({ forcedColors: "none", contrast: "more", reducedMotion: "reduce" });
  await setFixture(page, { body: `<label class="ambar-switch"><input class="ambar-switch__input" type="checkbox" role="switch"><span id="pcTrack" class="ambar-switch__track"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Contrast</span></label>` });
  const edge = await tokenColor(page, "--ambar-color-control");
  expect(await cssValue(page, "#pcTrack", "box-shadow")).toContain(edge);
});
