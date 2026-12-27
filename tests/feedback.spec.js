import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const css = [
  "src/foundations/tokens.css",
  "src/components/button/button.css",
  "src/components/spinner/spinner.css",
  "src/components/skeleton/skeleton.css",
  "src/components/progress/progress.css",
]
  .map(read)
  .join("\n");

const BODY = `
  <div style="color: rgb(12, 34, 56)">
    <span id="spinner-sm" class="ambar-spinner" data-size="sm" aria-hidden="true"></span>
    <span id="spinner-md" class="ambar-spinner" aria-hidden="true"></span>
    <span id="spinner-lg" class="ambar-spinner" data-size="lg" aria-hidden="true"></span>
  </div>
  <span id="skeleton" class="ambar-skeleton" aria-hidden="true"></span>
  <progress id="det" class="ambar-progress" max="100" value="50">50%</progress>
  <progress id="ind" class="ambar-progress" aria-label="Loading"></progress>
`;

async function setFixture(page, { theme = "dark", dir = "ltr", body = BODY } = {}) {
  await page.setContent(
    `<!doctype html><html data-theme="${theme}" dir="${dir}"><head><meta charset="utf-8"><style>${css}\nbody{color:var(--ambar-color-text)}</style></head><body>${body}</body></html>`,
  );
}

