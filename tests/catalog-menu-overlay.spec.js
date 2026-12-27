import { test, expect } from "@playwright/test";

const LONG_ROUTE = "/?theme=dark#/components/empty";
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
    topbar: document.querySelector(".topbar").inert,
    main: document.getElementById("main-content").inert,
    footer: document.querySelector(".footer").inert,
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

test("open menu makes topbar, content, footer and skip link inert; Tab stays out of them", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await inertState(page)).toEqual({ topbar: true, main: true, footer: true, skip: true, nav: false });
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("menu-close");

    await page.locator(LAST_LINK).focus();
    await page.keyboard.press("Tab");
    const afterTab = await page.evaluate(() => ({
      inInert: Boolean(document.activeElement?.closest(".topbar, #main-content, .footer, .skip-link")),
      active: document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName,
    }));
    expect(afterTab.inInert, `Tab landed on ${afterTab.active}`).toBe(false);
    expect(afterTab.active).not.toBe("");
  } finally {
    await context.close();
  }
});

for (const route of ["input", "checkbox", "radio"]) {
  test(`${route} layers stay behind the open menu`, async ({ browser }) => {
    const { context, page } = await openMenuPage(browser);
    try {
      await page.goto(`/?theme=dark#/components/${route}`);
      await expect(page.locator("h1")).toHaveText(route, { ignoreCase: true });
      // Opaque marks: transparent inputs would not show in the picture.
      await page.addStyleTag({ content: ".ambar-checkbox__input, .ambar-radio__input { opacity: 1 !important; } * { transition: none !important; }" });
      await page.locator("#menu-toggle").tap();
      const nav = page.locator("#catalog-nav");
      await expect(nav).toBeVisible();
      // Whole pixels only: the last row of a fractional height blends with the page behind it.
      const box = await nav.boundingBox();
      const clip = { x: box.x, y: Math.ceil(box.y), width: Math.floor(box.width), height: Math.floor(box.height) - 1 };
      const withContent = await page.screenshot({ clip });
      await page.addStyleTag({ content: ".topbar, #main-content, .topbar *, #main-content * { visibility: hidden !important; }" });
      expect(withContent.equals(await page.screenshot({ clip }))).toBe(true);
    } finally {
      await context.close();
    }
  });
}

test("Escape closes the menu, clears inert and keeps skip and focus working", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#menu-toggle")).toBeFocused();
    expect(await inertState(page)).toEqual({ topbar: false, main: false, footer: false, skip: false, nav: true });

    await page.locator(".skip-link").focus();
    await page.keyboard.press("Enter");
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("main-content");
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
    await expect(page.locator("#catalog-nav")).toBeVisible();
    await expect.poll(() => inertState(page)).toEqual({ topbar: false, main: false, footer: false, skip: false, nav: false });
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("H1");

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("#menu-toggle")).toBeVisible();
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.locator('#catalog-nav details[data-category="Content"] > summary').tap();
    await page.locator('#catalog-nav a[href="#/components/card"]').tap();
    await expect(page.locator("h1")).toHaveText("Card");
    expect(await inertState(page)).toEqual({ topbar: false, main: false, footer: false, skip: false, nav: true });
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
    await page.locator("#menu-close").focus();
    await page.keyboard.press("Shift+Tab");
    let active = await page.evaluate(() => ({
      inHeader: Boolean(document.activeElement?.closest(".menu-header")),
      inInert: Boolean(document.activeElement?.closest(".topbar, #main-content, .footer, .skip-link")),
    }));
    expect(active).toEqual({ inHeader: true, inInert: false });
    await page.keyboard.press("Shift+Tab");
    active = await page.evaluate(() => ({
      inHeader: Boolean(document.activeElement?.closest(".menu-header")),
      inInert: Boolean(document.activeElement?.closest(".topbar, #main-content, .footer, .skip-link")),
    }));
    expect(active.inInert).toBe(false);
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await inertState(page)).toEqual({ topbar: true, main: true, footer: true, skip: true, nav: false });
  } finally {
    await context.close();
  }
});

