import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const openToastPage = (page) => page.goto("/?theme=dark#/components/toast");
const moduleUrl = () => `${encodeURI(`/@fs/${path.join(root, "src/components/toast/toast.js").replace(/\\/g, "/")}`)}?v=${Date.now()}`;
const liveToast = (page) => page.locator(".ambar-toast-region .ambar-toast");

async function showToast(page, body) {
  const url = moduleUrl();
  await page.evaluate(
    async ({ url, body }) => {
      const { toast } = await import(url);
      new Function("toast", body)(toast);
    },
    { url, body },
  );
}

test("toast inserts strings as text and exposes a translatable close label", async ({ page }) => {
  await openToastPage(page);
  await showToast(
    page,
    `toast('<img src=x onerror="window.__toastXss=1">', { title: "<b>Title</b>", variant: "danger", closeLabel: "Dismiss", action: { label: "<i>Undo</i>", onClick: () => {} } });`,
  );
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  const result = await page.evaluate(() => {
    const el = document.querySelector(".ambar-toast-region .ambar-toast");
    return {
      message: el.querySelector(".ambar-toast__message")?.textContent,
      title: el.querySelector(".ambar-toast__title")?.textContent,
      action: el.querySelector(".ambar-toast__action")?.textContent,
      closeLabel: el.querySelector(".ambar-toast__close")?.getAttribute("aria-label"),
      injected: el.querySelectorAll("img, b, i").length,
      xss: window.__toastXss ?? null,
      role: el.getAttribute("role"),
      live: el.getAttribute("aria-live"),
      regionRole: document.querySelector(".ambar-toast-region")?.getAttribute("role"),
    };
  });
  expect(result).toEqual({
    message: '<img src=x onerror="window.__toastXss=1">',
    title: "<b>Title</b>",
    action: "<i>Undo</i>",
    closeLabel: "Dismiss",
    injected: 0,
    xss: null,
    role: null,
    live: null,
    regionRole: "region",
  });
  await expect
    .poll(() => page.locator('.ambar-toast-region [aria-live="assertive"]').textContent())
    .toContain("<b>Title</b> <img src=x");
  await page.locator(".ambar-toast-region .ambar-toast__close").click();
  await expect(toast).toHaveCount(0);
});

test("neutral toast timer pauses on hover and focus, then closes", async ({ page }) => {
  await openToastPage(page);
  await showToast(page, `toast("Autosave", { duration: 800 });`);
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  await toast.hover();
  await page.waitForTimeout(500);
  await expect(toast).toHaveCount(1);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(150);
  await expect(toast).toHaveCount(1);
  await expect(toast).toHaveCount(0, { timeout: 1500 });

  await showToast(page, `toast("Focused", { duration: 800 });`);
  await expect(toast).toHaveCount(1);
  await page.locator(".ambar-toast-region .ambar-toast__close").focus();
  await page.waitForTimeout(500);
  await expect(toast).toHaveCount(1);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(150);
  await expect(toast).toHaveCount(1);
  await expect(toast).toHaveCount(0, { timeout: 1500 });
});

test("neutral toast timer pauses while the page is hidden", async ({ page }) => {
  await openToastPage(page);
  await showToast(page, `toast("Hidden", { duration: 800 });`);
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  await expect(toast).toHaveCount(1);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(150);
  await expect(toast).toHaveCount(1);
  await expect(toast).toHaveCount(0, { timeout: 1500 });
});

