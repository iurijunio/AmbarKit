import { test, expect } from "@playwright/test";

const LONG_ROUTE = "/?theme=dark#/components/button";

async function openTouchPage(browser, viewport = { width: 390, height: 844 }) {
  const context = await browser.newContext({ viewport, hasTouch: true });
  const page = await context.newPage();
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

async function dragTouch(cdp, page, start, end) {
  const touch = (type, y) => {
    const touchPoints = type === "touchEnd" ? [] : [{ x: start.x, y, id: 1, radiusX: 2, radiusY: 2, force: 1 }];
    return cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  };
  await touch("touchStart", start.y);
  const steps = 8;
  for (let step = 1; step <= steps; step += 1) {
    const y = Math.round(start.y + ((end.y - start.y) * step) / steps);
    await touch("touchMove", y);
    await page.waitForTimeout(8);
  }
  await touch("touchEnd", end.y);
  await page.waitForTimeout(120);
}

async function scrollMenuToEnd(page, cdp, maxDrags = 4) {
  const x = await page.evaluate(() => window.innerWidth / 2);
  for (let attempt = 0; attempt < maxDrags; attempt += 1) {
    const geometry = await page.evaluate(() => {
      const nav = document.getElementById("catalog-nav");
      const panel = nav.getBoundingClientRect();
      const link = nav.querySelector('a[href="#/components/progress"]').getBoundingClientRect();
      return {
        panelTop: panel.top,
        panelBottom: panel.bottom,
        linkTop: link.top,
        linkBottom: link.bottom,
        viewport: window.innerHeight,
        scrollTop: nav.scrollTop,
      };
    });
    if (geometry.linkBottom <= geometry.viewport + 1 && geometry.linkTop >= geometry.panelTop - 1) break;
    const startY = Math.round(Math.min(geometry.panelBottom - 20, geometry.viewport - 30));
    const endY = Math.round(Math.max(geometry.panelTop + 20, startY - 280));
    await dragTouch(cdp, page, { x, y: startY }, { x, y: endY });
  }
}

async function assertLastLinkReachable(page) {
  const link = page.locator('#catalog-nav a[href="#/components/progress"]');
  await expect(link).toBeVisible();
  const placement = await link.evaluate((element) => {
    const panel = document.getElementById("catalog-nav").getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return {
      withinPanel: rect.top >= panel.top - 1 && rect.bottom <= panel.bottom + 1,
      withinViewport: rect.top >= 0 && rect.bottom <= window.innerHeight + 1,
      hit: Boolean(target?.closest('#catalog-nav a[href="#/components/progress"]')),
    };
  });
  expect(placement.withinPanel, "last link inside panel").toBe(true);
  expect(placement.withinViewport, "last link inside viewport").toBe(true);
  expect(placement.hit, "last link hit target").toBe(true);
  await link.tap();
  await expect(page.locator("h1")).toHaveText("Progress");
  await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
}

async function navGeometry(page) {
  return page.evaluate(() => {
    const nav = document.getElementById("catalog-nav");
    const rect = nav.getBoundingClientRect();
    const style = getComputedStyle(nav);
    const topbar = document.querySelector(".topbar").getBoundingClientRect();
    const main = document.getElementById("main-content").getBoundingClientRect();
    return {
      scrollY: window.scrollY,
      mainTop: main.top,
      topbarBottom: topbar.bottom,
      navTop: rect.top,
      navBottom: rect.bottom,
      navLeft: rect.left,
      navRight: rect.right,
      navHeight: rect.height,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      display: style.display,
      visibility: style.visibility,
      overflowY: style.overflowY,
      scrollHeight: nav.scrollHeight,
      clientHeight: nav.clientHeight,
    };
  });
}

test("mobile menu scrolls by touch drag to its last link on short and landscape viewports", async ({ browser }) => {
  for (const viewport of [{ width: 390, height: 500 }, { width: 844, height: 390 }]) {
    const context = await browser.newContext({ viewport, hasTouch: true });
    const page = await context.newPage();
    try {
      await page.goto(LONG_ROUTE);
      await page.evaluate(() => document.fonts.ready);
      await page.locator("#menu-toggle").tap();
      await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
      const cdp = await context.newCDPSession(page);
      await scrollMenuToEnd(page, cdp);
      expect(await page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop), JSON.stringify(viewport)).toBeGreaterThan(0);
      await assertLastLinkReachable(page);
    } finally {
      await context.close();
    }
  }
});

