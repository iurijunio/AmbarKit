import { test, expect } from "@playwright/test";
import { append, fixture, isOpen, openCatalog } from "./tooltip-helpers.js";

test("keyboard focus opens; Esc dismisses until focus leaves; trigger attributes stay untouched", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:160px;left:80px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="t-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="t-trigger" class="ambar-button" type="button" data-tooltip aria-describedby="t-tip">Help</button>
      <button id="t-after" class="ambar-button" type="button" data-variant="secondary">After</button>
      <div class="ambar-tooltip" id="t-tip" role="tooltip" popover="hint">Keyboard hint</div>
    </div>`,
  );
  const trigger = page.locator("#t-trigger");
  const original = await trigger.evaluate((element) => element.outerHTML);

  await page.locator("#t-before").focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("t-trigger");
  await expect.poll(() => isOpen(page, "#t-tip")).toBe(true);
  expect(await trigger.evaluate((element) => element.outerHTML)).toBe(original);

  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#t-tip")).toBe(false);

  const box = await trigger.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(60);
  expect(await isOpen(page, "#t-tip")).toBe(false);
  await page.mouse.move(5, 5);

  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("t-after");
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("t-trigger");
  await expect.poll(() => isOpen(page, "#t-tip")).toBe(true);
  expect(await trigger.evaluate((element) => element.outerHTML)).toBe(original);
});

test("Esc dismisses a hover tooltip and leaving resets it", async ({ page }) => {
  await openCatalog(page);
  await append(page, fixture("h-trigger", "Hover hint", "top:220px;left:160px;"));
  await page.locator("#h-trigger").hover();
  await expect.poll(() => isOpen(page, "#h-trigger-tip")).toBe(true);

  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#h-trigger-tip")).toBe(false);
  const box = await page.locator("#h-trigger").boundingBox();
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
  await page.waitForTimeout(60);
  expect(await isOpen(page, "#h-trigger-tip")).toBe(false);

  await page.mouse.move(5, 5);
  await page.locator("#h-trigger").hover();
  await expect.poll(() => isOpen(page, "#h-trigger-tip")).toBe(true);
});

test("pointer can move from the trigger onto the tooltip, and leaving closes it", async ({ page }) => {
  await openCatalog(page);
  await append(page, fixture("p-trigger", "Hoverable tooltip copy", "top:260px;left:180px;"));
  const trigger = page.locator("#p-trigger");
  await trigger.hover();
  await expect.poll(() => isOpen(page, "#p-trigger-tip")).toBe(true);

  const triggerBox = await trigger.boundingBox();
  const tipBox = await page.locator("#p-trigger-tip").boundingBox();
  expect(await page.locator("#p-trigger-tip").getAttribute("data-placement")).toBe("top");
  expect(tipBox.y + tipBox.height).toBeLessThanOrEqual(triggerBox.y);

  const gapPoint = { x: triggerBox.x + triggerBox.width / 2, y: triggerBox.y - 3 };
  await page.mouse.move(gapPoint.x, gapPoint.y);
  await page.waitForTimeout(60);
  expect(await isOpen(page, "#p-trigger-tip")).toBe(true);

  await page.mouse.move(tipBox.x + tipBox.width / 2, tipBox.y + tipBox.height / 2);
  await page.waitForTimeout(350);
  expect(await isOpen(page, "#p-trigger-tip")).toBe(true);

  await page.mouse.move(5, 300);
  await expect.poll(() => isOpen(page, "#p-trigger-tip")).toBe(false);
});

test("Esc does not reopen when the pointer moves from a child onto the trigger padding", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:220px;left:160px;z-index:3;">
      <button id="n-trigger" class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="n-tip" style="padding:12px 24px;"><span id="n-inner">Label</span></button>
      <div class="ambar-tooltip" id="n-tip" role="tooltip" popover="hint">Nested hint</div>
    </div>`,
  );
  await page.locator("#n-inner").hover();
  await expect.poll(() => isOpen(page, "#n-tip")).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#n-tip")).toBe(false);

  const box = await page.locator("#n-trigger").boundingBox();
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await page.waitForTimeout(80);
  expect(await isOpen(page, "#n-tip")).toBe(false);
});

