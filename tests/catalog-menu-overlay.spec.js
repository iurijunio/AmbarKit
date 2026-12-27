import { test, expect } from "@playwright/test";

const LONG_ROUTE = "/?theme=dark#/components/button";
const LAST_LINK = '#catalog-nav a[href="#/components/empty"]';

async function openMenuPage(browser, { viewport = { width: 390, height: 844 }, touch = true } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: touch });
  const page = await context.newPage();
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

const inertState = (page) =>
  page.evaluate(() => ({
    main: document.getElementById("main-content").inert,
    skip: document.querySelector(".skip-link").inert,
    nav: document.getElementById("catalog-nav").inert,
  }));

const layout = (page) =>
  page.evaluate(() => {
    const topbar = document.querySelector(".topbar").getBoundingClientRect();
    const main = document.getElementById("main-content").getBoundingClientRect();
    return {
      scrollY: window.scrollY,
      clientWidth: document.documentElement.clientWidth,
      topbar: { top: topbar.top, left: topbar.left, width: topbar.width },
      main: { top: main.top, left: main.left, width: main.width },
    };
  });

test("open menu makes content and skip link inert; Tab past the last link stays out of content", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await inertState(page)).toEqual({ main: true, skip: true, nav: false });

    await page.locator(LAST_LINK).focus();
    await page.keyboard.press("Tab");
    const afterTab = await page.evaluate(() => ({
      inMain: Boolean(document.activeElement?.closest("#main-content")),
      isSkip: Boolean(document.activeElement?.closest(".skip-link")),
      active: document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName,
    }));
    expect(afterTab.inMain, `Tab landed on ${afterTab.active}`).toBe(false);
    expect(afterTab.isSkip, `Tab landed on ${afterTab.active}`).toBe(false);
    expect(afterTab.active).not.toBe("");
  } finally {
    await context.close();
  }
});

for (const route of ["input", "checkbox"]) {
  test(`${route} layers stay behind the open menu`, async ({ browser }) => {
    const { context, page } = await openMenuPage(browser);
    try {
      await page.goto(`/?theme=dark#/components/${route}`);
      await expect(page.locator("h1")).toHaveText(route, { ignoreCase: true });
      // Opaque marks: the checkbox input is transparent, so its layer would not show in the picture.
      await page.addStyleTag({ content: ".ambar-checkbox__input { opacity: 1 !important; } * { transition: none !important; }" });
      await page.locator("#menu-toggle").tap();
      const nav = page.locator("#catalog-nav");
      await expect(nav).toBeVisible();
      // Whole pixels only: the last row of a fractional height blends with the page behind it.
      const box = await nav.boundingBox();
      const clip = { x: box.x, y: Math.ceil(box.y), width: Math.floor(box.width), height: Math.floor(box.height) - 1 };
      const withContent = await page.screenshot({ clip });
      await page.addStyleTag({ content: "#main-content, #main-content * { visibility: hidden !important; }" });
      expect(withContent.equals(await page.screenshot({ clip }))).toBe(true);
    } finally {
      await context.close();
    }
  });
}

test("Escape and outside tap close the menu, clear inert and keep skip and focus working", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#menu-toggle")).toBeFocused();
    expect(await inertState(page)).toEqual({ main: false, skip: false, nav: false });

    await page.locator(".skip-link").focus();
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("main-content");

    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await expect.poll(() => page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop)).toBe(0);
    const panel = await page.locator("#catalog-nav").boundingBox();
    const tapY = Math.min(844 - 8, panel.y + panel.height + 40);
    await page.touchscreen.tap(195, tapY);
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    expect(await inertState(page)).toEqual({ main: false, skip: false, nav: false });
  } finally {
    await context.close();
  }
});

test("crossing 960px and route navigation clear inert before focus moves", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.setViewportSize({ width: 1100, height: 844 });
    await expect(page.locator("#menu-toggle")).toBeHidden();
    await expect.poll(() => inertState(page)).toEqual({ main: false, skip: false, nav: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("#menu-toggle")).toBeVisible();
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.locator('#catalog-nav a[href="#/components/card"]').tap();
    await expect(page.locator("h1")).toHaveText("Card");
    expect(await inertState(page)).toEqual({ main: false, skip: false, nav: false });
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("H1");
  } finally {
    await context.close();
  }
});

test("Shift+Tab from the menu stays out of inert content", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.locator('#catalog-nav a[href="#/"]').focus();
    await page.keyboard.press("Shift+Tab");
    let active = await page.evaluate(() => ({
      id: document.activeElement?.id,
      inMain: Boolean(document.activeElement?.closest("#main-content")),
    }));
    expect(active).toEqual({ id: "menu-toggle", inMain: false });
    await page.keyboard.press("Shift+Tab");
    active = await page.evaluate(() => ({
      id: document.activeElement?.id,
      inMain: Boolean(document.activeElement?.closest("#main-content")),
    }));
    expect(active.inMain).toBe(false);
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await inertState(page)).toEqual({ main: true, skip: true, nav: false });
  } finally {
    await context.close();
  }
});

test("browser Back while the menu is open clears inert and scroll lock", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await expect(page.locator("h1")).toHaveText("Button");
    await page.evaluate(() => {
      location.hash = "#/components/card";
    });
    await expect(page.locator("h1")).toHaveText("Card");
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await inertState(page)).toEqual({ main: true, skip: true, nav: false });
    expect(await page.evaluate(() => document.documentElement.style.overflowY)).toBe("hidden");

    await page.goBack();
    await expect(page.locator("h1")).toHaveText("Button");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    expect(await inertState(page)).toEqual({ main: false, skip: false, nav: false });
    expect(await page.evaluate(() => document.documentElement.style.overflowY)).toBe("");
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("H1");
  } finally {
    await context.close();
  }
});

test("open menu locks page wheel scroll over exposed content and preserves layout and scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 360));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  const before = await layout(page);

  await page.locator("#menu-toggle").click();
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
  expect(await layout(page)).toEqual(before);

  const panel = await page.locator("#catalog-nav").boundingBox();
  expect(panel.y + panel.height).toBeLessThan(1000 - 40);
  const exposedY = Math.min(1000 - 20, panel.y + panel.height + 40);
  const exposedHit = await page.evaluate((y) => {
    const hit = document.elementFromPoint(195, y);
    return Boolean(hit?.closest("#catalog-nav"));
  }, exposedY);
  expect(exposedHit).toBe(false);

  await page.mouse.move(195, exposedY);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY)).toBe(before.scrollY);
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");

  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
  expect(await layout(page)).toEqual(before);
});

test("open menu blocks keyboard page scroll from the menu button and keeps panel scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 240));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(150);
  const before = await layout(page);

  await page.locator("#menu-toggle").click();
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
  await page.locator("#menu-toggle").focus();
  expect(await layout(page)).toEqual(before);

  const panel = await page.locator("#catalog-nav").boundingBox();
  await page.mouse.move(195, panel.y + 100);
  await page.mouse.wheel(0, 180);
  await expect.poll(() => page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop)).toBeGreaterThan(0);

  await page.keyboard.press("PageDown");
  await page.waitForTimeout(150);
  expect(await layout(page)).toEqual(before);
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");

  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
  expect(await layout(page)).toEqual(before);
});