test("mobile menu scrolls by touch drag after the page was scrolled", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 500 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(LONG_ROUTE);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    const cdp = await context.newCDPSession(page);
    await scrollMenuToEnd(page, cdp);
    expect(await page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await assertLastLinkReachable(page);
  } finally {
    await context.close();
  }
});

test("mobile menu releases desktop min-height and stays scrollable when the viewport shrinks like browser chrome", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(LONG_ROUTE);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.setViewportSize({ width: 390, height: 500 });
    const panel = await page.locator("#catalog-nav").evaluate((nav) => {
      const style = getComputedStyle(nav);
      const rect = nav.getBoundingClientRect();
      return { minHeight: style.minHeight, bottom: rect.bottom, viewport: window.innerHeight };
    });
    expect(panel.minHeight, "fixed mobile panel must not keep 100vh min-height").toBe("0px");
    expect(panel.bottom).toBeLessThanOrEqual(panel.viewport + 1);
    const cdp = await context.newCDPSession(page);
    await scrollMenuToEnd(page, cdp);
    expect(await page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop)).toBeGreaterThan(0);
    await assertLastLinkReachable(page);
  } finally {
    await context.close();
  }
});

test("desktop sticky sidebar scrolls by wheel when shorter than the menu and lets the page scroll when it fits", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 400 });
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  const last = page.locator('#catalog-nav a[href="#/components/progress"]');
  await page.mouse.move(120, 220);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const lastBottom = await last.evaluate((element) => element.getBoundingClientRect().bottom);
    if (lastBottom <= 400) break;
    await page.mouse.wheel(0, 200);
    await page.waitForTimeout(80);
  }
  const short = await page.evaluate(() => {
    const nav = document.getElementById("catalog-nav");
    const panel = nav.getBoundingClientRect();
    const link = nav.querySelector('a[href="#/components/progress"]').getBoundingClientRect();
    return { scrollTop: nav.scrollTop, panelBottom: panel.bottom, linkBottom: link.bottom, viewport: window.innerHeight };
  });
  expect(short.scrollTop).toBeGreaterThan(0);
  expect(short.linkBottom).toBeLessThanOrEqual(short.panelBottom + 1);
  expect(short.linkBottom).toBeLessThanOrEqual(short.viewport + 1);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(LONG_ROUTE);
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(120, 300);
  await page.mouse.wheel(0, 250);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await page.locator("#catalog-nav").evaluate((nav) => nav.scrollTop)).toBe(0);
});

test("menu tapped after scrolling is visible in the viewport, keeps content in place and toggles closed", async ({ browser }) => {
  const { context, page } = await openTouchPage(browser);
  try {
    await page.evaluate(() => window.scrollTo(0, 700));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    const before = await navGeometry(page);
    const menu = page.locator("#menu-toggle");
    await menu.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    const open = await navGeometry(page);
    expect(open.display).not.toBe("none");
    expect(open.navHeight).toBeGreaterThan(0);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navTop).toBeLessThan(open.innerHeight);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
    expect(open.navLeft).toBeGreaterThanOrEqual(0);
    expect(open.navRight).toBeLessThanOrEqual(open.innerWidth);
    expect(open.scrollY).toBe(before.scrollY);
    expect(Math.abs(open.mainTop - before.mainTop)).toBeLessThanOrEqual(1);

    await menu.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    expect((await navGeometry(page)).display).toBe("none");
  } finally {
    await context.close();
  }
});

test("open menu scrolls internally below the topbar on a short viewport", async ({ browser }) => {
  const { context, page } = await openTouchPage(browser, { width: 390, height: 420 });
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    const open = await navGeometry(page);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
    expect(open.overflowY).toBe("auto");
    expect(open.scrollHeight).toBeGreaterThan(open.clientHeight);
    const scrolled = await page.locator("#catalog-nav").evaluate((nav) => {
      nav.scrollTop = 80;
      return nav.scrollTop;
    });
    expect(scrolled).toBeGreaterThan(0);
  } finally {
    await context.close();
  }
});