test("a focused trigger stays open while the mouse passes over and leaves", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:180px;left:90px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="fa-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fa-trigger" class="ambar-button" type="button" data-tooltip aria-describedby="fa-tip">Help</button>
      <button id="fa-after" class="ambar-button" type="button" data-variant="secondary">After</button>
      <div class="ambar-tooltip" id="fa-tip" role="tooltip" popover="hint">Focus stays</div>
    </div>`,
  );
  await page.locator("#fa-before").focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("fa-trigger");
  await expect.poll(() => isOpen(page, "#fa-tip")).toBe(true);

  await page.locator("#fa-trigger").hover();
  await page.waitForTimeout(60);
  expect(await isOpen(page, "#fa-tip")).toBe(true);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(80);
  expect(await isOpen(page, "#fa-tip")).toBe(true);
});

test("a hovered trigger stays open when focus moves away", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:180px;left:90px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="fb-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fb-trigger" class="ambar-button" type="button" data-tooltip aria-describedby="fb-tip">Help</button>
      <button id="fb-after" class="ambar-button" type="button" data-variant="secondary">After</button>
      <div class="ambar-tooltip" id="fb-tip" role="tooltip" popover="hint">Hover stays</div>
    </div>`,
  );
  await page.locator("#fb-before").focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => isOpen(page, "#fb-tip")).toBe(true);
  await page.locator("#fb-trigger").hover();
  await page.waitForTimeout(60);
  await page.evaluate(() => document.getElementById("fb-after").focus());
  await page.waitForTimeout(80);
  expect(await isOpen(page, "#fb-tip")).toBe(true);

  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#fb-tip")).toBe(false);
});