test("browser Back while the menu is open clears inert and scroll lock", async ({ browser }) => {
  const { context, page } = await openMenuPage(browser);
  try {
    await expect(page.locator("h1")).toHaveText("Empty State");
    await page.evaluate(() => {
      location.hash = "#/components/card";
    });
    await expect(page.locator("h1")).toHaveText("Card");
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    expect(await inertState(page)).toEqual({ topbar: true, main: true, footer: true, skip: true, nav: false });
    expect(await page.evaluate(() => document.documentElement.style.overflowY)).toBe("hidden");

    await page.goBack();
    await expect(page.locator("h1")).toHaveText("Empty State");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    expect(await inertState(page)).toEqual({ topbar: false, main: false, footer: false, skip: false, nav: true });
    expect(await page.evaluate(() => document.documentElement.style.overflowY)).toBe("");
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("H1");
  } finally {
    await context.close();
  }
});

test("open menu locks page wheel scroll over the page and preserves layout and scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 360));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  const before = await layout(page);

  await page.locator("#menu-toggle").click();
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#catalog-nav")).toHaveCSS("transform", "none");
  expect(await layout(page)).toEqual(before);

  const panel = await page.locator("#catalog-nav").boundingBox();
  expect(panel.x).toBe(0);
  expect(panel.y).toBe(0);
  expect(panel.height).toBeCloseTo(600, 0);
  await page.mouse.move(195, 300);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY)).toBe(before.scrollY);
  await expect.poll(() => page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop)).toBeGreaterThan(0);
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");

  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
  expect(await layout(page)).toEqual(before);
});

test("open menu blocks keyboard page scroll and keeps panel scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, 240));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(150);
  const before = await layout(page);

  await page.locator("#menu-toggle").click();
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#menu-close")).toBeFocused();
  await expect(page.locator("#catalog-nav")).toHaveCSS("transform", "none");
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

test("mobile menu slides from the right and closes with the animation tokens, instant with reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto("/?theme=dark#/");
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#menu-toggle").tap();
    const opening = await page.evaluate(() => {
      const nav = document.getElementById("catalog-nav");
      return {
        animating: document.documentElement.dataset.menuAnimating,
        duration: getComputedStyle(nav).transitionDuration,
        width: nav.getBoundingClientRect().width,
      };
    });
    expect(opening.animating).toBe("true");
    expect(opening.duration).toContain("0.2s");
    await page.waitForTimeout(50);
    const midOpen = await page.evaluate(() => {
      const nav = document.getElementById("catalog-nav");
      return {
        transform: getComputedStyle(nav).transform,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(midOpen.transform).not.toBe("none");
    expect(midOpen.overflow).toBeLessThanOrEqual(0);
    await page.waitForTimeout(240);
    const opened = await page.evaluate(() => ({
      transform: getComputedStyle(document.getElementById("catalog-nav")).transform,
      animating: document.documentElement.dataset.menuAnimating ?? "",
    }));
    expect(opened.transform).toBe("none");
    expect(opened.animating).toBe("");

    await page.locator("#menu-close").tap();
    await page.waitForTimeout(50);
    const midClose = await page.evaluate(() => ({
      visibility: getComputedStyle(document.getElementById("catalog-nav")).visibility,
      transform: getComputedStyle(document.getElementById("catalog-nav")).transform,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    expect(midClose.visibility).toBe("visible");
    expect(midClose.transform).not.toBe("none");
    expect(midClose.overflow).toBeLessThanOrEqual(0);
    await page.waitForTimeout(240);
    expect(await page.locator("#catalog-nav").evaluate((nav) => getComputedStyle(nav).visibility)).toBe("hidden");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator("#menu-toggle").tap();
    await page.waitForTimeout(20);
    const instant = await page.evaluate(() => ({
      transform: getComputedStyle(document.getElementById("catalog-nav")).transform,
      duration: getComputedStyle(document.getElementById("catalog-nav")).transitionDuration,
      visible: getComputedStyle(document.getElementById("catalog-nav")).visibility,
    }));
    expect(instant.transform).toBe("none");
    expect(instant.duration).toContain("0s");
    expect(instant.visible).toBe("visible");
    await page.locator("#menu-close").tap();
    await page.waitForTimeout(20);
    expect(await page.locator("#catalog-nav").evaluate((nav) => getComputedStyle(nav).visibility)).toBe("hidden");
  } finally {
    await context.close();
  }
});
