import { test, expect } from "@playwright/test";

const THEMES = ["dark", "light"];

// [label, foreground token, background token]
const TEXT_PAIRS = [
  ["text / bg", "--ambar-color-text", "--ambar-color-bg"],
  ["text / surface", "--ambar-color-text", "--ambar-color-surface"],
  ["text / raised", "--ambar-color-text", "--ambar-color-surface-raised"],
  ["muted text / bg", "--ambar-color-muted-text", "--ambar-color-bg"],
  ["muted text / surface", "--ambar-color-muted-text", "--ambar-color-surface"],
  ["muted text / raised", "--ambar-color-muted-text", "--ambar-color-surface-raised"],
  ["primary label", "--ambar-color-primary-text", "--ambar-color-primary"],
  ["primary label hover", "--ambar-color-primary-hover-text", "--ambar-color-primary-hover"],
  ["secondary label", "--ambar-color-secondary-text", "--ambar-color-secondary"],
  ["secondary label hover", "--ambar-color-hover-text", "--ambar-color-secondary-hover"],
  ["hover label", "--ambar-color-hover-text", "--ambar-color-hover"],
  ["danger / bg", "--ambar-color-danger", "--ambar-color-bg"],
  ["danger / surface", "--ambar-color-danger", "--ambar-color-surface"],
  ["danger / raised", "--ambar-color-danger", "--ambar-color-surface-raised"],
  ["success / bg", "--ambar-color-success", "--ambar-color-bg"],
  ["success / surface", "--ambar-color-success", "--ambar-color-surface"],
  ["selection label", "--ambar-color-selection-text", "--ambar-color-selection"],
  ["inverse label", "--ambar-color-inverse-text", "--ambar-color-inverse-surface"],
  ["button primary label", "--ambar-button-primary-color", "--ambar-button-primary-bg"],
  ["button primary hover label", "--ambar-button-primary-color-hover", "--ambar-button-primary-bg-hover"],
  ["button secondary label", "--ambar-button-secondary-color", "--ambar-button-secondary-bg"],
  ["button secondary hover label", "--ambar-button-secondary-color-hover", "--ambar-button-secondary-bg-hover"],
  ["button ghost label", "--ambar-button-ghost-color", "--ambar-button-ghost-bg"],
  ["button ghost hover label", "--ambar-button-ghost-color-hover", "--ambar-button-ghost-bg-hover"],
  ["button danger label", "--ambar-button-danger-color", "--ambar-button-danger-bg"],
  ["button danger hover label", "--ambar-button-danger-color-hover", "--ambar-button-danger-bg-hover"],
  ["button disabled label", "--ambar-button-disabled-color", "--ambar-button-disabled-bg"],
  ["input text", "--ambar-input-color", "--ambar-input-bg"],
  ["input placeholder", "--ambar-input-placeholder-color", "--ambar-input-bg"],
  ["input hover text", "--ambar-input-color", "--ambar-input-bg-hover"],
  ["input hover placeholder", "--ambar-input-placeholder-color", "--ambar-input-bg-hover"],
  ["input disabled text", "--ambar-input-disabled-color", "--ambar-input-disabled-bg"],
  ["select text", "--ambar-select-color", "--ambar-select-bg"],
  ["select hover text", "--ambar-select-color", "--ambar-select-bg-hover"],
  ["select disabled text", "--ambar-select-disabled-color", "--ambar-select-disabled-bg"],
  ["select option hover", "--ambar-select-option-color-hover", "--ambar-select-option-bg-hover"],
  ["select option selected", "--ambar-select-option-color-selected", "--ambar-select-option-bg-selected"],
  ["field label / bg", "--ambar-field-label-color", "--ambar-color-bg"],
  ["field label / surface", "--ambar-field-label-color", "--ambar-color-surface"],
  ["field required / bg", "--ambar-field-required-color", "--ambar-color-bg"],
  ["field required / surface", "--ambar-field-required-color", "--ambar-color-surface"],
  ["field hint / bg", "--ambar-field-hint-color", "--ambar-color-bg"],
  ["field hint / surface", "--ambar-field-hint-color", "--ambar-color-surface"],
  ["field hint / raised", "--ambar-field-hint-color", "--ambar-color-surface-raised"],
  ["field error / bg", "--ambar-field-error-color", "--ambar-color-bg"],
  ["field error / surface", "--ambar-field-error-color", "--ambar-color-surface"],
  ["field error / raised", "--ambar-field-error-color", "--ambar-color-surface-raised"],
  ["checkbox label / bg", "--ambar-checkbox-label-color", "--ambar-color-bg"],
  ["checkbox label / surface", "--ambar-checkbox-label-color", "--ambar-color-surface"],
  ["checkbox label / raised", "--ambar-checkbox-label-color", "--ambar-color-surface-raised"],
  ["checkbox disabled label / bg", "--ambar-checkbox-disabled-label-color", "--ambar-color-bg"],
  ["checkbox disabled label / surface", "--ambar-checkbox-disabled-label-color", "--ambar-color-surface"],
  ["checkbox mark", "--ambar-checkbox-checked-mark-color", "--ambar-checkbox-checked-bg"],
  ["card text", "--ambar-card-color", "--ambar-card-bg"],
  ["card meta", "--ambar-card-meta-color", "--ambar-card-bg"],
  ["card hover text", "--ambar-card-hover-color", "--ambar-card-hover-bg"],
  ["card meta hover", "--ambar-card-meta-color", "--ambar-card-hover-bg"],
  ["card selected badge", "--ambar-card-selected-marker-color", "--ambar-card-selected-marker-bg"],
  ["dialog text", "--ambar-dialog-color", "--ambar-dialog-bg"],
  ["dialog muted text", "--ambar-dialog-muted-color", "--ambar-dialog-bg"],
  ["tooltip text", "--ambar-tooltip-color", "--ambar-tooltip-bg"],
];