test("pointer over the tooltip counts as hover when the trigger loses focus", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:280px;left:140px;z-index:3;">
      <button id="fc-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fc-trigger" class="ambar-button" type="button" data-tooltip aria-describedby="fc-tip">Help</button>
      <button id="fc-after" class="ambar-button" type="button" data-variant="secondary">After</button>
      <div class="ambar-tooltip" id="fc-tip" role="tooltip" popover="hint">Tooltip counts as hover</div>
    </div>`,
  );
  await page.locator("#fc-before").focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => isOpen(page, "#fc-tip")).toBe(true);
  const tipBox = await page.locator("#fc-tip").boundingBox();
  await page.mouse.move(tipBox.x + tipBox.width / 2, tipBox.y + tipBox.height / 2);
  await page.waitForTimeout(80);
  await page.evaluate(() => document.getElementById("fc-after").focus());
  await page.waitForTimeout(80);
  expect(await isOpen(page, "#fc-tip")).toBe(true);

  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#fc-tip")).toBe(false);
});

test("touch and pointercancel clear stale hover state", async ({ page }) => {
  await openCatalog(page);
  await append(page, fixture("st-trigger", "Stale hover", "top:220px;left:140px;"));
  await page.locator("#st-trigger").hover();
  await expect.poll(() => isOpen(page, "#st-trigger-tip")).toBe(true);
  await page.evaluate(() => {
    document.getElementById("st-trigger").dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerType: "mouse" }));
  });
  await expect.poll(() => isOpen(page, "#st-trigger-tip")).toBe(false);

  await page.mouse.move(5, 5);
  await page.locator("#st-trigger").hover();
  await expect.poll(() => isOpen(page, "#st-trigger-tip")).toBe(true);
  await page.evaluate(() => {
    document.getElementById("st-trigger").dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "touch" }));
  });
  await expect.poll(() => isOpen(page, "#st-trigger-tip")).toBe(false);
});

test("touch tap info opens, long press runs no action, tap runs action and outside tap closes", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 900, height: 600 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  try {
    await page.goto("/?theme=dark");
    await page.evaluate(() => document.fonts.ready);
    await append(
      page,
      `<div style="position:fixed;top:160px;left:100px;z-index:5;display:flex;gap:16px;align-items:center;">
        <button id="touch-tap" class="ambar-button" type="button" data-variant="secondary" data-tooltip data-tooltip-trigger="tap" aria-describedby="touch-tap-tip">Info</button>
        <div class="ambar-tooltip" id="touch-tap-tip" role="tooltip" popover="hint">Tap info hint</div>
        <button id="touch-hold" class="ambar-button" type="button" data-tooltip aria-describedby="touch-hold-tip">Delete</button>
        <div class="ambar-tooltip" id="touch-hold-tip" role="tooltip" popover="hint">Long press hint</div>
        <span id="touch-outside" style="padding:16px">Outside</span>
      </div>`,
    );
    await page.evaluate(() => {
      window.__touchClicks = 0;
      document.getElementById("touch-hold").addEventListener("click", () => {
        window.__touchClicks += 1;
      });
    });
    const center = async (selector) => {
      const box = await page.locator(selector).boundingBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const tap = async (selector) => {
      const point = await center(selector);
      await page.touchscreen.tap(point.x, point.y);
      await page.waitForTimeout(80);
    };

    await tap("#touch-tap");
    await expect.poll(() => isOpen(page, "#touch-tap-tip")).toBe(true);
    await page.evaluate(() => {
      const tip = document.getElementById("touch-tap-tip");
      window.__tapToggles = [];
      tip.addEventListener("toggle", (event) => window.__tapToggles.push(event.newState));
    });
    await tap("#touch-tap");
    await expect.poll(() => isOpen(page, "#touch-tap-tip")).toBe(true);
    expect(await page.evaluate(() => window.__tapToggles)).toEqual([]);
    await tap("#touch-outside");
    await expect.poll(() => isOpen(page, "#touch-tap-tip")).toBe(false);

    const hold = await center("#touch-hold");
    await touch("touchStart", hold.x, hold.y);
    await page.waitForTimeout(600);
    await expect.poll(() => isOpen(page, "#touch-hold-tip")).toBe(true);
    expect(await page.evaluate(() => window.__touchClicks)).toBe(0);
    await touch("touchEnd", hold.x, hold.y);
    await page.waitForTimeout(120);
    await expect.poll(() => isOpen(page, "#touch-hold-tip")).toBe(true);
    expect(await page.evaluate(() => window.__touchClicks)).toBe(0);
    await tap("#touch-outside");
    await expect.poll(() => isOpen(page, "#touch-hold-tip")).toBe(false);

    await tap("#touch-hold");
    await expect.poll(() => page.evaluate(() => window.__touchClicks)).toBe(1);
    await expect.poll(() => isOpen(page, "#touch-hold-tip")).toBe(false);
  } finally {
    await context.close();
  }
});

test("long press cancel clears the click shield and touch tooltips close for mouse and keyboard", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 900, height: 600 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const touch = (type, point = {}) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x: point.x, y: point.y, id: 1 }],
    });
  try {
    await page.goto("/?theme=dark");
    await page.evaluate(() => document.fonts.ready);
    await append(
      page,
      `<div style="position:fixed;top:160px;left:80px;z-index:5;display:flex;gap:16px;align-items:center;">
        <button id="cancel-hold" class="ambar-button" type="button" data-tooltip aria-describedby="cancel-tip">Hold</button>
        <div class="ambar-tooltip" id="cancel-tip" role="tooltip" popover="hint">Hold hint</div>
        <button id="tap-open" class="ambar-button" type="button" data-variant="secondary" data-tooltip data-tooltip-trigger="tap" aria-describedby="tap-open-tip">Info</button>
        <div class="ambar-tooltip" id="tap-open-tip" role="tooltip" popover="hint">Tap hint</div>
        <button id="other" class="ambar-button" type="button" data-variant="secondary">Other</button>
      </div>`,
    );
    await page.evaluate(() => {
      window.__otherClicks = 0;
      document.getElementById("other").addEventListener("click", () => {
        window.__otherClicks += 1;
      });
    });
    const center = async (selector) => {
      const box = await page.locator(selector).boundingBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const tap = async (selector) => {
      const point = await center(selector);
      await page.touchscreen.tap(point.x, point.y);
      await page.waitForTimeout(80);
    };

    const hold = await center("#cancel-hold");
    await touch("touchStart", hold);
    await page.waitForTimeout(620);
    await expect.poll(() => isOpen(page, "#cancel-tip")).toBe(true);
    await touch("touchCancel");
    await page.locator("#other").focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => window.__otherClicks)).toBe(1);
    await page.keyboard.press("Escape");

    await tap("#tap-open");
    await expect.poll(() => isOpen(page, "#tap-open-tip")).toBe(true);
    await page.locator("#other").click();
    await expect.poll(() => isOpen(page, "#tap-open-tip")).toBe(false);
    await expect(page.locator("#tap-open-tip")).toHaveAttribute("popover", "hint");

    await tap("#tap-open");
    await expect.poll(() => isOpen(page, "#tap-open-tip")).toBe(true);
    await page.locator("#tap-open").hover();
    await page.mouse.move(5, 5);
    await expect.poll(() => isOpen(page, "#tap-open-tip")).toBe(false);

    await tap("#tap-open");
    await expect.poll(() => isOpen(page, "#tap-open-tip")).toBe(true);
    await page.locator("#other").focus();
    await expect.poll(() => isOpen(page, "#tap-open-tip")).toBe(false);
  } finally {
    await context.close();
  }
});

test("Esc inside an open Dialog closes only the tooltip", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<button id="d-open" class="ambar-button" type="button" commandfor="t-dialog" command="show-modal" style="position:fixed;top:70px;left:80px;z-index:3;">Open dialog</button>
    <dialog id="t-dialog" class="ambar-dialog" closedby="any" aria-labelledby="t-dialog-title">
      <h2 class="ambar-dialog__title" id="t-dialog-title">Dialog with tooltip</h2>
      <button id="d-trigger" class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="d-tip">Info</button>
      <div class="ambar-tooltip" id="d-tip" role="tooltip" popover="hint">Tooltip inside the dialog</div>
      <div class="ambar-dialog__footer">
        <button id="d-close" class="ambar-button" type="button" commandfor="t-dialog" command="close">Close</button>
      </div>
    </dialog>`,
  );
  await page.locator("#d-open").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#t-dialog")).toHaveJSProperty("open", true);

  const current = await page.evaluate(() => document.activeElement?.id);
  if (current === "d-trigger") {
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
  } else {
    await page.keyboard.press("Shift+Tab");
  }
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("d-trigger");
  await expect.poll(() => isOpen(page, "#d-tip")).toBe(true);

  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#d-tip")).toBe(false);
  expect(await page.locator("#t-dialog").evaluate((dialog) => dialog.open)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(page.locator("#t-dialog")).toHaveJSProperty("open", false);
});

