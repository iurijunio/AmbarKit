import { test, expect } from "@playwright/test";
import { ALL_ROUTES } from "./catalog-helpers.js";

test("catalog ids are unique and commandfor/for references resolve on every route", async ({ page }) => {
  const checked = { for: 0, commandfor: 0 };
  for (const route of ALL_ROUTES) {
    await page.goto(`/?theme=dark${route}`);
    await page.locator("h1").waitFor();
    const problems = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
      const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
      const missing = [];
      const blank = [];
      const references = { for: 0, commandfor: 0 };
      for (const attr of ["commandfor", "for"]) {
        for (const element of document.querySelectorAll(`[${attr}]`)) {
          const id = element.getAttribute(attr)?.trim();
          if (!id) {
            blank.push(`${attr} is blank on <${element.tagName.toLowerCase()}>`);
            continue;
          }
          references[attr] += 1;
          if (!document.getElementById(id)) missing.push(`${attr}="${id}" on <${element.tagName.toLowerCase()}>`);
        }
      }
      return { ids: ids.length, duplicates, missing, blank, references };
    });
    expect(problems.ids, `${route} has ids`).toBeGreaterThan(0);
    expect(problems.duplicates, `${route} duplicate ids`).toEqual([]);
    expect(problems.blank, `${route} blank commandfor/for`).toEqual([]);
    expect(problems.missing, `${route} unresolved commandfor/for`).toEqual([]);
    for (const attr of ["for", "commandfor"]) checked[attr] += problems.references[attr];
  }
  expect(checked.for, "checked for references").toBeGreaterThan(0);
  expect(checked.commandfor, "checked commandfor references").toBeGreaterThan(0);
});

test("200% text size keeps every catalog route within the viewport in both themes", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const theme of ["dark", "light"]) {
    for (const route of ALL_ROUTES) {
      await page.goto(`/?theme=${theme}${route}`);
      await page.locator("h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      const metrics = await page.evaluate(() => {
        const root = document.documentElement;
        const hidden = [...document.querySelectorAll(".topbar a, .topbar button")]
          .filter((element) => element.getClientRects().length > 0)
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.left < 0 || rect.right > root.clientWidth + 1;
          })
          .map((element) => element.textContent?.trim());
        return { overflow: root.scrollWidth - root.clientWidth, hidden };
      });
      expect(metrics.hidden, `${theme} ${route} controls outside viewport`).toEqual([]);
      expect(metrics.overflow, `${theme} ${route} overflow at 200% text`).toBeLessThanOrEqual(0);
    }
  }
});
