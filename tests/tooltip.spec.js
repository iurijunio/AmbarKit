import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const moduleUrl = (file) => `${encodeURI(`/@fs/${path.join(root, file).replace(/\\/g, "/")}`)}?v=${Date.now()}`;

function fixture(id, text, position = "top:160px;left:120px;") {
  return `<div style="position:fixed;${position}z-index:3;">
    <button id="${id}" class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="${id}-tip">Trigger</button>
    <div class="ambar-tooltip" id="${id}-tip" role="tooltip" popover="hint">${text}</div>
  </div>`;
}

async function openCatalog(page, theme = "dark") {
  await page.goto(`/?theme=${theme}`);
  await page.evaluate(() => document.fonts.ready);
}

async function append(page, html) {
  await page.evaluate((markup) => {
    const host = document.createElement("div");
    host.id = "test-host";
    host.innerHTML = markup;
    document.body.append(host);
  }, html);
}

function isOpen(page, selector) {
  return page.evaluate((target) => {
    const element = document.querySelector(target);
    return Boolean(element && (element.matches(":popover-open") || element.getAttribute("data-open") === "true"));
  }, selector);
}

function parseRgb(value) {
  return value.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg, bg) {
  const a = luminance(parseRgb(fg));
  const b = luminance(parseRgb(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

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

test("touch context ignores hover and tap", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, viewport: { width: 900, height: 600 } });
  const page = await context.newPage();
  try {
    await page.goto("/?theme=dark");
    await page.evaluate(() => document.fonts.ready);
    await append(page, fixture("touch-trigger", "Touch should not open", "top:180px;left:120px;"));
    const box = await page.locator("#touch-trigger").boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(120);
    expect(await isOpen(page, "#touch-trigger-tip")).toBe(false);
    await page.evaluate(() => {
      document.getElementById("touch-trigger").dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "touch" }));
    });
    await page.waitForTimeout(60);
    expect(await isOpen(page, "#touch-trigger-tip")).toBe(false);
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
  await page.waitForTimeout(120);
  const afterScroll = await page.evaluate(() => {
    const tip = document.getElementById("s-tip");
    if (!tip.matches(":popover-open")) return null;
    const rect = tip.getBoundingClientRect();
    return { top: rect.top };
  });
  expect(afterScroll, "tooltip must stay open and reposition after scroll").not.toBeNull();
  expect(before.y - afterScroll.top).toBeGreaterThan(100);

  await page.setViewportSize({ width: 900, height: 520 });
  await page.waitForTimeout(120);
  const afterResize = await page.evaluate(() => {
    const tip = document.getElementById("s-tip");
    if (!tip.matches(":popover-open")) return null;
    const rect = tip.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: innerWidth, height: innerHeight };
  });
  expect(afterResize, "tooltip must stay open and fit after resize").not.toBeNull();
  expect(afterResize.left).toBeGreaterThanOrEqual(0);
  expect(afterResize.right).toBeLessThanOrEqual(afterResize.width);
  expect(afterResize.top).toBeGreaterThanOrEqual(0);
  expect(afterResize.bottom).toBeLessThanOrEqual(afterResize.height);
});

test("Esc while the pointer is over the bubble allows the next first re-hover", async ({ page }) => {
  await openCatalog(page);
  await append(page, fixture("rb-trigger", "Bubble dismiss", "top:260px;left:180px;"));
  const trigger = page.locator("#rb-trigger");
  await trigger.hover();
  await expect.poll(() => isOpen(page, "#rb-trigger-tip")).toBe(true);
  const tipBox = await page.locator("#rb-trigger-tip").boundingBox();
  await page.mouse.move(tipBox.x + tipBox.width / 2, tipBox.y + tipBox.height / 2);
  await page.waitForTimeout(80);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#rb-trigger-tip")).toBe(false);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(220);
  await trigger.hover();
  await expect.poll(() => isOpen(page, "#rb-trigger-tip")).toBe(true);
});

