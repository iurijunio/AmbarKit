import { test, expect } from "@playwright/test";
import { COMPONENT_ROUTES, componentNames, read } from "./catalog-helpers.js";
import { contrast } from "./tooltip-helpers.js";

const pkg = JSON.parse(read("package.json"));

test("side menu headings are muted and items use main text colour in both themes and at 320px", async ({ page }) => {
  for (const theme of ["dark", "light"]) {
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/?theme=${theme}#/`);
      if (width === 320) {
        await page.locator("#menu-toggle").click();
        await expect(page.locator(".nav-heading").first()).toBeVisible();
      }
      const style = await page.evaluate(() => {
        const heading = document.querySelector(".nav-heading");
        const item = document.querySelector('#catalog-nav a[href="#/components/button"]');
        const current = document.querySelector('#catalog-nav [aria-current="page"]');
        const headingStyle = getComputedStyle(heading);
        const itemStyle = getComputedStyle(item);
        const currentStyle = getComputedStyle(current);
        return {
          background: getComputedStyle(document.body).backgroundColor,
          headingColor: headingStyle.color,
          headingSize: headingStyle.fontSize,
          itemColor: itemStyle.color,
          itemSize: itemStyle.fontSize,
          itemWeight: itemStyle.fontWeight,
          currentColor: currentStyle.color,
          currentWeight: currentStyle.fontWeight,
          currentBackground: currentStyle.backgroundColor,
          currentGroupSpacing: getComputedStyle(document.querySelector(".nav-group")).marginTop,
        };
      });
      expect(style.headingColor, `${theme} ${width} heading != item`).not.toBe(style.itemColor);
      expect(parseFloat(style.headingSize), `${theme} ${width} heading smaller`).toBeLessThan(parseFloat(style.itemSize));
      expect(Number(style.currentWeight), `${theme} ${width} current stronger`).toBeGreaterThan(Number(style.itemWeight));
      expect(style.currentBackground, `${theme} ${width} current background`).not.toBe("rgba(0, 0, 0, 0)");
      expect(parseFloat(style.currentGroupSpacing), `${theme} ${width} group spacing`).toBeGreaterThan(0);
      expect(contrast(style.headingColor, style.background), `${theme} ${width} heading contrast`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(style.itemColor, style.background), `${theme} ${width} item contrast`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(style.currentColor, style.currentBackground), `${theme} ${width} current contrast`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("forced colors keeps the pressed theme button and current nav item visibly distinct", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.goto("/?theme=dark#/");
  await expect(page.locator("h1")).toHaveText("Overview");
  await expect(page.locator('#catalog-nav [aria-current="page"]')).toHaveAttribute("href", "#/");
  expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
  const result = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const readColor = (value) => {
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const readBackground = (value) => {
      probe.style.backgroundColor = value;
      return getComputedStyle(probe).backgroundColor;
    };
    const activeTheme = getComputedStyle(document.querySelector('[data-theme-option="dark"]'));
    const inactiveTheme = getComputedStyle(document.querySelector('[data-theme-option="light"]'));
    const current = getComputedStyle(document.querySelector('#catalog-nav [aria-current="page"]'));
    const other = getComputedStyle(document.querySelector('#catalog-nav a[href="#/components/button"]'));
    const out = {
      activeThemeBg: activeTheme.backgroundColor,
      activeThemeColor: activeTheme.color,
      inactiveThemeBg: inactiveTheme.backgroundColor,
      currentOutlineStyle: current.outlineStyle,
      currentOutlineColor: current.outlineColor,
      otherOutlineStyle: other.outlineStyle,
      highlight: readBackground("Highlight"),
      highlightText: readColor("HighlightText"),
      highlightOutline: readColor("Highlight"),
    };
    probe.remove();
    return out;
  });
  expect(result.activeThemeBg).toBe(result.highlight);
  expect(result.activeThemeColor).toBe(result.highlightText);
  expect(result.activeThemeBg).not.toBe(result.inactiveThemeBg);
  expect(result.currentOutlineStyle).toBe("solid");
  expect(result.currentOutlineColor).toBe(result.highlightOutline);
  expect(result.otherOutlineStyle).not.toBe("solid");
});

for (const hash of COMPONENT_ROUTES) {
  test(`import snippet covers every kit component used by ${hash} snippet and preview`, async ({ page }) => {
    await page.goto(`/?theme=dark${hash}`);
    const info = await page.evaluate(() => {
      const importText = document.querySelector('.snippet[aria-label$="import example"] code').textContent;
      const htmlText = document.querySelector('.snippet[aria-label$="HTML example"] code').textContent;
      const preview = document.querySelector(".preview-stage").closest(".page-section");
      const markup = `${htmlText} ${preview ? preview.innerHTML : ""}`;
      const used = [...new Set([...markup.matchAll(/\bambar-(button|input|field|select|checkbox|card|dialog|tooltip)\b/g)].map((match) => match[1]))].sort();
      return { importText, used };
    });
    const specifiers = [...info.importText.matchAll(/@gemakit\/ambar\/([a-z0-9-]+\.(?:css|js))/g)].map((match) => `./${match[1]}`);
    expect(specifiers.length).toBeGreaterThan(1);
    for (const specifier of specifiers) expect(pkg.exports[specifier], specifier).toBeDefined();
    for (const component of info.used) expect(info.importText, `${hash} imports ${component}`).toContain(`@gemakit/ambar/${component}.css`);
  });
}

test("card HTML snippet includes the selected badge check SVG", async ({ page }) => {
  await page.goto("/?theme=dark#/components/card");
  const snippet = await page.locator('.snippet[aria-label="Card HTML example"] code').textContent();
  expect(snippet).toContain('viewBox="0 0 12 12"');
  expect(snippet).toContain('aria-hidden="true"');
  expect(snippet).toContain('M2.5 6.5l2.5 2.5 4.5-5');
});

test("copy buttons have distinct accessible names containing Copy on every component page", async ({ page }) => {
  for (const hash of COMPONENT_ROUTES) {
    await page.goto(`/?theme=dark${hash}`);
    const buttons = await page.locator("[data-copy-snippet]").evaluateAll((nodes) =>
      nodes.map((node) => ({ text: node.textContent.trim(), name: node.getAttribute("aria-label") })),
    );
    expect(buttons.map((button) => button.name), hash).toEqual(["Copy import example", "Copy HTML example"]);
    expect(new Set(buttons.map((button) => button.name)).size).toBe(2);
    for (const button of buttons) {
      expect(button.text).toBe("Copy");
      expect(button.name).toContain(button.text);
    }
    await expect(page.getByRole("button", { name: "Copy import example", exact: true })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Copy HTML example", exact: true })).toHaveCount(1);
  }
  await page.goto("/?theme=dark#/");
  const overviewNames = await page.locator("[data-copy-snippet]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label")));
  expect(overviewNames.length).toBe(2);
  expect(new Set(overviewNames).size).toBe(2);
  for (const name of overviewNames) expect(name).toContain("Copy");
});

test("320px token table keeps token names whole in a labelled keyboard scroll region", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/?theme=dark#/components/button");
  const wrap = page.locator(".table-wrap");
  await expect(wrap).toHaveAttribute("tabindex", "0");
  await expect(wrap).toHaveAttribute("role", "region");
  await expect(wrap).toHaveAttribute("aria-label", /token values/);
  expect(await wrap.locator("th code").first().evaluate((element) => getComputedStyle(element).whiteSpace)).toBe("nowrap");
  await wrap.focus();
  expect(await page.evaluate(() => document.activeElement?.classList.contains("table-wrap"))).toBe(true);
  const metrics = await wrap.evaluate((element) => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
  expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(componentNames.length).toBeGreaterThan(0);
});