test("danger and action toasts stay until closed, and the stack caps at three", async ({ page }) => {
  await openToastPage(page);
  await showToast(
    page,
    `window.__toastAction = 0;
     toast("Danger", { variant: "danger", duration: 100 });
     toast("Action", { action: { label: "Run", onClick: () => { window.__toastAction += 1; } }, duration: 100 });`,
  );
  await page.waitForTimeout(450);
  const toast = liveToast(page);
  await expect(toast).toHaveCount(2);
  await page.locator(".ambar-toast-region .ambar-toast__action").click();
  await expect(toast).toHaveCount(1, { timeout: 1000 });
  expect(await page.evaluate(() => window.__toastAction)).toBe(1);
  await expect(page.locator(".ambar-toast-region .ambar-toast[data-variant='danger']")).toHaveCount(1);
  await page.locator(".ambar-toast-region .ambar-toast__close").click();
  await expect(toast).toHaveCount(0, { timeout: 1000 });

  await showToast(page, `for (let index = 1; index <= 4; index += 1) toast("Toast " + index, { duration: 0 });`);
  await expect(toast).toHaveCount(3);
  await page.evaluate(() => document.querySelectorAll(".ambar-toast-region .ambar-toast__close").forEach((button) => button.click()));
  await expect(toast).toHaveCount(0, { timeout: 1000 });
});

test("closing a toast with focus inside returns focus instead of dropping it on body", async ({ page }) => {
  await openToastPage(page);
  const trigger = page.locator('[data-demo-toast="neutral"]').first();
  await trigger.focus();
  await page.keyboard.press("Enter");
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  await page.locator(".ambar-toast-region .ambar-toast__close").focus();
  expect(await page.evaluate(() => document.activeElement?.classList.contains("ambar-toast__close"))).toBe(true);
  await page.locator(".ambar-toast-region .ambar-toast__close").click();
  await expect(toast).toHaveCount(0, { timeout: 1000 });
  const active = await page.evaluate(() => ({
    tag: document.activeElement?.tagName,
    demo: document.activeElement?.getAttribute("data-demo-toast"),
  }));
  expect(active.tag).not.toBe("BODY");
  expect(active.demo).toBe("neutral");
});

test("toasts stay clickable over a modal dialog and survive closing it", async ({ page }) => {
  await openToastPage(page);
  const dialog = page.locator("#toast-dialog");
  await page.locator("#toast-dialog-open").click();
  await expect(dialog).toHaveJSProperty("open", true);
  await dialog.locator('[data-demo-toast="success"]').click();
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  expect(await page.evaluate(() => Boolean(document.querySelector(".ambar-toast-region")?.closest("dialog#toast-dialog")))).toBe(true);
  await page.locator(".ambar-toast-region .ambar-toast__close").click();
  await expect(toast).toHaveCount(0, { timeout: 1000 });
  await expect(dialog).toHaveJSProperty("open", true);

  await dialog.locator('[data-demo-toast="success"]').click();
  await expect(toast).toHaveCount(1);
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await expect(dialog).toHaveJSProperty("open", false);
  await expect(toast).toHaveCount(1);
  await expect
    .poll(() => page.evaluate(() => document.querySelector(".ambar-toast-region")?.parentElement?.tagName))
    .toBe("BODY");
  await page.locator(".ambar-toast-region .ambar-toast__close").click();
  await expect(toast).toHaveCount(0, { timeout: 1000 });
});

test("a toast created before the dialog opens moves into it and stays after close", async ({ page }) => {
  await openToastPage(page);
  await showToast(page, `toast("Before dialog", { action: { label: "Run", onClick: () => { window.__beforeDialogAction = true; } } });`);
  const toast = liveToast(page);
  const dialog = page.locator("#toast-dialog");
  await expect(toast).toHaveCount(1);
  await page.locator("#toast-dialog-open").click();
  await expect(dialog).toHaveJSProperty("open", true);
  await expect
    .poll(() => page.evaluate(() => Boolean(document.querySelector(".ambar-toast-region")?.closest("dialog#toast-dialog"))))
    .toBe(true);
  await page.locator(".ambar-toast-region .ambar-toast__action").click();
  await expect(toast).toHaveCount(0, { timeout: 1000 });
  await expect(dialog).toHaveJSProperty("open", true);
  await showToast(page, `toast("Survivor", { duration: 0 });`);
  await expect(toast).toHaveCount(1);
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await expect(dialog).toHaveJSProperty("open", false);
  await expect(toast).toHaveCount(1);
  await expect
    .poll(() => page.evaluate(() => document.querySelector(".ambar-toast-region")?.parentElement?.tagName))
    .toBe("BODY");
});

