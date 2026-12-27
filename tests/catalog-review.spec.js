import { test, expect } from "@playwright/test";
import { COMPONENT_ROUTES, componentNames, read } from "./catalog-helpers.js";
import { contrast } from "./tooltip-helpers.js";
import { icon } from "../catalog/icon.js";
import { highlight } from "../catalog/highlight.js";

const pkg = JSON.parse(read("package.json"));

test("side menu category rows are muted and items use main text colour in both themes and at 320px", async ({ page }) => {
  for (const theme of ["dark", "light"]) {
    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/?theme=${theme}#/`);
      if (width === 320) {
        await page.locator("#menu-toggle").click();
        await expect(page.locator(".nav-summary").first()).toBeVisible();
      }
      const actions = page.locator('#catalog-nav details[data-category="Actions"]');
      if (!(await actions.evaluate((node) => node.open))) await actions.locator(":scope > summary").click();
      const style = await page.evaluate(() => {
        const heading = document.querySelector(".nav-summary");
        const item = document.querySelector('#catalog-nav a[href="#/components/button"]');
        const current = document.querySelector('#catalog-nav [aria-current="page"]');
        const headingStyle = getComputedStyle(heading);
        const itemStyle = getComputedStyle(item);
        const currentStyle = getComputedStyle(current);
        return {
          background: getComputedStyle(document.body).backgroundColor,
          headingColor: headingStyle.color,
          headingSize: headingStyle.fontSize,
          headingTransform: getComputedStyle(document.querySelector(".nav-summary__label")).textTransform,
          itemColor: itemStyle.color,
          itemSize: itemStyle.fontSize,
          itemWeight: itemStyle.fontWeight,
          currentColor: currentStyle.color,
          currentWeight: currentStyle.fontWeight,
          currentBackground: currentStyle.backgroundColor,
          currentGroupSpacing: getComputedStyle(document.querySelector(".nav-group[open]")).marginBottom,
        };
      });
      if (width === 320) {
        expect(style.headingColor, `${theme} ${width} phone heading uses main text`).toBe(style.itemColor);
        expect(style.headingTransform, `${theme} ${width} phone heading not caps`).toBe("none");
        expect(parseFloat(style.headingSize), `${theme} ${width} phone heading larger`).toBeGreaterThan(
          parseFloat(style.itemSize),
        );
      } else {
        expect(style.headingColor, `${theme} ${width} heading != item`).not.toBe(style.itemColor);
        expect(parseFloat(style.headingSize), `${theme} ${width} heading smaller`).toBeLessThan(parseFloat(style.itemSize));
      }
      expect(Number(style.currentWeight), `${theme} ${width} current stronger`).toBeGreaterThan(Number(style.itemWeight));
      expect(style.currentBackground, `${theme} ${width} current background`).not.toBe("rgba(0, 0, 0, 0)");
      expect(parseFloat(style.currentGroupSpacing), `${theme} ${width} open group spacing`).toBeGreaterThan(0);
      expect(contrast(style.headingColor, style.background), `${theme} ${width} heading contrast`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(style.itemColor, style.background), `${theme} ${width} item contrast`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(style.currentColor, style.currentBackground), `${theme} ${width} current contrast`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("forced colors keeps the theme switch and current nav item visibly distinct", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.goto("/?theme=dark#/");
  await expect(page.locator("h1")).toHaveText("Overview");
  await expect(page.locator('#catalog-nav [aria-current="page"]')).toHaveAttribute("href", "#/");
  expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
  const read = () =>
    page.evaluate(() => {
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
      const track = document.getElementById("theme-track");
      const thumb = track.querySelector(".ambar-switch__thumb");
      const icons = [...track.querySelectorAll(".ambar-icon")];
      const current = getComputedStyle(document.querySelector('#catalog-nav [aria-current="page"]'));
      const other = getComputedStyle(document.querySelector('#catalog-nav a[href="#/components/button"]'));
      const out = {
        checked: document.getElementById("theme-toggle").checked,
        trackBg: getComputedStyle(track).backgroundColor,
        thumbBg: getComputedStyle(thumb).backgroundColor,
        thumbTransform: getComputedStyle(thumb).transform,
        firstIcon: getComputedStyle(icons[0]).color,
        secondIcon: getComputedStyle(icons[1]).color,
        buttonFace: readBackground("ButtonFace"),
        buttonText: readColor("ButtonText"),
        currentOutlineStyle: current.outlineStyle,
        currentOutlineColor: current.outlineColor,
        otherOutlineStyle: other.outlineStyle,
        highlightOutline: readColor("Highlight"),
      };
      probe.remove();
      return out;
    });
  const dark = await read();
  expect(dark.checked).toBe(true);
  expect(dark.trackBg).toBe(dark.buttonFace);
  expect(dark.thumbBg).toBe(dark.buttonText);
  expect(dark.firstIcon).toBe(dark.buttonText);
  expect(dark.secondIcon).toBe(dark.buttonFace);
  expect(dark.thumbTransform).not.toBe("none");
  expect(dark.currentOutlineStyle).toBe("solid");
  expect(dark.currentOutlineColor).toBe(dark.highlightOutline);
  expect(dark.otherOutlineStyle).not.toBe("solid");

  await page.locator("#theme-toggle").click();
  await expect(page.locator("#theme-toggle")).not.toBeChecked();
  const light = await read();
  expect(light.trackBg).toBe(light.buttonFace);
  expect(light.firstIcon).toBe(light.buttonFace);
  expect(light.secondIcon).toBe(light.buttonText);
  expect(light.thumbTransform).toBe("none");
});

for (const hash of COMPONENT_ROUTES) {
  test(`import snippet covers every kit component used by ${hash} snippet and preview`, async ({ page }) => {
    await page.goto(`/?theme=dark${hash}`);
    const info = await page.evaluate(() => {
      const importText = document.querySelector('.snippet[data-label$="import example"] code').textContent;
      const htmlText = document.querySelector('.snippet[data-label$="HTML example"] code').textContent;
      const preview = document.querySelector(".preview-stage").closest(".page-section");
      const markup = `${htmlText} ${preview ? preview.innerHTML : ""}`;
      const used = [...new Set([...markup.matchAll(/\bambar-(button|input|textarea|field|select|checkbox|radio|switch|card|dialog|tooltip|spinner|skeleton|progress|badge|alert|toast|empty)\b/g)].map((match) => match[1]))].sort();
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
  const snippet = await page.locator('.snippet[data-label="Card HTML example"] code').textContent();
  expect(snippet).toContain('viewBox="0 0 24 24"');
  expect(snippet).toContain('aria-hidden="true"');
  expect(snippet).toContain("M20 6 9 17l-5-5");
  expect(snippet).toContain('class="ambar-icon lucide lucide-check"');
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
  expect(overviewNames.length).toBe(3);
  expect(new Set(overviewNames).size).toBe(3);
  for (const name of overviewNames) expect(name).toContain("Copy");
});

test("icon helper and HTML snippets keep each SVG on one line with clean indentation", async ({ page }) => {
  const sample = read("node_modules/lucide-static/icons/search.svg");
  const collapsed = icon(sample);
  expect(collapsed).not.toContain("\n");
  expect(collapsed).not.toContain("<!--");
  expect(collapsed).toMatch(/^<svg aria-hidden="true"[\s\S]*class="ambar-icon [^"]*"[\s\S]*<\/svg>$/);

  for (const hash of COMPONENT_ROUTES) {
    await page.goto(`/?theme=dark${hash}`);
    const snippets = await page.locator(".snippet code").allTextContents();
    for (const text of snippets) {
      const lines = text.split("\n");
      const svgLines = lines.filter((line) => line.includes("<svg"));
      expect(svgLines.length, `${hash} snippet SVG count`).toBe((text.match(/<svg /g) ?? []).length);
      for (const line of svgLines) {
        const trimmed = line.trim();
        const indent = line.length - trimmed.length;
        expect(trimmed, `${hash} SVG must open and close on one line`).toMatch(/^<svg [\s\S]*<\/svg>$/);
        expect(trimmed.match(/<svg /g)?.length, `${hash} one SVG per line`).toBe(1);
        expect(trimmed.match(/<\/svg>/g)?.length, `${hash} one SVG close per line`).toBe(1);
        expect(indent, `${hash} SVG must be indented inside markup`).toBeGreaterThan(0);
        expect(indent % 2, `${hash} SVG indentation uses two-space steps`).toBe(0);
      }
    }
    const rendered = page.locator(".ambar-icon").first();
    if ((await rendered.count()) > 0) {
      expect(await rendered.evaluate((element) => element.outerHTML), `${hash} rendered SVG one line`).not.toContain("\n");
    }
  }
});

test("snippet highlighter escapes raw markup and Copy keeps plain text", async ({ page }) => {
  const escaped = highlight('<button data-x="a&b">1 < 2 & 3</button><!-- <x> -->');
  expect(escaped).not.toContain("<button");
  expect(escaped).not.toContain("<!--");
  expect(escaped).toContain("&lt;");
  expect(escaped).toContain("&amp;");
  expect(escaped).toContain('class="tok-tag"');
  expect(escaped).toContain('class="tok-attr"');
  expect(escaped).toContain('class="tok-comment"');

  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text) => { window.__copied = text; } },
    });
  });
  await page.goto("/?theme=dark#/components/button");
  const block = page.locator(".snippet-block").filter({ has: page.locator('.snippet[data-label="Button HTML example"]') });
  const code = block.locator(".snippet code");
  const plain = await code.textContent();
  const markup = await code.evaluate((element) => element.innerHTML);
  expect(markup).toContain("&lt;");
  expect(markup).toContain('class="tok-tag"');
  expect(markup).toContain('class="tok-string"');
  expect(plain).toContain('<button class="ambar-button"');
  await block.locator("[data-copy-snippet]").click();
  await expect(block.locator("[data-copy-status]")).toHaveText("Copied to clipboard.");
  expect(await page.evaluate(() => window.__copied)).toBe(plain);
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
