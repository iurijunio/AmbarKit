import { test, expect } from "@playwright/test";
import { ALL_ROUTES, TITLES } from "./catalog-helpers.js";

for (const theme of ["dark", "light"]) {
  test(`320px ${theme}: every route fits with the menu closed and open`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 320, height: 800 }, hasTouch: true });
    const page = await context.newPage();
    const measure = () =>
      page.evaluate(() => ({
        document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        body: document.body.scrollWidth - document.body.clientWidth,
      }));
    try {
      for (const hash of ALL_ROUTES) {
        await page.goto(`/?theme=${theme}${hash}`);
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator("h1")).toHaveText(TITLES[hash]);
        let overflow = await measure();
        expect(overflow.document, `${theme} ${hash} closed menu`).toBeLessThanOrEqual(0);
        expect(overflow.body, `${theme} ${hash} closed menu`).toBeLessThanOrEqual(0);

        const menu = page.locator("#menu-toggle");
        await expect(menu).toBeVisible();
        await menu.click();
        await expect(menu).toHaveAttribute("aria-expanded", "true");
        await expect(page.locator("#catalog-nav")).toBeVisible();
        overflow = await measure();
        expect(overflow.document, `${theme} ${hash} open menu`).toBeLessThanOrEqual(0);
        expect(overflow.body, `${theme} ${hash} open menu`).toBeLessThanOrEqual(0);
      }
    } finally {
      await context.close();
    }
  });
}

test("coarse catalog button rows keep at least the 10px touch gap", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto("/?theme=dark#/components/button");
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#menu-toggle").click();
    const rows = await page.evaluate(() => {
      const gapOf = (selector) => {
        const style = getComputedStyle(document.querySelector(selector));
        return { row: parseFloat(style.rowGap), column: parseFloat(style.columnGap) };
      };
      return {
        topbarControls: gapOf(".topbar-controls"),
        themeGroup: gapOf(".theme-group"),
        previewStage: gapOf(".preview-stage"),
        stateSamples: gapOf(".state-samples"),
        snippetActions: gapOf(".snippet-actions"),
      };
    });
    for (const [name, gap] of Object.entries(rows)) {
      expect(gap.row, `${name} row gap`).toBeGreaterThanOrEqual(10);
      expect(gap.column, `${name} column gap`).toBeGreaterThanOrEqual(10);
    }
  } finally {
    await context.close();
  }
});

test("coarse pointers keep 44px button hit areas and 40px menu items", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto("/?theme=dark#/");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    await page.locator("#menu-toggle").click();
    for (const selector of ["#menu-toggle", '[data-theme-option="dark"]', '[data-theme-option="light"]']) {
      const target = await page.locator(selector).evaluate((element) => ({
        height: element.getBoundingClientRect().height,
        hit: parseFloat(getComputedStyle(element, "::after").height),
      }));
      expect(target.height, `${selector} visual height`).toBe(32);
      expect(target.hit, `${selector} hit height`).toBeGreaterThanOrEqual(44);
    }
    const link = await page.locator('#catalog-nav a[href="#/"]').boundingBox();
    expect(link?.height, "navigation link").toBe(40);
    const spacing = await page.evaluate(() => ({
      navGap: parseFloat(getComputedStyle(document.getElementById("catalog-nav").querySelector(".nav")).rowGap),
      groupGap: parseFloat(getComputedStyle(document.querySelector(".nav-group")).marginTop),
      pageGap: parseFloat(getComputedStyle(document.querySelector(".page")).rowGap),
      sectionGap: parseFloat(getComputedStyle(document.querySelector(".page-section")).rowGap),
    }));
    expect(spacing).toEqual({ navGap: 4, groupGap: 12, pageGap: 28, sectionGap: 10 });
  } finally {
    await context.close();
  }
});