test("module loads twice with one region and imports safely in Node", async ({ page }) => {
  const nodeUrl = pathToFileURL(path.join(root, "src/components/toast/toast.js")).href;
  const script = `import { toast } from ${JSON.stringify(nodeUrl)};
const close = toast("Server");
if (typeof close !== "function") throw new Error("missing close");
if (globalThis[Symbol.for("@gemakit/ambar.toast")]) throw new Error("touched state");
close();`;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: root, encoding: "utf8" });
  expect(result.status, result.stderr).toBe(0);

  await openToastPage(page);
  const firstUrl = moduleUrl();
  const secondUrl = `${moduleUrl()}&second=1`;
  const loaded = await page.evaluate(
    async ({ firstUrl, secondUrl }) => {
      const first = await import(firstUrl);
      const second = await import(secondUrl);
      first.toast("One", { duration: 0 });
      second.toast("Two", { duration: 0 });
      return {
        regions: document.querySelectorAll(".ambar-toast-region").length,
        messages: [...document.querySelectorAll(".ambar-toast-region .ambar-toast__message")].map((node) => node.textContent),
      };
    },
    { firstUrl, secondUrl },
  );
  expect(loaded).toEqual({ regions: 1, messages: ["One", "Two"] });
  await page.evaluate(() => document.querySelectorAll(".ambar-toast-region .ambar-toast__close").forEach((button) => button.click()));
  await expect(liveToast(page)).toHaveCount(0, { timeout: 1000 });
});

test("over the limit evicts the oldest self-closing toast and keeps persistent ones", async ({ page }) => {
  await openToastPage(page);
  await showToast(
    page,
    `for (let index = 1; index <= 3; index += 1) {
       toast("Action " + index, { title: "Action " + index, action: { label: "Run", onClick: () => {} }, duration: 60000 });
     }
     toast("Auto 1", { title: "Auto 1", duration: 60000 });`,
  );
  const toast = liveToast(page);
  await expect(toast).toHaveCount(4);
  await showToast(page, `toast("Auto 2", { title: "Auto 2", duration: 60000 });`);
  await expect(toast).toHaveCount(4);
  const titles = await page.evaluate(() =>
    [...document.querySelectorAll(".ambar-toast-region .ambar-toast__title")].map((node) => node.textContent),
  );
  expect(titles).toEqual(["Action 1", "Action 2", "Action 3", "Auto 2"]);
});

test("a tall stack scrolls inside the region on a short screen without blocking around toasts", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 320 });
  await openToastPage(page);
  await showToast(
    page,
    `for (let index = 1; index <= 5; index += 1) {
       toast("Stack " + index, { title: "Stack " + index, action: { label: "Run", onClick: () => {} } });
     }`,
  );
  const toast = liveToast(page);
  await expect(toast).toHaveCount(5);
  const geometry = await page.evaluate(() => {
    const region = document.querySelector(".ambar-toast-region");
    const style = getComputedStyle(region);
    return {
      overflowY: style.overflowY,
      maxHeight: style.maxHeight,
      pointerEvents: style.pointerEvents,
      scrollHeight: region.scrollHeight,
      clientHeight: region.clientHeight,
    };
  });
  expect(geometry.overflowY).toBe("auto");
  expect(geometry.maxHeight).not.toBe("none");
  expect(geometry.scrollHeight).toBeGreaterThan(geometry.clientHeight);
  expect(geometry.pointerEvents).toBe("none");
  const box = await toast.first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.locator(".ambar-toast-region").evaluate((region) => region.scrollTop)).toBeGreaterThan(0);
});

test("invalid duration values fall back to the 5000 ms default", async ({ page }) => {
  await openToastPage(page);
  await page.clock.install();
  for (const [index, value] of ["0", "-1", "Infinity", "NaN"].entries()) {
    await showToast(page, `toast("Invalid ${index}", { duration: ${value} });`);
    const toast = liveToast(page);
    await expect(toast).toHaveCount(1);
    await page.clock.runFor(4800);
    await expect(toast).toHaveCount(1);
    await page.clock.runFor(600);
    await expect(toast).toHaveCount(0);
  }
});