const BORDER_PAIRS = [
  ["control border / bg", "--ambar-color-border-control", "--ambar-color-bg"],
  ["control border / surface", "--ambar-color-border-control", "--ambar-color-surface"],
  ["control border / raised", "--ambar-color-border-control", "--ambar-color-surface-raised"],
  ["control border hover / bg", "--ambar-color-border-control-hover", "--ambar-color-bg"],
  ["control border hover / surface", "--ambar-color-border-control-hover", "--ambar-color-surface"],
  ["control border hover / raised", "--ambar-color-border-control-hover", "--ambar-color-surface-raised"],
  ["button secondary border / bg", "--ambar-button-secondary-border-color", "--ambar-color-bg"],
  ["button secondary border / surface", "--ambar-button-secondary-border-color", "--ambar-color-surface"],
  ["button secondary border / raised", "--ambar-button-secondary-border-color", "--ambar-color-surface-raised"],
  ["button secondary border hover / bg", "--ambar-button-secondary-border-color-hover", "--ambar-color-bg"],
  ["button secondary border hover / surface", "--ambar-button-secondary-border-color-hover", "--ambar-color-surface"],
  ["button secondary border hover / raised", "--ambar-button-secondary-border-color-hover", "--ambar-color-surface-raised"],
  ["button secondary border hover / hover", "--ambar-button-secondary-border-color-hover", "--ambar-button-secondary-bg-hover"],
  ["button disabled border / disabled bg", "--ambar-button-disabled-border-color", "--ambar-button-disabled-bg"],
  ["input border / bg", "--ambar-input-border-color", "--ambar-color-bg"],
  ["input border / surface", "--ambar-input-border-color", "--ambar-color-surface"],
  ["input border / raised", "--ambar-input-border-color", "--ambar-color-surface-raised"],
  ["input border hover / bg", "--ambar-input-border-color-hover", "--ambar-color-bg"],
  ["input border hover / surface", "--ambar-input-border-color-hover", "--ambar-color-surface"],
  ["input border hover / raised", "--ambar-input-border-color-hover", "--ambar-color-surface-raised"],
  ["input error border / input bg", "--ambar-input-border-color-error", "--ambar-input-bg"],
  ["input error border / surface", "--ambar-input-border-color-error", "--ambar-color-surface"],
  ["input disabled border / disabled bg", "--ambar-input-disabled-border-color", "--ambar-input-disabled-bg"],
  ["input disabled border / bg", "--ambar-input-disabled-border-color", "--ambar-color-bg"],
  ["select border / bg", "--ambar-select-border-color", "--ambar-color-bg"],
  ["select border / surface", "--ambar-select-border-color", "--ambar-color-surface"],
  ["select border / raised", "--ambar-select-border-color", "--ambar-color-surface-raised"],
  ["select border hover / bg", "--ambar-select-border-color-hover", "--ambar-color-bg"],
  ["select border hover / surface", "--ambar-select-border-color-hover", "--ambar-color-surface"],
  ["select border hover / raised", "--ambar-select-border-color-hover", "--ambar-color-surface-raised"],
  ["select error border / select bg", "--ambar-select-border-color-error", "--ambar-select-bg"],
  ["select picker border / picker bg", "--ambar-select-picker-border-color", "--ambar-select-picker-bg"],
  ["select disabled border / disabled bg", "--ambar-select-disabled-border-color", "--ambar-select-disabled-bg"],
  ["checkbox border / bg", "--ambar-checkbox-border-color", "--ambar-color-bg"],
  ["checkbox border / surface", "--ambar-checkbox-border-color", "--ambar-color-surface"],
  ["checkbox border / raised", "--ambar-checkbox-border-color", "--ambar-color-surface-raised"],
  ["checkbox border hover / bg", "--ambar-checkbox-border-color-hover", "--ambar-color-bg"],
  ["checkbox border hover / surface", "--ambar-checkbox-border-color-hover", "--ambar-color-surface"],
  ["checkbox border hover / raised", "--ambar-checkbox-border-color-hover", "--ambar-color-surface-raised"],
  ["checkbox error border / checkbox bg", "--ambar-checkbox-border-color-error", "--ambar-checkbox-bg"],
  ["checkbox disabled border / disabled bg", "--ambar-checkbox-border-color", "--ambar-checkbox-disabled-bg"],
  ["card selected border / card bg", "--ambar-card-selected-border-color", "--ambar-card-bg"],
  ["card hover border / card bg", "--ambar-card-hover-border-color", "--ambar-card-bg"],
  ["card hover border / hover bg", "--ambar-card-hover-border-color", "--ambar-card-hover-bg"],
];