test("a shared tooltip resolves to the last trigger that opened it", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:260px;left:140px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="sh-a" class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="sh-tip">A</button>
      <button id="sh-b" class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="sh-tip">B</button>
      <div class="ambar-tooltip" id="sh-tip" role="tooltip" popover="hint">Shared tooltip</div>
    </div>`,
  );
  await page.locator("#sh-a").hover();
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(true);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(false);

  await page.locator("#sh-b").hover();
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(true);
  const tipBox = await page.locator("#sh-tip").boundingBox();
  await page.mouse.move(tipBox.x + tipBox.width / 2, tipBox.y + tipBox.height / 2);
  await page.waitForTimeout(80);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(false);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(220);
  await page.locator("#sh-b").hover();
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(true);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(false);
  await page.locator("#sh-a").hover();
  await expect.poll(() => isOpen(page, "#sh-tip")).toBe(true);
});

test("a focused trigger reopens its tooltip after hovering another trigger", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:200px;left:100px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="fr-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fr-a" class="ambar-button" type="button" data-tooltip aria-describedby="fr-a-tip">A</button>
      <button id="fr-b" class="ambar-button" type="button" data-tooltip aria-describedby="fr-b-tip">B</button>
      <div class="ambar-tooltip" id="fr-a-tip" role="tooltip" popover="hint">A tooltip</div>
      <div class="ambar-tooltip" id="fr-b-tip" role="tooltip" popover="hint">B tooltip</div>
    </div>`,
  );
  await page.locator("#fr-before").focus();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("fr-a");
  await expect.poll(() => isOpen(page, "#fr-a-tip")).toBe(true);

  await page.locator("#fr-b").hover();
  await expect.poll(() => isOpen(page, "#fr-b-tip")).toBe(true);
  expect(await isOpen(page, "#fr-a-tip")).toBe(false);

  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#fr-a-tip")).toBe(true);
  expect(await isOpen(page, "#fr-b-tip")).toBe(false);
});

test("Esc on hovered B does not reopen focused A", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:200px;left:100px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="fe-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fe-a" class="ambar-button" type="button" data-tooltip aria-describedby="fe-a-tip">A</button>
      <button id="fe-b" class="ambar-button" type="button" data-tooltip aria-describedby="fe-b-tip">B</button>
      <div class="ambar-tooltip" id="fe-a-tip" role="tooltip" popover="hint">A tooltip</div>
      <div class="ambar-tooltip" id="fe-b-tip" role="tooltip" popover="hint">B tooltip</div>
    </div>`,
  );
  await page.locator("#fe-before").focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => isOpen(page, "#fe-a-tip")).toBe(true);
  await page.locator("#fe-b").hover();
  await expect.poll(() => isOpen(page, "#fe-b-tip")).toBe(true);

  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#fe-b-tip")).toBe(false);
  await page.waitForTimeout(150);
  expect(await isOpen(page, "#fe-a-tip")).toBe(false);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(120);
  expect(await isOpen(page, "#fe-a-tip")).toBe(false);
  expect(await isOpen(page, "#fe-b-tip")).toBe(false);
});

test("focused A and hovered B sharing one tooltip restore A after B leaves", async ({ page }) => {
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:200px;left:100px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="fs-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fs-a" class="ambar-button" type="button" data-tooltip aria-describedby="fs-tip">A</button>
      <button id="fs-b" class="ambar-button" type="button" data-tooltip aria-describedby="fs-tip">B</button>
      <div class="ambar-tooltip" id="fs-tip" role="tooltip" popover="hint">Shared tooltip</div>
    </div>`,
  );
  await page.locator("#fs-before").focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => isOpen(page, "#fs-tip")).toBe(true);

  await page.locator("#fs-b").hover();
  await expect.poll(() => isOpen(page, "#fs-tip")).toBe(true);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#fs-tip")).toBe(true);
  const placement = await page.locator("#fs-tip").evaluate((tip) => ({ placement: tip.dataset.placement }));
  expect(["top", "bottom"]).toContain(placement.placement);
});

test("removing focused A while B is open does not reopen anything", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openCatalog(page);
  await append(
    page,
    `<div style="position:fixed;top:200px;left:100px;z-index:3;display:flex;gap:8px;align-items:center;">
      <button id="fx-before" class="ambar-button" type="button" data-variant="secondary">Before</button>
      <button id="fx-a" class="ambar-button" type="button" data-tooltip aria-describedby="fx-a-tip">A</button>
      <button id="fx-b" class="ambar-button" type="button" data-tooltip aria-describedby="fx-b-tip">B</button>
      <div class="ambar-tooltip" id="fx-a-tip" role="tooltip" popover="hint">A tooltip</div>
      <div class="ambar-tooltip" id="fx-b-tip" role="tooltip" popover="hint">B tooltip</div>
    </div>`,
  );
  await page.locator("#fx-before").focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => isOpen(page, "#fx-a-tip")).toBe(true);
  await page.locator("#fx-b").hover();
  await expect.poll(() => isOpen(page, "#fx-b-tip")).toBe(true);
  await page.evaluate(() => document.getElementById("fx-a").remove());
  await page.mouse.move(5, 5);
  await page.waitForTimeout(180);
  expect(await isOpen(page, "#fx-a-tip")).toBe(false);
  expect(await isOpen(page, "#fx-b-tip")).toBe(false);
  expect(errors).toEqual([]);
});

