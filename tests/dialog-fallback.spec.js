import { test, expect } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dialogModule = `${encodeURI(`/@fs/${path.join(root, "src/components/dialog/dialog.js").replace(/\\/g, "/")}`)}?v=${Date.now()}`;

async function openWithoutNativeSupport(page) {
  await page.addInitScript(() => {
    delete HTMLButtonElement.prototype.commandForElement;
    delete HTMLDialogElement.prototype.closedBy;
  });
  await page.goto("/?theme=dark");
  await page.evaluate(() => document.fonts.ready);
  const features = await page.evaluate(() => ({
    command: "commandForElement" in HTMLButtonElement.prototype,
    closedBy: "closedBy" in HTMLDialogElement.prototype,
  }));
  expect(features).toEqual({ command: false, closedBy: false });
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
  return page.locator(selector).evaluate((dialog) => dialog.open);
}

function syntheticBackdrop(page, selector, fromInside = false) {
  return page.evaluate(
    ({ selector, fromInside }) => {
      const dialog = document.querySelector(selector);
      const rect = dialog.getBoundingClientRect();
      const outside = { clientX: 4, clientY: 4, bubbles: true, cancelable: true, pointerId: 1 };
      if (fromInside) {
        const child = dialog.querySelector("button, span") ?? dialog;
        child.dispatchEvent(
          new PointerEvent("pointerdown", {
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2,
            bubbles: true,
            cancelable: true,
            pointerId: 1,
          }),
        );
        dialog.dispatchEvent(new MouseEvent("click", { clientX: 4, clientY: 4, bubbles: true, cancelable: true }));
      } else {
        dialog.dispatchEvent(new PointerEvent("pointerdown", outside));
        dialog.dispatchEvent(new MouseEvent("click", { clientX: 4, clientY: 4, bubbles: true, cancelable: true }));
      }
    },
    { selector, fromInside },
  );
}

function syntheticCancel(page, selector) {
  return page.evaluate((target) => {
    const event = new Event("cancel", { cancelable: true });
    const accepted = document.querySelector(target).dispatchEvent(event);
    return { accepted, defaultPrevented: event.defaultPrevented };
  }, selector);
}

test("fallback commands handle show-modal, close, request-close, preventDefault and disabled triggers", async ({ page }) => {
  await openWithoutNativeSupport(page);
  await append(
    page,
    `<span id="fb-open" role="button" tabindex="0" class="ambar-button" commandfor="fb-dialog" command="show-modal">Open</span>
    <button id="fb-prevent" class="ambar-button" type="button" commandfor="fb-dialog" command="show-modal">Prevented</button>
    <button id="fb-disabled" class="ambar-button" type="button" commandfor="fb-dialog" command="show-modal" disabled>Disabled</button>
    <span id="fb-aria-disabled" role="button" class="ambar-button" commandfor="fb-dialog" command="show-modal" aria-disabled="true">Aria disabled</span>
    <span id="fb-missing" role="button" commandfor="missing-dialog" command="show-modal">Missing target</span>
    <dialog id="fb-dialog" class="ambar-dialog" closedby="any">
      <h2 class="ambar-dialog__title">Fallback dialog</h2>
      <p class="ambar-dialog__body">Commands come from delegated clicks.</p>
      <span id="fb-close" role="button" tabindex="0" class="ambar-button" data-variant="secondary" commandfor="fb-dialog" command="close">Close</span>
      <span id="fb-request" role="button" tabindex="0" class="ambar-button" data-variant="secondary" commandfor="fb-dialog" command="request-close">Request close</span>
      <div class="ambar-dialog__footer">
        <button id="fb-inside-close" class="ambar-button" type="button" commandfor="fb-dialog" command="close">Close</button>
      </div>
    </dialog>`,
  );
  const registered = await page.evaluate(async (url) => {
    const { registerDialog } = await import(url);
    const first = registerDialog();
    const second = registerDialog();
    return first === second && typeof first === "function";
  }, dialogModule);
  expect(registered).toBe(true);

  await page.evaluate(() => {
    window.__prevent = (event) => event.preventDefault();
    document.getElementById("fb-prevent").addEventListener("click", window.__prevent);
  });
  await page.locator("#fb-prevent").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(false);
  await page.evaluate(() => {
    document.getElementById("fb-prevent").removeEventListener("click", window.__prevent);
  });
  await page.locator("#fb-prevent").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(true);
  await page.locator("#fb-inside-close").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(false);

  await page.evaluate(() => {
    document.getElementById("fb-disabled").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  expect(await isOpen(page, "#fb-dialog")).toBe(false);
  await page.evaluate(() => {
    document.getElementById("fb-aria-disabled").dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  expect(await isOpen(page, "#fb-dialog")).toBe(false);
  await page.locator("#fb-missing").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(false);

  await page.locator("#fb-open").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(true);
  await page.locator("#fb-close").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(false);

  await page.locator("#fb-open").click();
  await page.evaluate(() => {
    const dialog = document.getElementById("fb-dialog");
    window.__cancel = 0;
    window.__cancelHandler = (event) => {
      window.__cancel += 1;
      event.preventDefault();
    };
    dialog.addEventListener("cancel", window.__cancelHandler);
  });
  await page.locator("#fb-request").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(true);
  expect(await page.evaluate(() => window.__cancel)).toBe(1);
  await page.evaluate(() => {
    document.getElementById("fb-dialog").removeEventListener("cancel", window.__cancelHandler);
  });
  await page.locator("#fb-request").click();
  expect(await isOpen(page, "#fb-dialog")).toBe(false);
});

// Chromium keeps its native command engine even after prototype deletion, so command fallback proof lives in the span tests above.
test("catalog dialog still works once with fallback features removed before scripts run", async ({ page }) => {
  await openWithoutNativeSupport(page);
  await page.evaluate(() => {
    const dialog = document.getElementById("demo-dialog");
    window.__closes = 0;
    dialog.addEventListener("close", () => {
      window.__closes += 1;
    });
  });
  const opener = page.locator('[commandfor="demo-dialog"][command="show-modal"]');
  await opener.focus();
  await page.keyboard.press("Enter");
  expect(await isOpen(page, "#demo-dialog")).toBe(true);
  await page.keyboard.press("Escape");
  expect(await isOpen(page, "#demo-dialog")).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__closes)).toBe(1);

  await opener.click();
  expect(await isOpen(page, "#demo-dialog")).toBe(true);
  await page.locator('#demo-dialog [command="close"]').first().click();
  expect(await isOpen(page, "#demo-dialog")).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__closes)).toBe(2);
});