const FOCUS_PAIRS = [
  ["focus ring / bg", "--ambar-focus-ring-color", "--ambar-color-bg"],
  ["focus ring / surface", "--ambar-focus-ring-color", "--ambar-color-surface"],
  ["focus ring / raised", "--ambar-focus-ring-color", "--ambar-color-surface-raised"],
  ["button focus / bg", "--ambar-button-focus-ring-color", "--ambar-color-bg"],
  ["button focus / surface", "--ambar-button-focus-ring-color", "--ambar-color-surface"],
  ["button focus / raised", "--ambar-button-focus-ring-color", "--ambar-color-surface-raised"],
  ["input focus / bg", "--ambar-input-focus-ring-color", "--ambar-color-bg"],
  ["input focus / surface", "--ambar-input-focus-ring-color", "--ambar-color-surface"],
  ["input focus / raised", "--ambar-input-focus-ring-color", "--ambar-color-surface-raised"],
  ["select focus / bg", "--ambar-select-focus-ring-color", "--ambar-color-bg"],
  ["select focus / surface", "--ambar-select-focus-ring-color", "--ambar-color-surface"],
  ["select focus / raised", "--ambar-select-focus-ring-color", "--ambar-color-surface-raised"],
  ["checkbox focus / bg", "--ambar-checkbox-focus-ring-color", "--ambar-color-bg"],
  ["checkbox focus / surface", "--ambar-checkbox-focus-ring-color", "--ambar-color-surface"],
  ["checkbox focus / raised", "--ambar-checkbox-focus-ring-color", "--ambar-color-surface-raised"],
  ["card focus / bg", "--ambar-card-focus-ring-color", "--ambar-color-bg"],
  ["card focus / surface", "--ambar-card-focus-ring-color", "--ambar-color-surface"],
  ["card focus / raised", "--ambar-card-focus-ring-color", "--ambar-color-surface-raised"],
];