test("a touch tap does not stick the hover pause", async ({ page }) => {
  await openToastPage(page);
  await showToast(page, `toast("Tap", { duration: 300 });`);
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  await page.evaluate(() => {
    const el = document.querySelector(".ambar-toast-region .ambar-toast");
    el.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
    el.dispatchEvent(new MouseEvent("mouseenter"));
  });
  await expect(toast).toHaveCount(0, { timeout: 1200 });
});

test("toasts survive removal of the dialog that hosts the region", async ({ page }) => {
  await openToastPage(page);
  const dialog = page.locator("#toast-dialog");
  await page.locator("#toast-dialog-open").click();
  await expect(dialog).toHaveJSProperty("open", true);
  await dialog.locator('[data-demo-toast="success"]').click();
  const toast = liveToast(page);
  await expect(toast).toHaveCount(1);
  expect(await page.evaluate(() => Boolean(document.querySelector(".ambar-toast-region")?.closest("dialog#toast-dialog")))).toBe(true);
  expect(await page.evaluate(() => Boolean(globalThis[Symbol.for("@gemakit/ambar.toast")]?.observer))).toBe(true);
  await page.evaluate(() => document.querySelector("#toast-dialog")?.remove());
  await expect(toast).toHaveCount(1, { timeout: 1000 });
  await expect.poll(() => page.evaluate(() => document.querySelector(".ambar-toast-region")?.parentElement === document.body)).toBe(true);
  await page.locator(".ambar-toast-region .ambar-toast__close").click();
  await expect(toast).toHaveCount(0, { timeout: 1000 });
  expect(await page.evaluate(() => globalThis[Symbol.for("@gemakit/ambar.toast")]?.observer ?? null)).toBe(null);
});

test("persistent live containers announce polite and assertive text later, then clear", async ({ page }) => {
  const url = moduleUrl();
  await openToastPage(page);
  const result = await page.evaluate(async (url) => {
    const { toast } = await import(url);
    toast("Polite message", { title: "Polite title" });
    const region = document.querySelector(".ambar-toast-region");
    const polite = region.querySelector('[aria-live="polite"]');
    const assertive = region.querySelector('[aria-live="assertive"]');
    const visible = region.querySelector(".ambar-toast");
    const immediate = {
      polite: polite?.textContent ?? null,
      assertive: assertive?.textContent ?? null,
      role: visible?.getAttribute("role"),
      live: visible?.getAttribute("aria-live"),
      text: visible?.textContent ?? "",
    };
    await new Promise((resolve) => setTimeout(resolve, 30));
    const later = { polite: polite?.textContent ?? null, assertive: assertive?.textContent ?? null };
    await new Promise((resolve) => setTimeout(resolve, 1100));
    const cleared = { polite: polite?.textContent ?? null };
    toast("Danger message", { variant: "danger", title: "Danger title" });
    await new Promise((resolve) => setTimeout(resolve, 30));
    const dangerVisible = region.querySelector('.ambar-toast[data-variant="danger"]');
    const danger = {
      assertive: assertive?.textContent ?? null,
      polite: polite?.textContent ?? null,
      role: dangerVisible?.getAttribute("role"),
      live: dangerVisible?.getAttribute("aria-live"),
    };
    return { immediate, later, cleared, danger };
  }, url);
  expect(result.immediate).toEqual({ polite: "", assertive: "", role: null, live: null, text: expect.stringContaining("Polite title") });
  expect(result.immediate.text).toContain("Polite message");
  expect(result.later).toEqual({ polite: "Polite title Polite message", assertive: "" });
  expect(result.cleared).toEqual({ polite: "" });
  expect(result.danger.assertive).toContain("Danger title");
  expect(result.danger.assertive).toContain("Danger message");
  expect(result.danger.polite).toBe("");
  expect(result.danger.role).toBeNull();
  expect(result.danger.live).toBeNull();
});
