import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { append, contrast, fixture, isOpen, moduleUrl, openCatalog, root } from "./tooltip-helpers.js";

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
  const tooltipModule = moduleUrl("src/components/tooltip/tooltip.js");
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
  const tooltipUrl = pathToFileURL(path.join(root, "src/components/tooltip/tooltip.js")).href;
  const dialogUrl = pathToFileURL(path.join(root, "src/components/dialog/dialog.js")).href;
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