const GROUPS = [
  { name: "text", min: 4.5, pairs: TEXT_PAIRS },
  { name: "border", min: 3, pairs: BORDER_PAIRS },
  { name: "focus", min: 3, pairs: FOCUS_PAIRS },
];
const ALL_TOKENS = [...new Set(GROUPS.flatMap((group) => group.pairs.flatMap(([, fg, bg]) => [fg, bg])))];

function parseRgb(value) {
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (!match) throw new Error(`Unexpected computed color: ${value}`);
  return match[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .slice(0, 3)
    .map(Number);
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(fg, bg) {
  const a = luminance(parseRgb(fg));
  const b = luminance(parseRgb(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

async function resolveColors(page, targetSelector) {
  return page.evaluate(
    ({ targetSelector, tokens }) => {
      const target = document.querySelector(targetSelector);
      if (!target) throw new Error(`Missing target: ${targetSelector}`);
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
      target.append(probe);
      const colors = {};
      for (const token of tokens) {
        probe.style.color = `var(${token})`;
        colors[token] = getComputedStyle(probe).color;
      }
      probe.remove();
      return colors;
    },
    { targetSelector, tokens: ALL_TOKENS },
  );
}

function evaluate(colors, label) {
  const failures = [];
  const lowest = {};
  for (const group of GROUPS) {
    let min = Infinity;
    let minLabel = "";
    for (const [name, fg, bg] of group.pairs) {
      const value = ratio(colors[fg], colors[bg]);
      if (value < min) {
        min = value;
        minLabel = name;
      }
      if (value < group.min) {
        failures.push(`${group.name}: ${name} = ${value.toFixed(2)} (min ${group.min})`);
      }
    }
    lowest[group.name] = { value: min, label: minLabel };
  }
  const record = {
    case: label,
    text: Number(lowest.text.value.toFixed(2)),
    text_rule: lowest.text.label,
    border: Number(lowest.border.value.toFixed(2)),
    border_rule: lowest.border.label,
    focus: Number(lowest.focus.value.toFixed(2)),
    focus_rule: lowest.focus.label,
  };
  return { record, failures };
}

for (const theme of THEMES) {
  test(`hairline / ${theme}: text >= 4.5, borders and focus >= 3 across hover, error, disabled and focus`, async ({ page }) => {
    await page.goto(`/?theme=${theme}`);
    const colors = await resolveColors(page, "body");
    const { record, failures } = evaluate(colors, `hairline/${theme}`);
    console.log(`CONTRAST ${JSON.stringify(record)}`);
    expect(failures, failures.join("\n")).toEqual([]);
  });
}

test("hairline: nested light inside dark resolves like root light", async ({ page }) => {
  await page.goto("/?theme=dark#/foundations/themes");
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "light");
  const nested = await resolveColors(page, "#nested-scope");
  await page.goto("/?theme=light#/foundations/themes");
  const rootLight = await resolveColors(page, "body");
  expect(nested).toEqual(rootLight);
  const { record, failures } = evaluate(nested, "hairline/nested-light");
  console.log(`CONTRAST ${JSON.stringify(record)}`);
  expect(failures, failures.join("\n")).toEqual([]);
});

test("hairline: nested dark inside light resolves like root dark", async ({ page }) => {
  await page.goto("/?theme=light#/foundations/themes");
  await expect(page.locator("#nested-scope")).toHaveAttribute("data-theme", "dark");
  const nested = await resolveColors(page, "#nested-scope");
  await page.goto("/?theme=dark#/foundations/themes");
  const rootDark = await resolveColors(page, "body");
  expect(nested).toEqual(rootDark);
  const { record, failures } = evaluate(nested, "hairline/nested-dark");
  console.log(`CONTRAST ${JSON.stringify(record)}`);
  expect(failures, failures.join("\n")).toEqual([]);
});