test("loading loops stop and stay recognisable under prefers-reduced-motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await setFixture(page);
  const running = await page.evaluate(() => {
    const spinner = getComputedStyle(document.querySelector("#spinner-md"), "::before");
    const skeleton = getComputedStyle(document.querySelector("#skeleton"));
    const progress = getComputedStyle(document.querySelector("#ind"), "::before");
    return {
      names: [spinner.animationName, skeleton.animationName, progress.animationName],
      durations: [spinner.animationDuration, skeleton.animationDuration, progress.animationDuration],
      easings: [spinner.animationTimingFunction, skeleton.animationTimingFunction, progress.animationTimingFunction],
    };
  });
  expect(running).toEqual({
    names: ["ambar-spinner-turn", "ambar-skeleton-pulse", "ambar-progress-slide"],
    durations: ["0.8s", "1.6s", "1.2s"],
    easings: ["linear", "ease-in-out", "ease-in-out"],
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = await page.evaluate(() => {
    const spinner = getComputedStyle(document.querySelector("#spinner-md"), "::before");
    const skeleton = getComputedStyle(document.querySelector("#skeleton"));
    const progress = getComputedStyle(document.querySelector("#ind"), "::before");
    return {
      names: [spinner.animationName, skeleton.animationName, progress.animationName],
      durations: [spinner.animationDuration, skeleton.animationDuration, progress.animationDuration],
      spinnerArc: [spinner.borderTopColor, spinner.borderRightColor],
      skeletonOpacity: skeleton.opacity,
      progressContent: progress.content,
      progressTransform: progress.transform,
    };
  });
  expect(reduced.names).toEqual(["none", "none", "none"]);
  expect(reduced.durations).toEqual(["0s", "0s", "0s"]);
  expect(reduced.spinnerArc).toEqual(["rgb(12, 34, 56)", "rgba(0, 0, 0, 0)"]);
  expect(reduced.skeletonOpacity).toBe("1");
  expect(reduced.progressContent).toBe('""');
  expect(reduced.progressTransform).not.toBe("none");
});

test("spinner inherits currentColor and keeps sm, md and lg sizes", async ({ page }) => {
  await setFixture(page);
  const result = await page.evaluate(() => {
    const arc = (id) => {
      const style = getComputedStyle(document.querySelector(`#${id}`), "::before");
      return { width: style.width, height: style.height, color: style.borderTopColor, gap: style.borderRightColor };
    };
    return { sm: arc("spinner-sm"), md: arc("spinner-md"), lg: arc("spinner-lg") };
  });
  expect(result.sm).toEqual({ width: "14px", height: "14px", color: "rgb(12, 34, 56)", gap: "rgba(0, 0, 0, 0)" });
  expect(result.md).toEqual({ width: "16px", height: "16px", color: "rgb(12, 34, 56)", gap: "rgba(0, 0, 0, 0)" });
  expect(result.lg).toEqual({ width: "20px", height: "20px", color: "rgb(12, 34, 56)", gap: "rgba(0, 0, 0, 0)" });
});

test("lg Button sizes an unsized spinner like a leading icon, explicit data-size wins", async ({ page }) => {
  const body = `
    <button id="lg-spinner" class="ambar-button" type="button" data-size="lg"><span class="ambar-spinner" aria-hidden="true"></span>Saving</button>
    <button id="lg-icon" class="ambar-button" type="button" data-size="lg"><span class="ambar-icon" aria-hidden="true"></span>Saving</button>
    <button id="lg-only-spinner" class="ambar-button" type="button" data-size="lg" data-icon-only aria-label="Saving"><span class="ambar-spinner" aria-hidden="true"></span></button>
    <button id="lg-only-icon" class="ambar-button" type="button" data-size="lg" data-icon-only aria-label="Saving"><span class="ambar-icon" aria-hidden="true"></span></button>
    <button id="lg-explicit" class="ambar-button" type="button" data-size="lg"><span id="spinner-sm" class="ambar-spinner" data-size="sm" aria-hidden="true"></span>Saving</button>
  `;
  await setFixture(page, { body });
  const result = await page.evaluate(() => {
    const width = (id) => document.querySelector(`#${id}`).getBoundingClientRect().width;
    const arc = (selector) => getComputedStyle(document.querySelector(selector), "::before").width;
    return {
      spinner: width("lg-spinner"),
      icon: width("lg-icon"),
      onlySpinner: width("lg-only-spinner"),
      onlyIcon: width("lg-only-icon"),
      unsizedArc: arc("#lg-spinner .ambar-spinner"),
      onlyArc: arc("#lg-only-spinner .ambar-spinner"),
      explicitArc: arc("#spinner-sm"),
    };
  });
  expect(result.unsizedArc).toBe("20px");
  expect(result.onlyArc).toBe("20px");
  expect(result.explicitArc).toBe("14px");
  expect(result.spinner).toBeCloseTo(result.icon, 2);
  expect(result.onlySpinner).toBeCloseTo(result.onlyIcon, 2);
});

test("progress separates determinate value from the indeterminate bar", async ({ page }) => {
  await setFixture(page);
  const result = await page.evaluate(() => {
    const det = document.querySelector("#det");
    const ind = document.querySelector("#ind");
    const indBefore = getComputedStyle(ind, "::before");
    return {
      detValue: det.value,
      detDeterminate: !det.matches(":indeterminate"),
      detBefore: getComputedStyle(det, "::before").content,
      detTrack: getComputedStyle(det).backgroundColor,
      indHasValue: ind.hasAttribute("value"),
      indIndeterminate: ind.matches(":indeterminate"),
      indBefore: indBefore.content,
      indTrack: getComputedStyle(ind).backgroundColor,
      indTransform: indBefore.transform,
    };
  });
  expect(result.detValue).toBe(50);
  expect(result.detDeterminate).toBe(true);
  expect(result.detBefore).toBe("none");
  expect(result.indHasValue).toBe(false);
  expect(result.indIndeterminate).toBe(true);
  expect(result.indBefore).toBe('""');
  expect(result.indTransform).not.toBe("none");
  expect(result.indTrack).toBe(result.detTrack);
});

test("RTL reduced-motion progress bar stays centred, including in forced colors", async ({ page }) => {
  for (const forcedColors of ["none", "active"]) {
    await page.emulateMedia({ reducedMotion: "reduce", forcedColors });
    await setFixture(page, { dir: "rtl" });
    const bar = await page.evaluate(() => {
      const progress = document.querySelector("#ind");
      progress.style.width = "200px";
      const style = getComputedStyle(progress, "::before");
      const width = parseFloat(style.width);
      const inner = progress.clientWidth;
      const matrix = new DOMMatrixReadOnly(style.transform);
      const base = style.left === "auto" ? inner - width - parseFloat(style.right) : parseFloat(style.left);
      return {
        inner,
        width,
        center: progress.clientLeft + base + matrix.m41 + width / 2,
        trackCenter: progress.getBoundingClientRect().width / 2,
        fill: style.backgroundColor,
      };
    });
    expect(bar.width, forcedColors).toBeCloseTo(bar.inner * 0.4, 0);
    expect(bar.center, forcedColors).toBeCloseTo(bar.trackCenter, 0);
    expect(bar.fill, forcedColors).not.toBe("rgba(0, 0, 0, 0)");
  }
});

test("indeterminate progress ships a separate Firefox bar rule", () => {
  const progressCss = read("src/components/progress/progress.css");
  const mozRule = progressCss.match(/\.ambar-progress:not\(\[value\]\)::-moz-progress-bar\s*\{([^}]*)\}/);
  expect(mozRule?.[1]).toContain("width: 40%");
  expect(mozRule?.[1]).toContain("transform: translateX(75%)");
  expect(mozRule?.[1]).toContain("ambar-progress-slide");
  expect(progressCss).toMatch(/\.ambar-progress:not\(\[value\]\):dir\(rtl\)::-moz-progress-bar\s*\{[^}]*translateX\(-75%\)[^}]*ambar-progress-slide-rtl/);
  expect(progressCss).toMatch(/@keyframes ambar-progress-slide-rtl\s*\{[\s\S]*?translateX\(100%\)[\s\S]*?translateX\(-250%\)/);
  const reduced = progressCss.slice(progressCss.indexOf("@media (prefers-reduced-motion: reduce)"));
  expect(reduced).toMatch(/\.ambar-progress:not\(\[value\]\)::-moz-progress-bar\s*\{\s*animation:\s*none;/);
  expect(reduced).toMatch(/\.ambar-progress:not\(\[value\]\):dir\(rtl\)::-moz-progress-bar\s*\{\s*animation:\s*none;/);
});

test("skeleton status text is a sibling outside the busy container", async ({ page }) => {
  await page.goto("/?theme=dark#/components/skeleton");
  const statuses = await page.locator(".ambar-skeleton__status").evaluateAll((nodes) =>
    nodes.map((node) => ({
      role: node.getAttribute("role"),
      insideBusy: Boolean(node.closest('[aria-busy="true"]')),
      siblingBusy: node.previousElementSibling?.getAttribute("aria-busy") === "true",
    })),
  );
  expect(statuses.length).toBeGreaterThan(0);
  expect(statuses.every((item) => item.role === "status" && !item.insideBusy && item.siblingBusy)).toBe(true);
});

test("forced colors uses system text colours for the spinner arc and progress", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  const body = `
    <span id="spinner-plain" class="ambar-spinner" aria-hidden="true"></span>
    <button id="spinner-button" class="ambar-button" type="button" data-variant="secondary"><span id="spinner-button-arc" class="ambar-spinner" aria-hidden="true"></span>Saving</button>
    <button id="spinner-disabled" class="ambar-button" type="button" disabled><span id="spinner-disabled-arc" class="ambar-spinner" aria-hidden="true"></span>Saving</button>
    <progress id="ind" class="ambar-progress" aria-label="Loading"></progress>
  `;
  await setFixture(page, { body });
  const result = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const system = (value) => {
      probe.style.color = "";
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const colors = {
      canvasText: system("CanvasText"),
      buttonText: system("ButtonText"),
      grayText: system("GrayText"),
      highlight: system("Highlight"),
    };
    probe.remove();
    const arc = (id) => {
      const style = getComputedStyle(document.querySelector(`#${id}`), "::before");
      return { color: style.borderTopColor, gap: style.borderRightColor };
    };
    const ind = getComputedStyle(document.querySelector("#ind"));
    const indBefore = getComputedStyle(document.querySelector("#ind"), "::before");
    return {
      colors,
      plain: arc("spinner-plain"),
      button: arc("spinner-button-arc"),
      disabled: arc("spinner-disabled-arc"),
      buttonText: getComputedStyle(document.querySelector("#spinner-button")).color,
      disabledText: getComputedStyle(document.querySelector("#spinner-disabled")).color,
      progressBorder: [ind.borderTopWidth, ind.borderTopColor],
      progressFill: indBefore.backgroundColor,
    };
  });
  expect(result.plain).toEqual({ color: result.colors.canvasText, gap: "rgba(0, 0, 0, 0)" });
  expect(result.button).toEqual({ color: result.colors.buttonText, gap: "rgba(0, 0, 0, 0)" });
  expect(result.button.color).toBe(result.buttonText);
  expect(result.disabled).toEqual({ color: result.colors.grayText, gap: "rgba(0, 0, 0, 0)" });
  expect(result.disabled.color).toBe(result.disabledText);
  expect(result.progressBorder).toEqual(["1px", result.colors.buttonText]);
  expect(result.progressFill).toBe(result.colors.highlight);
});
