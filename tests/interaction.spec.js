import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const interactive = componentNames.filter((name) =>
  readFileSync(path.join(root, `src/components/${name}/${name}.css`), "utf8").includes(":focus-visible"),
);

test("interactive component roots suppress the tap highlight in a touch context", async ({ browser }) => {
  expect(interactive).toEqual(["button", "card", "checkbox", "input", "radio", "select", "switch", "textarea"]);
  expect(interactive.some((name) => name === "dialog" || name === "tooltip")).toBe(false);
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  try {
    for (const name of interactive) {
      await page.goto(`/?theme=dark#/components/${name}`);
      const value = await page
        .locator(`.ambar-${name}`)
        .first()
        .evaluate((element) => getComputedStyle(element).webkitTapHighlightColor);
      expect(value, name).toBe("rgba(0, 0, 0, 0)");
    }
    await page.goto("/?theme=dark#/components/field");
    const labelValue = await page
      .locator(".ambar-field__label")
      .first()
      .evaluate((element) => getComputedStyle(element).webkitTapHighlightColor);
    expect(labelValue, "field label").toBe("rgba(0, 0, 0, 0)");
  } finally {
    await context.close();
  }
});

test("ghost button is transparent at rest and stays filled when disabled", async ({ page }) => {
  await page.goto("/?theme=dark#/components/button");
  const rest = page.locator(".preview-stage .ambar-button[data-variant='ghost']");
  expect(await rest.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  expect(await rest.evaluate((element) => getComputedStyle(element).borderTopColor)).toBe("rgba(0, 0, 0, 0)");
  const disabled = page.locator(".states-grid .ambar-button[data-variant='ghost'][disabled]");
  await expect(disabled).toHaveCount(1);
  expect(await disabled.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  expect(await disabled.evaluate((element) => getComputedStyle(element).borderTopColor)).toBe("rgba(0, 0, 0, 0)");
});