// Synthetic events bypass Chromium's native closedby engine, so each assertion below proves the fallback handler.
test("closedby fallback proves backdrop any, press guard and case-insensitive backdrop values", async ({ page }) => {
  await openWithoutNativeSupport(page);
  await append(
    page,
    `<dialog id="cb-any" class="ambar-dialog" closedby="any"><h2 class="ambar-dialog__title">Any</h2><p class="ambar-dialog__body">Backdrop closes.</p><button id="cb-any-inside" class="ambar-button" type="button">Inside</button></dialog>
    <dialog id="cb-any-upper" class="ambar-dialog" closedby="ANY"><h2 class="ambar-dialog__title">Any upper</h2><button type="button">Inside</button></dialog>`,
  );

  await page.evaluate(() => document.getElementById("cb-any").showModal());
  await syntheticBackdrop(page, "#cb-any");
  expect(await isOpen(page, "#cb-any")).toBe(false);

  await page.evaluate(() => document.getElementById("cb-any").showModal());
  await syntheticBackdrop(page, "#cb-any", true);
  expect(await isOpen(page, "#cb-any")).toBe(true);
  await page.evaluate(() => document.getElementById("cb-any").close());

  await page.evaluate(() => document.getElementById("cb-any-upper").showModal());
  await syntheticBackdrop(page, "#cb-any-upper");
  expect(await isOpen(page, "#cb-any-upper")).toBe(false);
});

test("closedby fallback proves cancel guard none, case-insensitive none and request-close bypass", async ({ page }) => {
  await openWithoutNativeSupport(page);
  await append(
    page,
    `<dialog id="cb-any" class="ambar-dialog" closedby="any"><h2 class="ambar-dialog__title">Any</h2></dialog>
    <dialog id="cb-none" class="ambar-dialog" closedby="none"><h2 class="ambar-dialog__title">None</h2><p class="ambar-dialog__body">Request close still closes.</p><span id="cb-request-none" role="button" class="ambar-button" data-variant="secondary" commandfor="cb-none" command="request-close">Request close none</span></dialog>
    <dialog id="cb-none-upper" class="ambar-dialog" closedby="NONE"><h2 class="ambar-dialog__title">None upper</h2></dialog>
    <dialog id="cb-default" class="ambar-dialog"><h2 class="ambar-dialog__title">Default</h2></dialog>`,
  );

  expect(await syntheticCancel(page, "#cb-any")).toEqual({ accepted: true, defaultPrevented: false });
  expect(await syntheticCancel(page, "#cb-none")).toEqual({ accepted: false, defaultPrevented: true });

  await page.evaluate(() => document.getElementById("cb-none").showModal());
  await page.locator("#cb-request-none").click();
  expect(await isOpen(page, "#cb-none")).toBe(false);

  expect(await syntheticCancel(page, "#cb-none-upper")).toEqual({ accepted: false, defaultPrevented: true });
  expect(await syntheticCancel(page, "#cb-default")).toEqual({ accepted: true, defaultPrevented: false });

  await page.evaluate(() => document.getElementById("cb-none").showModal());
  await page.evaluate(() => {
    const dialog = document.getElementById("cb-none");
    window.__noneCancel = 0;
    window.__noneCancelHandler = (event) => {
      window.__noneCancel += 1;
      event.preventDefault();
    };
    dialog.addEventListener("cancel", window.__noneCancelHandler);
  });
  await page.locator("#cb-request-none").click();
  expect(await isOpen(page, "#cb-none")).toBe(true);
  expect(await page.evaluate(() => window.__noneCancel)).toBe(1);
  await page.evaluate(() => {
    const dialog = document.getElementById("cb-none");
    dialog.removeEventListener("cancel", window.__noneCancelHandler);
    dialog.close();
  });
});

