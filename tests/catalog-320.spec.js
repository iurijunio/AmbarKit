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

test("coarse pointers give 44px targets to menu, theme and navigation controls", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto("/?theme=dark#/");
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    await page.locator("#menu-toggle").click();
    const selectors = ["#menu-toggle", '[data-theme-option="dark"]', '[data-theme-option="light"]', '#catalog-nav a[href="#/"]'];
    for (const selector of selectors) {
      const box = await page.locator(selector).boundingBox();
      expect(box?.height, selector).toBeGreaterThanOrEqual(44);
    }
  } finally {
    await context.close();
  }
});
