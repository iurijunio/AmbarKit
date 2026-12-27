import { test, expect } from "@playwright/test";

test("catalog loads without console errors", async ({ page }) => {
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/?theme=dark");
  expect(response?.ok()).toBe(true);
  await expect(page.locator("h1")).toHaveText("Ambar");
  await expect(page.locator(".variant-bar strong")).toHaveText("Hairline");

  const panelTitles = await page.locator(".panel-title").allTextContents();
  expect(panelTitles).toEqual(["Button", "Input", "Field", "Select", "Checkbox", "Card", "Dialog", "Tooltip"]);
  await expect(page.locator(".snippet")).toHaveCount(8);
  await expect(page.locator(".type-row")).toHaveCount(6);
  await expect(page.locator(".swatch")).toHaveCount(16);
  await expect(page.locator(".ambar-checkbox__input")).toHaveCount(8);
  await expect(page.locator("#cb-indeterminate")).toHaveJSProperty("indeterminate", true);
  await expect(page.locator('[commandfor="demo-dialog"][command="show-modal"]')).toHaveCount(1);
  await expect(page.locator("dialog.ambar-dialog")).toHaveAttribute("closedby", "any");
  await expect(page.locator(".ambar-tooltip[popover='hint'][role='tooltip']")).toHaveCount(2);
  await expect(page.locator("[data-tooltip][aria-describedby]")).toHaveCount(2);
  await expect(page.locator('[data-tooltip][aria-label="About tokens"]')).toHaveCount(1);

  const loadedWeights = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((face) => face.family.replace(/["']/g, "") === "Poppins" && face.status === "loaded")
      .map((face) => face.weight);
  });
  expect(loadedWeights).toEqual(expect.arrayContaining(["400", "500"]));
  expect(errors).toEqual([]);
});

test("theme switcher lives in the URL and drops the old variant parameter", async ({ page }) => {
  await page.goto("/?variant=block&theme=light");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "light");
  await expect(html).not.toHaveAttribute("data-variant", /.*/);
  await expect(page.locator('[data-theme-option="light"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-theme-option="dark"]')).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#nested-note")).toHaveText("Dark scope inside a light page.");
  await expect(page.locator('[data-color-token="--ambar-color-bg"]')).toHaveText("#ffffff");
  expect(new URL(page.url()).searchParams.has("variant")).toBe(false);

  await page.locator('[data-theme-option="dark"]').click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.locator('[data-theme-option="dark"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('[data-color-token="--ambar-color-bg"]')).toHaveText("#000000");
  expect(new URL(page.url()).search).toBe("?theme=dark");

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "light");
});