test("resizing across the 960px breakpoint with the menu open clears the disclosure state", async ({ browser }) => {
  const { context, page } = await openTouchPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.setViewportSize({ width: 1100, height: 844 });
    await expect(page.locator("#menu-toggle")).toBeHidden();
    await expect(page.locator("#catalog-nav")).toBeVisible();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("#menu-toggle")).toBeVisible();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    expect((await navGeometry(page)).display).toBe("none");
  } finally {
    await context.close();
  }
});

test("tapping outside the open menu closes it", async ({ browser }) => {
  const { context, page } = await openTouchPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    await page.touchscreen.tap(200, 20);
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    expect((await navGeometry(page)).display).toBe("none");
  } finally {
    await context.close();
  }
});

test("open menu follows the measured topbar height when it grows", async ({ browser }) => {
  const { context, page } = await openTouchPage(browser);
  try {
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await page.evaluate(() => {
      document.querySelector(".topbar").style.paddingBottom = "80px";
    });
    await page.locator("#menu-toggle").tap();
    const open = await navGeometry(page);
    expect(open.topbarBottom).toBeGreaterThan(90);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
  } finally {
    await context.close();
  }
});

test("200% text at 320px wraps the topbar and the open menu starts below it and stays reachable", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 800 }, hasTouch: true });
  const page = await context.newPage();
  try {
    await page.goto(LONG_ROUTE);
    await page.evaluate(() => document.fonts.ready);
    const normalTopbarHeight = await page.locator(".topbar").evaluate((element) => element.getBoundingClientRect().height);
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const wrappedTopbarHeight = await page.locator(".topbar").evaluate((element) => element.getBoundingClientRect().height);
    expect(wrappedTopbarHeight).toBeGreaterThan(normalTopbarHeight);
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    const open = await navGeometry(page);
    expect(open.display).not.toBe("none");
    expect(open.navHeight).toBeGreaterThan(0);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
    expect(open.overflowY).toBe("auto");

    const lastLink = page.locator('#catalog-nav a[href="#/components/progress"]');
    await lastLink.scrollIntoViewIfNeeded();
    const panel = await page.locator("#catalog-nav").boundingBox();
    const target = await lastLink.boundingBox();
    expect(target.y).toBeGreaterThanOrEqual(panel.y - 1);
    expect(target.y + target.height).toBeLessThanOrEqual(panel.y + panel.height + 1);
    await lastLink.tap();
    await expect(page.locator("h1")).toHaveText("Progress");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
  } finally {
    await context.close();
  }
});

test("tapping Menu before the script loads keeps state consistent, then the loaded script opens the overlay", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  try {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route(/\/main\.js(?:\?.*)?$/, async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto(LONG_ROUTE, { waitUntil: "commit" });
    await page.waitForSelector("#menu-toggle", { state: "attached" });
    const menu = page.locator("#menu-toggle");
    await menu.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    expect(await page.locator("#catalog-nav").isVisible()).toBe(false);
    release();
    await expect(page.locator("h1")).toHaveText("Button");
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo(0, 600));
    await menu.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    const open = await navGeometry(page);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
  } finally {
    await context.close();
  }
});

test("menu can be reopened after navigation and after reloading a scrolled page", async ({ browser }) => {
  const { context, page } = await openTouchPage(browser);
  try {
    await page.locator("#menu-toggle").tap();
    await page.locator('#catalog-nav a[href="#/components/card"]').tap();
    await expect(page.locator("h1")).toHaveText("Card");
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "false");
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    let open = await navGeometry(page);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
    await page.locator("#menu-toggle").tap();

    await page.evaluate(() => window.scrollTo(0, 400));
    await page.reload();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("h1")).toHaveText("Card");
    await page.locator("#menu-toggle").tap();
    await expect(page.locator("#menu-toggle")).toHaveAttribute("aria-expanded", "true");
    open = await navGeometry(page);
    expect(open.navTop).toBeGreaterThanOrEqual(open.topbarBottom - 1);
    expect(open.navBottom).toBeLessThanOrEqual(open.innerHeight + 1);
  } finally {
    await context.close();
  }
});