test("double registration is idempotent and cleanup restores a clean state", async ({ page }) => {
  await openCatalog(page);
  await append(page, fixture("reg-trigger", "Registration hint", "top:200px;left:140px;"));
  const tooltipModule = moduleUrl("src/tooltip.js");
  const result = await page.evaluate(async (url) => {
    const { registerTooltip } = await import(url);
    const first = registerTooltip();
    const second = registerTooltip();
    return { same: first === second, types: [typeof first, typeof second] };
  }, tooltipModule);
  expect(result).toEqual({ same: true, types: ["function", "function"] });

  await page.evaluate(() => {
    const tip = document.getElementById("reg-trigger-tip");
    window.__shows = 0;
    const original = tip.showPopover.bind(tip);
    tip.showPopover = (...args) => {
      window.__shows += 1;
      return original(...args);
    };
  });
  await page.locator("#reg-trigger").hover();
  await expect.poll(() => isOpen(page, "#reg-trigger-tip")).toBe(true);
  expect(await page.evaluate(() => window.__shows)).toBe(1);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#reg-trigger-tip")).toBe(false);

  await page.evaluate(async (url) => {
    const { registerTooltip } = await import(url);
    const cleanup = registerTooltip();
    cleanup();
    cleanup();
  }, tooltipModule);
  await page.locator("#reg-trigger").hover();
  await page.waitForTimeout(100);
  expect(await isOpen(page, "#reg-trigger-tip")).toBe(false);

  await page.evaluate(async (url) => {
    const { registerTooltip } = await import(url);
    registerTooltip();
  }, tooltipModule);
  await page.mouse.move(5, 5);
  await page.locator("#reg-trigger").hover();
  await expect.poll(() => isOpen(page, "#reg-trigger-tip")).toBe(true);
});

test("importing tooltip.js and dialog.js in Node does nothing and registers safely", () => {
  const tooltipUrl = pathToFileURL(path.join(root, "src/tooltip.js")).href;
  const dialogUrl = pathToFileURL(path.join(root, "src/dialog.js")).href;
  const script = `
    const tooltip = await import(${JSON.stringify(tooltipUrl)});
    const dialog = await import(${JSON.stringify(dialogUrl)});
    const cleanupTooltip = tooltip.registerTooltip();
    const cleanupDialog = dialog.registerDialog();
    console.log(typeof tooltip.registerTooltip, typeof dialog.registerDialog, typeof cleanupTooltip, typeof cleanupDialog);
    cleanupTooltip();
    cleanupDialog();
  `;
  const output = execFileSync(process.execPath, ["--input-type=module", "-e", script], { cwd: root, encoding: "utf8" }).trim();
  expect(output).toBe("function function function function");
});

test("hint-unsupported browsers fall back to popover manual", async ({ page }) => {
  await openCatalog(page);
  // Chromium implements hint; overriding the getter makes detection see manual so the fallback setter is proven.
  await page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "popover");
    Object.defineProperty(HTMLElement.prototype, "popover", {
      configurable: true,
      get() {
        return this.getAttribute("popover") === "hint" ? "manual" : original.get.call(this);
      },
      set(value) {
        this.setAttribute("popover", value);
      },
    });
  });
  await append(page, fixture("hint-trigger", "Manual fallback", "top:200px;left:140px;"));
  await page.locator("#hint-trigger").hover();
  await expect.poll(() => isOpen(page, "#hint-trigger-tip")).toBe(true);
  expect(await page.locator("#hint-trigger-tip").getAttribute("popover")).toBe("manual");
});

test("motion tokens drive the tooltip transition and reduced motion zeroes it", async ({ page }) => {
  await openCatalog(page);
  const normal = await page.locator("#tip-token").evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(normal).toContain("0.16s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.locator("#tip-token").evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(reduced.split(",").every((value) => value.trim() === "0s"), reduced).toBe(true);
});

test("open tooltip text meets 4.5:1 in both themes", async ({ page }) => {
  for (const theme of ["dark", "light"]) {
    await openCatalog(page, theme);
    const trigger = page.locator('[data-tooltip][aria-describedby="tip-token"]');
    await trigger.hover();
    await expect.poll(() => isOpen(page, "#tip-token")).toBe(true);
    const colors = await page.locator("#tip-token").evaluate((element) => {
      const style = getComputedStyle(element);
      return { color: style.color, background: style.backgroundColor };
    });
    expect(contrast(colors.color, colors.background)).toBeGreaterThanOrEqual(4.5);
    await page.mouse.move(5, 5);
    await expect.poll(() => isOpen(page, "#tip-token")).toBe(false);
  }
});
