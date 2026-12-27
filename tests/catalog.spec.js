import { test, expect } from "@playwright/test";
import { ALL_ROUTES, CATALOG_PAGES, COMPONENT_ROUTES, STATE_COUNTS, TITLES, componentNames } from "./catalog-helpers.js";
import { CATEGORIES } from "../catalog/categories.js";

const componentOf = (hash) => (hash.startsWith("#/components/") ? hash.split("/").pop() : null);
const url = (theme, hash) => `/?theme=${theme}${hash}`;

test("every component folder has a catalog page module", () => {
  expect(componentNames.length).toBeGreaterThan(0);
  expect(componentNames.every((name) => CATALOG_PAGES.includes(name))).toBe(true);
});

for (const hash of ALL_ROUTES) {
  test(`route ${hash}: single h1, title, aria-current and no console errors`, async ({ page }) => {
    const errors = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto(url("dark", hash));
    expect(response?.ok()).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(TITLES[hash]);
    await expect(page).toHaveTitle(`${TITLES[hash]} — Ambar`);
    await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('#catalog-nav [aria-current="page"]')).toHaveAttribute("href", hash);

    const component = componentOf(hash);
    if (component) {
      await expect(page.locator(".preview-stage")).toHaveCount(1);
      await expect(page.locator(".states-grid .demo")).toHaveCount(STATE_COUNTS[component]);
      await expect(page.locator(".states-grid .state-group")).not.toHaveCount(0);
      await expect(page.locator(".snippet")).toHaveCount(2);
      await expect(page.locator("[data-copy-snippet]")).toHaveCount(2);
      await expect(page.locator("[data-copy-status][role='status'][aria-live='polite']")).toHaveCount(2);
      await expect(page.locator(".token-table")).toHaveCount(1);
      expect(await page.locator("[data-token-value]").count()).toBeGreaterThan(5);
      for (const cell of await page.locator("[data-token-value]").all()) {
        expect((await cell.textContent())?.trim()).not.toBe("");
      }
      const importSnippet = page.locator(`.snippet[data-label="${TITLES[hash]} import example"]`);
      const htmlSnippet = page.locator(`.snippet[data-label="${TITLES[hash]} HTML example"]`);
      await expect(importSnippet).toHaveCount(1);
      await expect(htmlSnippet).toHaveCount(1);
      await expect(importSnippet).toContainText(`@gemakit/ambar/${component}.css`);
      const importFont = await importSnippet.locator("code").evaluate((element) => getComputedStyle(element).fontFamily);
      const htmlFont = await htmlSnippet.locator("code").evaluate((element) => getComputedStyle(element).fontFamily);
      expect(importFont).toBe(htmlFont);
      expect(importFont).not.toContain("Poppins");
      if (component === "dialog" || component === "tooltip") {
        await expect(importSnippet).toContainText(`@gemakit/ambar/${component}.js`);
        await expect(importSnippet).toContainText(component === "dialog" ? "registerDialog" : "registerTooltip");
      }
      if (component === "toast") {
        await expect(importSnippet).toContainText("@gemakit/ambar/toast.js");
      }
      if (component === "button") {
        const groups = await page.locator(".states-grid .state-group").evaluateAll((nodes) =>
          nodes.map((node) => ({
            title: node.querySelector(".state-group__title")?.textContent,
            count: node.querySelectorAll(".demo").length,
            labelledby: node.getAttribute("aria-labelledby"),
          })),
        );
        expect(groups).toEqual([
          { title: "Primary", count: 4, labelledby: "state-button-primary" },
          { title: "Secondary", count: 4, labelledby: "state-button-secondary" },
          { title: "Ghost", count: 4, labelledby: "state-button-ghost" },
          { title: "Danger", count: 4, labelledby: "state-button-danger" },
          { title: "Link", count: 1, labelledby: "state-button-link" },
          { title: "Sizes", count: 3, labelledby: "state-button-sizes" },
          { title: "Icons", count: 3, labelledby: "state-button-icons" },
        ]);
        await expect(page.locator(".state-group[aria-labelledby='state-button-ghost'] .demo").filter({ hasText: "Disabled" })).toHaveCount(1);
      }
      const notes = await page.locator(".notes-list li").count();
      expect(notes).toBeGreaterThanOrEqual(2);
      expect(notes).toBeLessThanOrEqual(5);
    }
    expect(errors).toEqual([]);
  });
}

test("overview derives the directory from pages and shows install, import and token layers", async ({ page }) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url("dark", "#/"));
  await expect(page.locator(".page-kicker")).toHaveCount(0);
  await expect(page.locator(".directory-card")).toHaveCount(CATALOG_PAGES.length - 1);
  await expect(page.locator(".directory-card").first()).toHaveAttribute("href", "#/foundations/type");
  expect(await page.locator(".directory-heading").allTextContents()).toEqual(CATEGORIES);
  await expect(page.locator("[data-token-layer]")).toHaveCount(3);
  await expect(page.locator(".snippet")).toHaveCount(3);
  await expect(page.locator(".copy-status")).toHaveCount(3);
  await expect(page.getByText("not published on npm yet")).toBeVisible();
  await expect(page.locator(".page-summary")).toContainText("Ambar");
  await expect(page.locator(".footer")).toContainText("Ambar specimen");
  await expect(page.locator("body")).not.toContainText("Hairline");
  const weights = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((face) => face.family.replace(/["']/g, "") === "Poppins" && face.status === "loaded")
      .map((face) => face.weight);
  });
  expect(weights).toEqual(expect.arrayContaining(["400", "500"]));
  expect(errors).toEqual([]);
});