test("fallback close and request-close without value keep the previous returnValue", async ({ page }) => {
  await openWithoutNativeSupport(page);
  await append(
    page,
    `<dialog id="rv-dialog" class="ambar-dialog" closedby="any">
      <span id="rv-close" role="button" class="ambar-button" commandfor="rv-dialog" command="close">Close</span>
      <span id="rv-request" role="button" class="ambar-button" commandfor="rv-dialog" command="request-close">Request close</span>
      <span id="rv-close-value" role="button" class="ambar-button" commandfor="rv-dialog" command="close" value="bye">Close with value</span>
    </dialog>`,
  );
  const openWithReturnValue = () =>
    page.evaluate(() => {
      const dialog = document.getElementById("rv-dialog");
      dialog.returnValue = "keep";
      dialog.showModal();
    });
  const readReturnValue = () => page.evaluate(() => document.getElementById("rv-dialog").returnValue);

  await openWithReturnValue();
  await page.locator("#rv-close").click();
  expect(await isOpen(page, "#rv-dialog")).toBe(false);
  expect(await readReturnValue()).toBe("keep");

  await openWithReturnValue();
  await page.locator("#rv-request").click();
  expect(await isOpen(page, "#rv-dialog")).toBe(false);
  expect(await readReturnValue()).toBe("keep");

  await openWithReturnValue();
  await page.locator("#rv-close-value").click();
  expect(await isOpen(page, "#rv-dialog")).toBe(false);
  expect(await readReturnValue()).toBe("bye");
});

test("nested request-close restores the previous guard state", async ({ page }) => {
  await openWithoutNativeSupport(page);
  await append(
    page,
    `<dialog id="nest-a" class="ambar-dialog" closedby="none">
      <h2 class="ambar-dialog__title">Nested A</h2>
      <span id="nest-a-request" role="button" class="ambar-button" data-variant="secondary" commandfor="nest-a" command="request-close">Request A</span>
      <span id="nest-b-request" role="button" class="ambar-button" data-variant="secondary" commandfor="nest-b" command="request-close">Request B</span>
    </dialog>
    <dialog id="nest-b" class="ambar-dialog" closedby="none"><h2 class="ambar-dialog__title">Nested B</h2></dialog>`,
  );
  await page.evaluate(() => {
    const a = document.getElementById("nest-a");
    const b = document.getElementById("nest-b");
    b.show();
    window.__nestedProbe = null;
    window.__nestDepth = 0;
    a.addEventListener("cancel", () => {
      if (window.__nestDepth > 0) return;
      window.__nestDepth = 1;
      document.getElementById("nest-b-request").click();
      const probe = new Event("cancel", { cancelable: true });
      const accepted = a.dispatchEvent(probe);
      window.__nestedProbe = { accepted, defaultPrevented: probe.defaultPrevented };
    });
    a.showModal();
  });
  await page.locator("#nest-a-request").click();
  expect(await page.evaluate(() => window.__nestedProbe)).toEqual({ accepted: true, defaultPrevented: false });
  expect(await isOpen(page, "#nest-a")).toBe(false);
  expect(await isOpen(page, "#nest-b")).toBe(false);
});

test("native support path installs no fallback listeners and does not act twice", async ({ page }) => {
  await page.goto("/?theme=dark");
  await page.evaluate(() => document.fonts.ready);
  const features = await page.evaluate(() => ({
    command: "commandForElement" in HTMLButtonElement.prototype,
    closedBy: "closedBy" in HTMLDialogElement.prototype,
  }));
  expect(features).toEqual({ command: true, closedBy: true });

  const registration = await page.evaluate(async (url) => {
    const { registerDialog } = await import(url);
    const first = registerDialog();
    const second = registerDialog();
    return { same: first === second, type: typeof first };
  }, dialogModule);
  expect(registration).toEqual({ same: true, type: "function" });

  await append(
    page,
    `<span id="native-span" role="button" class="ambar-button" commandfor="native-span-dialog" command="show-modal">Span trigger</span>
    <dialog id="native-span-dialog" class="ambar-dialog" closedby="any"><h2 class="ambar-dialog__title">Native only</h2></dialog>`,
  );
  await page.locator("#native-span").click();
  expect(await isOpen(page, "#native-span-dialog")).toBe(false);

  await page.evaluate(() => {
    const dialog = document.getElementById("demo-dialog");
    window.__nativeCloses = 0;
    dialog.addEventListener("close", () => {
      window.__nativeCloses += 1;
    });
  });
  const opener = page.locator('[commandfor="demo-dialog"][command="show-modal"]');
  await opener.click();
  expect(await isOpen(page, "#demo-dialog")).toBe(true);
  await page.locator('#demo-dialog [command="close"]').first().click();
  expect(await isOpen(page, "#demo-dialog")).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__nativeCloses)).toBe(1);

  await opener.click();
  expect(await isOpen(page, "#demo-dialog")).toBe(true);
  await page.keyboard.press("Escape");
  expect(await isOpen(page, "#demo-dialog")).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__nativeCloses)).toBe(2);
});
