import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CATEGORIES, OVERVIEW_GROUP } from "../catalog/categories.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("every catalog page belongs to a known category and every category has pages", () => {
  const pagesDir = path.join(root, "catalog/pages");
  const entries = readdirSync(pagesDir)
    .filter((file) => file.endsWith(".js"))
    .map((file) => {
      const source = readFileSync(path.join(pagesDir, file), "utf8");
      const match = /^  group: "([^"]+)",$/m.exec(source);
      expect(match, `${file} declares a group`).not.toBeNull();
      return { file, group: match[1] };
    });
  for (const entry of entries) {
    expect(entry.group === OVERVIEW_GROUP || CATEGORIES.includes(entry.group), `${entry.file}: unknown category ${entry.group}`).toBe(true);
  }
  expect(entries.filter((entry) => entry.group === OVERVIEW_GROUP)).toHaveLength(1);
  for (const category of CATEGORIES) {
    expect(entries.some((entry) => entry.group === category), `${category} has pages`).toBe(true);
  }
});

test("only one category is open at a time and a closed current category is marked in text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=dark#/components/button");
  const actions = page.locator('#catalog-nav details[data-category="Actions"]');
  const forms = page.locator('#catalog-nav details[data-category="Forms"]');
  await expect(actions).toHaveJSProperty("open", true);
  await expect(page.locator("#catalog-nav details[open]")).toHaveCount(1);
  await forms.locator(":scope > summary").click();
  await expect(forms).toHaveJSProperty("open", true);
  await expect(actions).toHaveJSProperty("open", false);
  await expect(page.locator("#catalog-nav details[open]")).toHaveCount(1);
  await expect(actions).toHaveAttribute("data-current", "true");
  const current = actions.locator(".nav-summary__current");
  await expect(current).toBeVisible();
  await expect(current).toHaveText("Current");
});

test("current category opens on navigation, reload and history; overview closes all", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=dark#/");
  await expect(page.locator("#catalog-nav details[open]")).toHaveCount(0);
  await expect(page.locator('#catalog-nav [aria-current="page"]')).toHaveAttribute("href", "#/");
  await page.locator('#catalog-nav details[data-category="Forms"] > summary').click();
  await page.locator('#catalog-nav a[href="#/components/field"]').click();
  await expect(page.locator("h1")).toHaveText("Field");
  await expect(page.locator('#catalog-nav details[data-category="Forms"]')).toHaveJSProperty("open", true);
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Field");
  await expect(page.locator('#catalog-nav details[data-category="Forms"]')).toHaveJSProperty("open", true);
  await page.locator('#catalog-nav details[data-category="Content"] > summary').click();
  await page.locator('#catalog-nav a[href="#/components/card"]').click();
  await expect(page.locator("h1")).toHaveText("Card");
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Field");
  await expect(page.locator('#catalog-nav details[data-category="Forms"]')).toHaveJSProperty("open", true);
  await page.goForward();
  await expect(page.locator("h1")).toHaveText("Card");
  await expect(page.locator('#catalog-nav details[data-category="Content"]')).toHaveJSProperty("open", true);
  await page.locator('#catalog-nav .nav-link[href="#/"]').click();
  await expect(page.locator("h1")).toHaveText("Overview");
  await expect(page.locator("#catalog-nav details[open]")).toHaveCount(0);
  await page.goto("/?theme=dark#/not-a-route");
  await expect(page.locator("h1")).toHaveText("Overview");
  await expect(page.locator("#catalog-nav details[open]")).toHaveCount(0);
});

test("keyboard toggles a category with Enter and Space", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=dark#/components/button");
  const summary = page.locator('#catalog-nav details[data-category="Forms"] > summary');
  const details = page.locator('#catalog-nav details[data-category="Forms"]');
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveJSProperty("open", true);
  await expect(page.locator('#catalog-nav details[data-category="Actions"]')).toHaveJSProperty("open", false);
  await summary.focus();
  await page.keyboard.press("Space");
  await expect(details).toHaveJSProperty("open", false);
  await page.keyboard.press("Space");
  await expect(details).toHaveJSProperty("open", true);
});

test("phone panel opens a category by touch, keeps 44px rows and scrolls", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 420 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto("/?theme=dark#/");
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#catalog-nav")).toBeVisible();
    const summary = page.locator('#catalog-nav details[data-category="Feedback"] > summary');
    await summary.tap();
    await expect(page.locator('#catalog-nav details[data-category="Feedback"]')).toHaveJSProperty("open", true);
    expect(await summary.evaluate((node) => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    const metrics = await page.locator("#catalog-nav").evaluate((nav) => ({
      overflowY: getComputedStyle(nav).overflowY,
      scrollHeight: nav.scrollHeight,
      clientHeight: nav.clientHeight,
    }));
    expect(metrics.overflowY).toBe("auto");
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
    const link = page.locator('#catalog-nav a[href="#/components/empty"]');
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    await link.tap();
    await expect(page.locator("h1")).toHaveText("Empty State");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
  } finally {
    await context.close();
  }
});

test("forced colors keeps category rows, chevron, current page and focus visible", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=dark#/components/button");
  const result = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const readColor = (value) => {
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const canvasText = readColor("CanvasText");
    const highlight = readColor("Highlight");
    probe.remove();
    const summary = document.querySelector('#catalog-nav details[data-category="Actions"] > summary');
    const chevron = summary.querySelector(".ambar-icon");
    const current = document.querySelector('#catalog-nav a[aria-current="page"]');
    return {
      canvasText,
      highlight,
      summaryColor: getComputedStyle(summary).color,
      chevronColor: getComputedStyle(chevron).color,
      chevronWidth: chevron.getBoundingClientRect().width,
      currentColor: getComputedStyle(current).color,
      currentOutlineStyle: getComputedStyle(current).outlineStyle,
      currentOutlineColor: getComputedStyle(current).outlineColor,
    };
  });
  expect(result.summaryColor).toBe(result.canvasText);
  expect(result.chevronColor).toBe(result.canvasText);
  expect(result.chevronWidth).toBeGreaterThan(0);
  expect(result.currentColor).toBe(result.canvasText);
  expect(result.currentOutlineStyle).toBe("solid");
  expect(result.currentOutlineColor).toBe(result.highlight);
  const forms = page.locator('#catalog-nav details[data-category="Forms"] > summary');
  await forms.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const focus = await forms.evaluate((node) => {
    const style = getComputedStyle(node);
    return { active: document.activeElement === node, style: style.outlineStyle, color: style.outlineColor };
  });
  expect(focus.active).toBe(true);
  expect(focus.style).toBe("solid");
  expect(focus.color).toBe(result.highlight);
});