test("footer text aligns with the content column at 1440, 768 and 320", async ({ page }) => {
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(url("dark", "#/"));
    const lefts = await page.evaluate(() => ({
      content: document.querySelector(".page-header").getBoundingClientRect().left,
      footer: document.querySelector(".footer p").getBoundingClientRect().left,
    }));
    expect(Math.abs(lefts.content - lefts.footer), `${width}px`).toBeLessThanOrEqual(1);
  }
});

test("checkbox demos use the data-indeterminate hook", async ({ page }) => {
  await page.goto(url("dark", "#/components/checkbox"));
  await expect(page.locator(".ambar-checkbox__input")).toHaveCount(8);
  await expect(page.locator("#cb-indeterminate")).toHaveCount(0);
  await expect(page.locator("[data-indeterminate]")).toHaveCount(1);
  await expect(page.locator("[data-indeterminate]")).toHaveJSProperty("indeterminate", true);
});

test("dialog and tooltip demos keep their accessible hooks", async ({ page }) => {
  await page.goto(url("dark", "#/components/dialog"));
  await expect(page.locator("dialog.ambar-dialog")).toHaveCount(2);
  await expect(page.locator("dialog.ambar-dialog").first()).toHaveAttribute("closedby", "any");
  await expect(page.locator("#demo-dialog-open")).toHaveAttribute("command", "show-modal");
  await expect(page.locator("#demo-dialog .ambar-dialog__header button[data-icon-only][aria-label='Close']")).toHaveAttribute("command", "close");

  await page.goto(url("dark", "#/components/tooltip"));
  await expect(page.locator(".ambar-tooltip[popover='hint'][role='tooltip']")).toHaveCount(4);
  await expect(page.locator(".states-grid .ambar-tooltip[popover='hint'][role='tooltip']")).toHaveCount(3);
  await expect(page.locator("[data-tooltip][aria-describedby]")).toHaveCount(4);
  await expect(page.locator('[data-tooltip][aria-label="About tokens"]')).toHaveCount(1);
  await expect(page.locator('[data-tooltip][data-tooltip-trigger="tap"]')).toHaveCount(3);
  await expect(page.locator("#demo-delete[data-tooltip]")).toHaveCount(1);
});

test("theme switch keeps URL, nested scope, color swatches and token values in sync", async ({ page }) => {
  await page.goto("/?variant=block&theme=light#/foundations/themes");
  const html = page.locator("html");
  const themeSwitch = page.locator("#theme-toggle");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".theme-switch")).toHaveCount(1);
  await expect(themeSwitch).toHaveAttribute("type", "checkbox");
  await expect(themeSwitch).toHaveAttribute("role", "switch");
  await expect(themeSwitch).toHaveAttribute("aria-label", "Dark theme");
  await expect(themeSwitch).not.toBeChecked();
  await expect(page.locator(".theme-switch .ambar-icon")).toHaveCount(2);
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#nested-note")).toHaveText("Dark scope inside a light page.");
  const firstUrl = new URL(page.url());
  expect(firstUrl.searchParams.has("variant")).toBe(false);
  expect(firstUrl.searchParams.get("theme")).toBe("light");
  expect(firstUrl.hash).toBe("#/foundations/themes");

  await themeSwitch.click();
  await expect(themeSwitch).toBeChecked();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("#nested-note")).toHaveText("Light scope inside a dark page.");
  await expect(page.locator("h1")).toHaveText("Themes");
  const darkUrl = new URL(page.url());
  expect(darkUrl.search).toBe("?theme=dark");
  expect(darkUrl.hash).toBe("#/foundations/themes");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(themeSwitch).toBeChecked();
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("h1")).toHaveText("Themes");

  await page.goto(url("light", "#/foundations/color"));
  const swatchHex = (token) => page.locator(`[data-color-token="${token}"]`).textContent();
  const lightBg = await swatchHex("--ambar-color-bg");
  expect(lightBg).toMatch(/^#[0-9a-f]{6}$/);
  const match = await page.evaluate(() => {
    const code = document.querySelector('[data-color-token="--ambar-color-bg"]');
    const rgb = getComputedStyle(code.closest(".swatch").querySelector(".swatch-chip")).backgroundColor;
    const channels = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map((value) => Math.round(Number(value)).toString(16).padStart(2, "0"));
    return `#${channels.join("")}`;
  });
  expect(lightBg).toBe(match);
  await themeSwitch.click();
  await expect(themeSwitch).toBeChecked();
  const darkBg = await swatchHex("--ambar-color-bg");
  expect(darkBg).not.toBe(lightBg);
  expect(await page.locator('[data-color-token]').count()).toBe(16);

  await page.goto(url("dark", "#/components/button"));
  const secondaryBg = page.locator('[data-token-value="--ambar-button-secondary-bg"]');
  const darkValue = await secondaryBg.textContent();
  expect(darkValue).not.toBe("");
  await themeSwitch.click();
  await expect(themeSwitch).not.toBeChecked();
  const lightValue = await secondaryBg.textContent();
  expect(lightValue).not.toBe(darkValue);
  await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/components/button");
  await expect(page.locator("#theme-toggle")).toHaveAttribute("aria-label", "Dark theme");

  await page.evaluate(() => {
    location.hash = "#/components/card";
  });
  await expect(page.locator("h1")).toHaveText("Card");
  await expect(themeSwitch).not.toBeChecked();
  await themeSwitch.click();
  await expect(themeSwitch).toBeChecked();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Button");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(themeSwitch).not.toBeChecked();
  await page.goForward();
  await expect(page.locator("h1")).toHaveText("Card");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(themeSwitch).toBeChecked();
});