test("trigger or tooltip removal closes the tooltip", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openCatalog(page);
  await append(page, `${fixture("r1-trigger", "Remove trigger")}${fixture("r2-trigger", "Remove tooltip", "top:240px;left:120px;")}`);

  await page.locator("#r1-trigger").hover();
  await expect.poll(() => isOpen(page, "#r1-trigger-tip")).toBe(true);
  await page.evaluate(() => document.getElementById("r1-trigger").remove());
  await expect.poll(() => isOpen(page, "#r1-trigger-tip")).toBe(false);

  await page.locator("#r2-trigger").hover();
  await expect.poll(() => isOpen(page, "#r2-trigger-tip")).toBe(true);
  await page.evaluate(() => document.getElementById("r2-trigger-tip").remove());
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll(".ambar-tooltip")].filter(
            (element) => element.matches(":popover-open") || element.getAttribute("data-open") === "true",
          ).length,
      ),
    )
    .toBe(0);
  await page.mouse.move(5, 5);
  await page.locator("#r2-trigger").hover();
  await page.waitForTimeout(80);
  expect(errors).toEqual([]);
});

test("tooltip flips below near the top and clamps horizontally at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await openCatalog(page);
  await append(
    page,
    `${fixture("f-top", "A tooltip long enough to wrap inside a narrow viewport.", "top:4px;left:24px;")}${fixture("f-right", "Clamped near the right edge.", "top:240px;left:268px;")}`,
  );

  await page.locator("#f-top").hover();
  await expect.poll(() => isOpen(page, "#f-top-tip")).toBe(true);
  const top = await page.evaluate(() => {
    const trigger = document.getElementById("f-top").getBoundingClientRect();
    const tip = document.getElementById("f-top-tip").getBoundingClientRect();
    return {
      placement: document.getElementById("f-top-tip").dataset.placement,
      triggerBottom: trigger.bottom,
      left: tip.left,
      right: tip.right,
      width: tip.width,
    };
  });
  expect(top.placement).toBe("bottom");
  expect(top.left).toBeGreaterThanOrEqual(11.5);
  expect(top.right).toBeLessThanOrEqual(308.5);
  expect(top.width).toBeLessThanOrEqual(296.5);

  await page.locator("#f-right").hover();
  await expect.poll(() => isOpen(page, "#f-right-tip")).toBe(true);
  const right = await page.evaluate(() => {
    const tip = document.getElementById("f-right-tip").getBoundingClientRect();
    return { left: tip.left, right: tip.right };
  });
  expect(right.left).toBeGreaterThanOrEqual(11.5);
  expect(right.right).toBeLessThanOrEqual(308.5);
});

test("scroll and resize reposition or hide the open tooltip", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:absolute;top:420px;left:140px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="s-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="s-trigger" class="ambar-button" type="button" data-tooltip aria-describedby="s-tip">Scroll trigger</button>
      <div class="ambar-tooltip" id="s-tip" role="tooltip" popover="hint">Moves with its trigger</div>
    </div>`,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator("#s-before").focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("s-trigger");
  await expect.poll(() => isOpen(page, "#s-tip")).toBe(true);
  const before = await page.locator("#s-tip").boundingBox();

  await page.evaluate(() => window.scrollTo(0, 140));
  await expect
    .poll(
      async () => {
        const top = await page.evaluate(() => {
          const tip = document.getElementById("s-tip");
          if (!tip.matches(":popover-open")) return null;
          return tip.getBoundingClientRect().top;
        });
        return top === null ? null : before.y - top;
      },
      { message: "tooltip must stay open and reposition after scroll" },
    )
    .toBeGreaterThan(100);

  await page.setViewportSize({ width: 900, height: 520 });
  await expect
    .poll(
      async () => {
        const afterResize = await page.evaluate(() => {
          const tip = document.getElementById("s-tip");
          if (!tip.matches(":popover-open")) return null;
          const rect = tip.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: innerWidth, height: innerHeight };
        });
        if (!afterResize) return false;
        return (
          afterResize.left >= 0 &&
          afterResize.right <= afterResize.width &&
          afterResize.top >= 0 &&
          afterResize.bottom <= afterResize.height
        );
      },
      { message: "tooltip must stay open and fit after resize" },
    )
    .toBe(true);
});
