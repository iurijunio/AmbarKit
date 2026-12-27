import { test, expect } from "@playwright/test";
import { createRequire } from "node:module";
import { ALL_ROUTES } from "./catalog-helpers.js";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa", "best-practice"];

async function settleAnimations(page) {
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished),
    ),
  );
}

async function runAxe(page) {
  return page.evaluate(
    async (tags) => {
      const result = await window.axe.run(document, {
        runOnly: { type: "tag", values: tags },
        resultTypes: ["violations", "incomplete"],
      });
      const pack = (items) =>
        items.map((item) => ({
          id: item.id,
          impact: item.impact,
          help: item.help,
          nodes: item.nodes.map((node) => node.target.join(" ")),
        }));
      return { violations: pack(result.violations), incomplete: pack(result.incomplete) };
    },
    TAGS,
  );
}

test("axe passes on every catalog route in both themes, including open Dialog and Tooltip", async ({ page }) => {
  // Tall enough for the full navigation so axe does not treat a clipped sidebar link as obscured.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript({ path: axePath });
  const violations = [];
  const incomplete = [];
  const check = async (theme, route, state) => {
    await settleAnimations(page);
    const found = await runAxe(page);
    if (found.violations.length > 0) violations.push({ theme, route, state, violations: found.violations });
    if (found.incomplete.length > 0) incomplete.push({ theme, route, state, incomplete: found.incomplete });
  };

  for (const theme of ["dark", "light"]) {
    for (const route of ALL_ROUTES) {
      await page.goto(`/?theme=${theme}${route}`);
      await expect(page.locator("h1")).toBeVisible();
      await check(theme, route, "page");

      if (route === "#/components/dialog") {
        await page.locator("#demo-dialog-open").click();
        await expect(page.locator("#demo-dialog")).toHaveJSProperty("open", true);
        await check(theme, route, "dialog open");
        await page.keyboard.press("Escape");
      }

      if (route === "#/components/input") {
        await page.locator("[data-demo-password]").click();
        await expect(page.locator("[data-demo-password]")).toHaveAttribute("aria-label", "Hide password");
        await expect(page.locator("#live-password")).toHaveAttribute("type", "text");
        expect(await page.locator("[data-demo-password]").evaluate((node) => node.hasAttribute("aria-pressed"))).toBe(false);
        await check(theme, route, "password visible");
        await page.locator("[data-demo-password]").click();
      }

      if (route === "#/components/tooltip") {
        await page.locator('[data-tooltip][aria-describedby="tip-token"]').hover();
        await expect.poll(() => page.locator("#tip-token").evaluate((node) => node.matches(":popover-open"))).toBe(true);
        await check(theme, route, "tooltip open");
        await page.mouse.move(0, 0);
      }
    }
  }
  expect(violations).toEqual([]);
  expect(incomplete).toEqual([]);
});