test("static HTML applies theme, checked and icons before main.js runs", async ({ page }) => {
  await page.route(/\/main\.js(?:\?.*)?$/, (route) => route.abort());
  for (const [theme, query] of [["dark", ""], ["light", "?theme=light"]]) {
    await page.goto(`/${query}#/`);
    const state = await page.evaluate(() => ({
      dataTheme: document.documentElement.dataset.theme,
      checked: document.getElementById("theme-toggle").checked,
      switchIcons: [...document.querySelectorAll(".theme-switch .ambar-icon")].map((icon) => icon.getAttribute("aria-hidden")),
      menuIcons: [...document.querySelectorAll("#menu-toggle .ambar-icon")].map((icon) => icon.getAttribute("aria-hidden")),
      closeIcons: [...document.querySelectorAll("#menu-close .ambar-icon")].map((icon) => icon.getAttribute("aria-hidden")),
    }));
    expect(state.dataTheme, `${theme} data-theme`).toBe(theme);
    expect(state.checked, `${theme} checked`).toBe(theme === "dark");
    expect(state.switchIcons, `${theme} theme icons`).toEqual(["true", "true"]);
    expect(state.menuIcons, `${theme} menu icon`).toEqual(["true"]);
    expect(state.closeIcons, `${theme} close icon`).toEqual(["true"]);
  }
});

test("theme switch starts in its final position without animating on load", async ({ page }) => {
  await page.addInitScript(() => {
    window.__themeSwitchTransitions = 0;
    window.addEventListener(
      "transitionrun",
      (event) => {
        if (event.target instanceof Element && event.target.closest(".theme-switch")) window.__themeSwitchTransitions += 1;
      },
      true,
    );
  });
  for (const theme of ["dark", "light"]) {
    await page.goto(url(theme, "#/"));
    await page.locator("h1").waitFor();
    const read = () =>
      page.evaluate(() => {
        const thumb = document.querySelector(".theme-switch .ambar-switch__thumb").getBoundingClientRect();
        const track = document.querySelector(".theme-switch .ambar-switch__track").getBoundingClientRect();
        return {
          checked: document.getElementById("theme-toggle").checked,
          offset: Math.round(thumb.left - track.left),
          transitions: window.__themeSwitchTransitions,
        };
      });
    const first = await read();
    await page.waitForTimeout(160);
    const settled = await read();
    expect(first.checked, `${theme} checked state`).toBe(theme === "dark");
    expect(first.offset, `${theme} thumb position on load`).toBe(theme === "dark" ? 22 : 2);
    expect(settled.offset, `${theme} thumb does not move after load`).toBe(first.offset);
    expect(first.transitions, `${theme} no load transition`).toBe(0);
    expect(settled.transitions, `${theme} no late transition`).toBe(0);
  }
});

test("copy button reports success and writes the snippet text", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text) => { window.__copied = text; } },
    });
  });
  await page.goto(url("dark", "#/components/button"));
  const block = page.locator(".snippet-block").filter({ has: page.locator('.snippet[data-label="Button HTML example"]') });
  const snippet = await block.locator(".snippet code").textContent();
  await block.locator("[data-copy-snippet]").click();
  await expect(block.locator("[data-copy-status]")).toHaveText("Copied to clipboard.");
  expect(await page.evaluate(() => window.__copied)).toBe(snippet);
});

test("copy button reports unavailable clipboard without throwing", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  });
  await page.goto(url("dark", "#/components/tooltip"));
  const block = page.locator(".snippet-block").filter({ has: page.locator('.snippet[data-label="Tooltip HTML example"]') });
  await block.locator("[data-copy-snippet]").click();
  await expect(block.locator("[data-copy-status]")).toContainText("Clipboard unavailable");
  await expect(block.locator("[data-copy-status]")).toHaveAttribute("aria-live", "polite");
  expect(errors).toEqual([]);
});
