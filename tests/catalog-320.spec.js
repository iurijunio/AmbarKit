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
    const menuTarget = await page.locator("#menu-toggle").evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      hit: parseFloat(getComputedStyle(element, "::after").height),
    }));
    expect(menuTarget.height, "menu button visual height").toBe(32);
    expect(menuTarget.hit, "menu button hit height").toBeGreaterThanOrEqual(44);
    const themeTarget = await page.locator(".theme-switch").evaluate((element) => {
      const input = element.querySelector("input").getBoundingClientRect();
      return {
        height: element.getBoundingClientRect().height,
        hit: input.height,
        width: input.width,
      };
    });
    expect(themeTarget.height, "theme switch hit height").toBeGreaterThanOrEqual(44);
    expect(themeTarget.hit, "theme switch target height").toBeGreaterThanOrEqual(44);
    expect(themeTarget.width, "theme switch target width").toBeGreaterThanOrEqual(44);
    const link = await page.locator('#catalog-nav .nav-link[href="#/"]').boundingBox();
    expect(link?.height, "overview link matches a category row").toBe(44);
    const spacing = await page.evaluate(() => ({
      navGap: parseFloat(getComputedStyle(document.getElementById("catalog-nav").querySelector(".nav")).rowGap),
      groupGap: parseFloat(getComputedStyle(document.querySelector(".nav-group")).marginTop),
      pageGap: parseFloat(getComputedStyle(document.querySelector(".page")).rowGap),
      sectionGap: parseFloat(getComputedStyle(document.querySelector(".page-section")).rowGap),
    }));
    expect(spacing).toEqual({ navGap: 4, groupGap: 0, pageGap: 28, sectionGap: 10 });
    await page.locator('#catalog-nav details[data-category="Forms"] > summary').tap();
    const openGroup = await page.evaluate(() => {
      const group = document.querySelector('#catalog-nav details[data-category="Forms"]');
      return {
        openGap: parseFloat(getComputedStyle(group).marginBottom),
        summaryHeight: group.querySelector("summary").getBoundingClientRect().height,
      };
    });
    expect(openGroup.openGap).toBeGreaterThan(spacing.navGap);
    expect(openGroup.summaryHeight).toBeGreaterThanOrEqual(44);
    const item = await page.locator('#catalog-nav a[href="#/components/input"]').boundingBox();
    expect(item?.height, "touch item").toBe(40);
  } finally {
    await context.close();
  }
});
