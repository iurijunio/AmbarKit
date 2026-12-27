import { test, expect } from "@playwright/test";

const activeId = (page) => page.evaluate(() => document.activeElement?.id ?? "");
const activeTag = (page) => page.evaluate(() => document.activeElement?.tagName ?? "");

test("desktop uses a sticky topbar and sidebar without the menu button", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=dark#/");
  await expect(page.locator("#menu-toggle")).toBeHidden();
  await expect(page.locator("#catalog-nav")).toBeVisible();
  expect(await page.locator(".topbar").evaluate((node) => getComputedStyle(node).position)).toBe("sticky");
  expect(await page.locator("#catalog-nav").evaluate((node) => getComputedStyle(node).position)).toBe("sticky");
});

test("first load does not steal focus; route changes focus the h1 and scroll to top", async ({ page }) => {
  await page.goto("/?theme=dark#/");
  expect(await activeTag(page)).toBe("BODY");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  await page.locator('#catalog-nav a[href="#/components/button"]').click();
  await expect(page.locator("h1")).toHaveText("Button");
  await expect(page).toHaveTitle("Button — Ambar");
  expect(await activeTag(page)).toBe("H1");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
  await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/components/button");
});

test("reload keeps theme and route; Back and Forward restore history entries", async ({ page }) => {
  await page.goto("/?theme=light#/");
  await page.locator('#catalog-nav a[href="#/foundations/color"]').click();
  await expect(page.locator("h1")).toHaveText("Color");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page).toHaveTitle("Color — Ambar");

  await page.reload();
  await expect(page.locator("h1")).toHaveText("Color");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  let current = new URL(page.url());
  expect(current.searchParams.get("theme")).toBe("light");
  expect(current.hash).toBe("#/foundations/color");

  await page.locator('#catalog-nav a[href="#/components/select"]').click();
  await expect(page.locator("h1")).toHaveText("Select");
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Color");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/foundations/color");

  await page.goForward();
  await expect(page.locator("h1")).toHaveText("Select");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/components/select");
  current = new URL(page.url());
  expect(current.hash).toBe("#/components/select");
});

test("unknown hashes show the overview with overview current", async ({ page }) => {
  for (const hash of ["#/not-a-route", "#/components/not-a-component", "#/foundations/nope"]) {
    await page.goto(`/?theme=dark${hash}`);
    await expect(page.locator("h1"), hash).toHaveText("Overview");
    await expect(page).toHaveTitle("Overview — Ambar");
    await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/");
  }
});

test("mobile menu opens inline, moves with Tab, chooses with Enter and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/?theme=dark#/");
  const menuButton = page.locator("#menu-toggle");
  const nav = page.locator("#catalog-nav");
  await expect(menuButton).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();

  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toBeVisible();
  expect(await nav.evaluate((node) => getComputedStyle(node).position)).toBe("static");

  let reached = false;
  for (let index = 0; index < 12; index += 1) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.getAttribute("href"))) === "#/components/button") {
      reached = true;
      break;
    }
  }
  expect(reached).toBe(true);
  await page.keyboard.press("Enter");
  await expect(page.locator("h1")).toHaveText("Button");
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  expect(await activeTag(page)).toBe("H1");

  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();

  await menuButton.click();
  await page.keyboard.press("Escape");
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
  expect(await activeId(page)).toBe("menu-toggle");
});

test("Escape closes an open Dialog without closing the menu first", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/?theme=dark#/components/dialog");
  const menuButton = page.locator("#menu-toggle");
  await menuButton.click();
  await page.locator("#demo-dialog-open").click();
  await expect(page.locator("#demo-dialog")).toHaveJSProperty("open", true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#demo-dialog")).toHaveJSProperty("open", false);
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#catalog-nav")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  expect(await activeId(page)).toBe("menu-toggle");
});

test("Escape closes an open Tooltip without closing the menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/?theme=dark#/components/tooltip");
  const menuButton = page.locator("#menu-toggle");
  await menuButton.click();
  await page.locator('[data-tooltip][aria-describedby="tip-token"]').hover();
  await expect
    .poll(() => page.locator("#tip-token").evaluate((node) => node.matches(":popover-open")))
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.locator("#tip-token").evaluate((node) => node.matches(":popover-open")))
    .toBe(false);
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#catalog-nav")).toBeVisible();
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
});

test("skip link keeps the route and demo anchors use valid hashes", async ({ page }) => {
  await page.goto("/?theme=dark#/components/button");
  const hashBefore = await page.evaluate(() => location.hash);
  await page.locator(".skip-link").focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => location.hash)).toBe(hashBefore);
  expect(await activeId(page)).toBe("main-content");
  await expect(page.locator("h1")).toHaveText("Button");

  const hrefs = await page.locator('#page-content a[href^="#"]').evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) expect(href).toMatch(/^#\/(?:$|components\/[a-z-]+|foundations\/[a-z-]+)$/);

  await page.locator('.preview-stage a[href="#/foundations/color"]').click();
  await expect(page.locator("h1")).toHaveText("Color");
  await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/foundations/color");

  await page.goto("/?theme=dark#/components/card");
  await page.locator(".preview-stage a.ambar-card").click();
  await expect(page.locator("h1")).toHaveText("Dialog");
  await expect(page.locator('[aria-current="page"]')).toHaveAttribute("href", "#/components/dialog");
});
