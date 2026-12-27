import { test, expect } from "@playwright/test";

const THEMES = ["dark", "light"];

// [label, foreground token, background token]
const TEXT_PAIRS = [
  ["text / bg", "--ambar-color-text", "--ambar-color-bg"],
  ["text / surface", "--ambar-color-text", "--ambar-color-surface"],
  ["text / raised", "--ambar-color-text", "--ambar-color-surface-raised"],
  ["text / muted", "--ambar-color-text", "--ambar-color-muted"],
  ["muted text / bg", "--ambar-color-muted-text", "--ambar-color-bg"],
  ["muted text / surface", "--ambar-color-muted-text", "--ambar-color-surface"],
  ["muted text / raised", "--ambar-color-muted-text", "--ambar-color-surface-raised"],
  ["muted text / muted", "--ambar-color-muted-text", "--ambar-color-muted"],
  ["muted text / hover", "--ambar-color-muted-text", "--ambar-color-hover"],
  ["primary label", "--ambar-color-primary-text", "--ambar-color-primary"],
  ["primary label hover", "--ambar-color-primary-hover-text", "--ambar-color-primary-hover"],
  ["primary label active", "--ambar-color-primary-active-text", "--ambar-color-primary-active"],
  ["secondary label", "--ambar-color-secondary-text", "--ambar-color-secondary"],
  ["secondary label hover", "--ambar-color-hover-text", "--ambar-color-secondary-hover"],
  ["hover label", "--ambar-color-hover-text", "--ambar-color-hover"],
  ["danger / bg", "--ambar-color-danger", "--ambar-color-bg"],
  ["danger / surface", "--ambar-color-danger", "--ambar-color-surface"],
  ["danger / raised", "--ambar-color-danger", "--ambar-color-surface-raised"],
  ["danger / muted", "--ambar-color-danger", "--ambar-color-muted"],
  ["danger / hover", "--ambar-color-danger", "--ambar-color-hover"],
  ["danger / secondary", "--ambar-color-danger", "--ambar-color-secondary"],
  ["danger / secondary hover", "--ambar-color-danger", "--ambar-color-secondary-hover"],
  ["danger hover label", "--ambar-color-danger-contrast", "--ambar-color-danger"],
  ["danger active label", "--ambar-color-danger-contrast", "--ambar-color-danger-hover"],
  ["success / bg", "--ambar-color-success", "--ambar-color-bg"],
  ["success / surface", "--ambar-color-success", "--ambar-color-surface"],
  ["selection label", "--ambar-color-selection-text", "--ambar-color-selection"],
  ["inverse label", "--ambar-color-inverse-text", "--ambar-color-inverse-surface"],
  ["button primary label", "--ambar-button-primary-color", "--ambar-button-primary-bg"],
  ["button primary hover label", "--ambar-button-primary-color-hover", "--ambar-button-primary-bg-hover"],
  ["button primary active label", "--ambar-button-primary-color-active", "--ambar-button-primary-bg-active"],
  ["button secondary label", "--ambar-button-secondary-color", "--ambar-button-secondary-bg"],
  ["button secondary hover label", "--ambar-button-secondary-color-hover", "--ambar-button-secondary-bg-hover"],
  ["button ghost label / bg", "--ambar-button-ghost-color", "--ambar-color-bg"],
  ["button ghost label / surface", "--ambar-button-ghost-color", "--ambar-color-surface"],
  ["button ghost label / muted", "--ambar-button-ghost-color", "--ambar-color-muted"],
  ["button ghost hover label", "--ambar-button-ghost-color-hover", "--ambar-button-ghost-bg-hover"],
  ["button danger label", "--ambar-button-danger-color", "--ambar-button-danger-bg"],
  ["button danger hover label", "--ambar-button-danger-color-hover", "--ambar-button-danger-bg-hover"],
  ["button danger active label", "--ambar-button-danger-color-active", "--ambar-button-danger-bg-active"],
  ["button disabled label", "--ambar-button-disabled-color", "--ambar-button-disabled-bg"],
  ["input text", "--ambar-input-color", "--ambar-input-bg"],
  ["input placeholder", "--ambar-input-placeholder-color", "--ambar-input-bg"],
  ["input hover text", "--ambar-input-color", "--ambar-input-bg-hover"],
  ["input hover placeholder", "--ambar-input-placeholder-color", "--ambar-input-bg-hover"],
  ["input disabled text", "--ambar-input-disabled-color", "--ambar-input-disabled-bg"],
  ["textarea text", "--ambar-textarea-color", "--ambar-textarea-bg"],
  ["textarea placeholder", "--ambar-textarea-placeholder-color", "--ambar-textarea-bg"],
  ["textarea hover text", "--ambar-textarea-color", "--ambar-textarea-bg-hover"],
  ["textarea hover placeholder", "--ambar-textarea-placeholder-color", "--ambar-textarea-bg-hover"],
  ["textarea disabled text", "--ambar-textarea-disabled-color", "--ambar-textarea-disabled-bg"],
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
  ["checkbox disabled mark", "--ambar-checkbox-disabled-mark-color", "--ambar-checkbox-disabled-bg"],
  ["radio label / bg", "--ambar-radio-label-color", "--ambar-color-bg"],
  ["radio label / surface", "--ambar-radio-label-color", "--ambar-color-surface"],
  ["radio label / raised", "--ambar-radio-label-color", "--ambar-color-surface-raised"],
  ["radio disabled label / bg", "--ambar-radio-disabled-label-color", "--ambar-color-bg"],
  ["radio disabled label / surface", "--ambar-radio-disabled-label-color", "--ambar-color-surface"],
  ["radio disabled label / raised", "--ambar-radio-disabled-label-color", "--ambar-color-surface-raised"],
  ["radio disabled dot", "--ambar-radio-disabled-dot-color", "--ambar-radio-disabled-bg"],
  ["radio group legend / bg", "--ambar-radio-group-legend-color", "--ambar-color-bg"],
  ["switch label / bg", "--ambar-switch-label-color", "--ambar-color-bg"],
  ["switch label / surface", "--ambar-switch-label-color", "--ambar-color-surface"],
  ["switch label / raised", "--ambar-switch-label-color", "--ambar-color-surface-raised"],
  ["switch disabled label / bg", "--ambar-switch-disabled-label-color", "--ambar-color-bg"],
  ["switch disabled label / surface", "--ambar-switch-disabled-label-color", "--ambar-color-surface"],
  ["switch disabled label / raised", "--ambar-switch-disabled-label-color", "--ambar-color-surface-raised"],
  ["card text", "--ambar-card-color", "--ambar-card-bg"],
  ["card meta", "--ambar-card-meta-color", "--ambar-card-bg"],
  ["card hover text", "--ambar-card-hover-color", "--ambar-card-hover-bg"],
  ["card meta hover", "--ambar-card-meta-color", "--ambar-card-hover-bg"],
  ["card selected badge", "--ambar-card-selected-marker-color", "--ambar-card-selected-marker-bg"],
  ["dialog text", "--ambar-dialog-color", "--ambar-dialog-bg"],
  ["dialog muted text", "--ambar-dialog-muted-color", "--ambar-dialog-bg"],
  ["tooltip text", "--ambar-tooltip-color", "--ambar-tooltip-bg"],
  ["input group icon / field", "--ambar-input-placeholder-color", "--ambar-input-bg"],
  ["input group action / field", "--ambar-button-ghost-color", "--ambar-input-bg"],
  ["input group disabled icon", "--ambar-input-disabled-color", "--ambar-input-disabled-bg"],
  ["dialog close icon / dialog", "--ambar-button-ghost-color", "--ambar-dialog-bg"],
  ["badge text", "--ambar-badge-color", "--ambar-badge-bg"],
  ["alert title", "--ambar-alert-color", "--ambar-alert-bg"],
  ["alert text", "--ambar-alert-text-color", "--ambar-alert-bg"],
  ["empty title / bg", "--ambar-empty-title-color", "--ambar-color-bg"],
  ["empty title / surface", "--ambar-empty-title-color", "--ambar-color-surface"],
  ["empty text / bg", "--ambar-empty-text-color", "--ambar-color-bg"],
  ["empty text / surface", "--ambar-empty-text-color", "--ambar-color-surface"],
  ["toast title", "--ambar-toast-color", "--ambar-toast-bg"],
  ["toast message", "--ambar-toast-text-color", "--ambar-toast-bg"],
];

const BORDER_PAIRS = [
  // Disabled control borders are intentionally exempt from contrast.
  ["control line / page", "--ambar-color-control", "--ambar-color-bg"],
  ["control line / card", "--ambar-color-control", "--ambar-card-bg"],
  ["control line / raised", "--ambar-color-control", "--ambar-color-surface-raised"],
  ["input line / page", "--ambar-input-border-color", "--ambar-color-bg"],
  ["input line / card", "--ambar-input-border-color", "--ambar-card-bg"],
  ["input line / raised", "--ambar-input-border-color", "--ambar-color-surface-raised"],
  ["select line / page", "--ambar-select-border-color", "--ambar-color-bg"],
  ["select line / card", "--ambar-select-border-color", "--ambar-card-bg"],
  ["select line / raised", "--ambar-select-border-color", "--ambar-color-surface-raised"],
  ["checkbox line / page", "--ambar-checkbox-border-color", "--ambar-color-bg"],
  ["checkbox line / card", "--ambar-checkbox-border-color", "--ambar-card-bg"],
  ["checkbox line / raised", "--ambar-checkbox-border-color", "--ambar-color-surface-raised"],
  ["input error line / bg", "--ambar-input-error-line-color", "--ambar-color-bg"],
  ["input error line / surface", "--ambar-input-error-line-color", "--ambar-color-surface"],
  ["input error line / muted", "--ambar-input-error-line-color", "--ambar-color-muted"],
  ["input error line / hover", "--ambar-input-error-line-color", "--ambar-color-hover"],
  ["select error line / bg", "--ambar-select-error-line-color", "--ambar-color-bg"],
  ["select error line / surface", "--ambar-select-error-line-color", "--ambar-color-surface"],
  ["checkbox error line / bg", "--ambar-checkbox-error-line-color", "--ambar-color-bg"],
  ["checkbox error line / surface", "--ambar-checkbox-error-line-color", "--ambar-color-surface"],
  ["checkbox error line / muted", "--ambar-checkbox-error-line-color", "--ambar-color-muted"],
  ["checkbox error line / hover", "--ambar-checkbox-error-line-color", "--ambar-color-hover"],
  ["textarea line / page", "--ambar-textarea-border-color", "--ambar-color-bg"],
  ["textarea line / card", "--ambar-textarea-border-color", "--ambar-card-bg"],
  ["textarea line / raised", "--ambar-textarea-border-color", "--ambar-color-surface-raised"],
  ["textarea line / fill", "--ambar-textarea-border-color", "--ambar-textarea-bg"],
  ["textarea error line / bg", "--ambar-textarea-error-line-color", "--ambar-color-bg"],
  ["textarea error line / surface", "--ambar-textarea-error-line-color", "--ambar-color-surface"],
  ["textarea error line / muted", "--ambar-textarea-error-line-color", "--ambar-color-muted"],
  ["textarea error line / hover", "--ambar-textarea-error-line-color", "--ambar-color-hover"],
  ["radio line / page", "--ambar-radio-border-color", "--ambar-color-bg"],
  ["radio line / card", "--ambar-radio-border-color", "--ambar-card-bg"],
  ["radio line / raised", "--ambar-radio-border-color", "--ambar-color-surface-raised"],
  ["radio line / fill", "--ambar-radio-border-color", "--ambar-radio-bg"],
  ["radio error line / bg", "--ambar-radio-error-line-color", "--ambar-color-bg"],
  ["radio error line / surface", "--ambar-radio-error-line-color", "--ambar-color-surface"],
  ["radio error line / muted", "--ambar-radio-error-line-color", "--ambar-color-muted"],
  ["radio error line / hover", "--ambar-radio-error-line-color", "--ambar-color-hover"],
  ["radio dot / checked fill", "--ambar-radio-dot-color", "--ambar-radio-checked-bg"],
  ["radio dot / checked hover", "--ambar-radio-dot-color", "--ambar-radio-checked-bg-hover"],
  ["switch thumb / track", "--ambar-switch-thumb-bg", "--ambar-switch-bg"],
  ["switch thumb / track hover", "--ambar-switch-thumb-bg", "--ambar-switch-bg-hover"],
  ["switch thumb checked / track", "--ambar-switch-thumb-checked-bg", "--ambar-switch-checked-bg"],
  ["switch thumb checked / hover", "--ambar-switch-thumb-checked-bg", "--ambar-switch-checked-bg-hover"],
  // Disabled switch track and thumb are muted on purpose and contrast-exempt.
  ["switch icon thumb / track", "--ambar-switch-icon-thumb-bg", "--ambar-switch-icon-bg"],
  ["switch icon thumb / hover", "--ambar-switch-icon-thumb-bg", "--ambar-switch-icon-bg-hover"],
  ["switch icon active / thumb", "--ambar-switch-icon-active-color", "--ambar-switch-icon-thumb-bg"],
  ["switch icon / track", "--ambar-switch-icon-color", "--ambar-switch-icon-bg"],
  ["switch error line / bg", "--ambar-switch-error-line-color", "--ambar-color-bg"],
  ["switch error line / surface", "--ambar-switch-error-line-color", "--ambar-color-surface"],
  ["switch error line / muted", "--ambar-switch-error-line-color", "--ambar-color-muted"],
  ["switch error line / hover", "--ambar-switch-error-line-color", "--ambar-color-hover"],
  ["card selected border / card bg", "--ambar-card-selected-border-color", "--ambar-card-bg"],
  ["card selected border / surface", "--ambar-card-selected-border-color", "--ambar-color-surface"],
  ["card selected border / raised", "--ambar-card-selected-border-color", "--ambar-color-surface-raised"],
  ["card selected badge mark / badge bg", "--ambar-card-selected-marker-mark-color", "--ambar-card-selected-marker-bg"],
  ["input line / input fill", "--ambar-input-border-color", "--ambar-input-bg"],
  ["input group focus / input fill", "--ambar-input-focus-ring-color", "--ambar-input-bg"],
  ["progress fill / track", "--ambar-progress-fill", "--ambar-progress-track"],
  ["badge success icon / badge", "--ambar-badge-success-color", "--ambar-badge-bg"],
  ["badge danger icon / badge", "--ambar-badge-danger-color", "--ambar-badge-bg"],
  ["alert neutral icon / alert", "--ambar-alert-icon-color", "--ambar-alert-bg"],
  ["alert success icon / alert", "--ambar-alert-success-color", "--ambar-alert-bg"],
  ["alert danger icon / alert", "--ambar-alert-danger-color", "--ambar-alert-bg"],
  ["empty icon / empty icon bg", "--ambar-empty-icon-color", "--ambar-empty-icon-bg"],
  ["toast success icon / toast", "--ambar-toast-success-color", "--ambar-toast-bg"],
  ["toast danger icon / toast", "--ambar-toast-danger-color", "--ambar-toast-bg"],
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
  ["checkbox focus / checked fill", "--ambar-checkbox-focus-ring-color-on-primary", "--ambar-checkbox-checked-bg"],
  ["textarea focus / bg", "--ambar-textarea-focus-ring-color", "--ambar-color-bg"],
  ["textarea focus / surface", "--ambar-textarea-focus-ring-color", "--ambar-color-surface"],
  ["textarea focus / raised", "--ambar-textarea-focus-ring-color", "--ambar-color-surface-raised"],
  ["textarea focus / fill", "--ambar-textarea-focus-ring-color", "--ambar-textarea-bg"],
  ["radio focus / bg", "--ambar-radio-focus-ring-color", "--ambar-color-bg"],
  ["radio focus / surface", "--ambar-radio-focus-ring-color", "--ambar-color-surface"],
  ["radio focus / raised", "--ambar-radio-focus-ring-color", "--ambar-color-surface-raised"],
  ["radio focus / checked fill", "--ambar-radio-focus-ring-color-on-primary", "--ambar-radio-checked-bg"],
  ["radio focus / checked hover", "--ambar-radio-focus-ring-color-on-primary", "--ambar-radio-checked-bg-hover"],
  ["switch focus / bg", "--ambar-switch-focus-ring-color", "--ambar-color-bg"],
  ["switch focus / surface", "--ambar-switch-focus-ring-color", "--ambar-color-surface"],
  ["switch focus / raised", "--ambar-switch-focus-ring-color", "--ambar-color-surface-raised"],
  ["switch focus / track", "--ambar-switch-focus-ring-color", "--ambar-switch-bg"],
  ["switch focus / icon track", "--ambar-switch-focus-ring-color", "--ambar-switch-icon-bg"],
  ["switch focus / checked fill", "--ambar-switch-focus-ring-color-on-primary", "--ambar-switch-checked-bg"],
  ["switch focus / checked hover", "--ambar-switch-focus-ring-color-on-primary", "--ambar-switch-checked-bg-hover"],
  ["card focus / bg", "--ambar-card-focus-ring-color", "--ambar-color-bg"],
  ["card focus / surface", "--ambar-card-focus-ring-color", "--ambar-color-surface"],
  ["card focus / raised", "--ambar-card-focus-ring-color", "--ambar-color-surface-raised"],
  ["focus ring / hover", "--ambar-focus-ring-color", "--ambar-color-hover"],
  ["focus ring / surface hover", "--ambar-focus-ring-color", "--ambar-color-surface-hover"],
  ["focus ring / field hover", "--ambar-focus-ring-color", "--ambar-color-field-hover"],
  ["focus on primary / primary fill", "--ambar-color-focus-on-primary", "--ambar-color-primary"],
  ["focus on primary / hover fill", "--ambar-color-focus-on-primary", "--ambar-color-primary-hover"],
  ["focus on primary / bg", "--ambar-color-focus-on-primary", "--ambar-color-bg"],
  ["focus on primary / surface", "--ambar-color-focus-on-primary", "--ambar-color-surface"],
  ["focus on primary / raised", "--ambar-color-focus-on-primary", "--ambar-color-surface-raised"],
  ["focus on primary / surface hover", "--ambar-color-focus-on-primary", "--ambar-color-surface-hover"],
  ["focus on primary / muted", "--ambar-color-focus-on-primary", "--ambar-color-muted"],
  ["button primary focus / fill", "--ambar-button-focus-ring-color-on-primary", "--ambar-button-primary-bg"],
  ["button primary focus / hover fill", "--ambar-button-focus-ring-color-on-primary", "--ambar-button-primary-bg-hover"],
  ["button secondary focus / fill", "--ambar-button-focus-ring-color", "--ambar-button-secondary-bg"],
  ["button danger focus / fill", "--ambar-button-focus-ring-color", "--ambar-button-danger-bg"],
  ["input focus / field fill", "--ambar-input-focus-ring-color", "--ambar-input-bg"],
  ["select focus / field fill", "--ambar-select-focus-ring-color", "--ambar-select-bg"],
  ["card focus / card fill", "--ambar-card-focus-ring-color", "--ambar-card-bg"],
];

const GROUPS = [
  { name: "text", min: 4.5, pairs: TEXT_PAIRS },
  { name: "border", min: 3, pairs: BORDER_PAIRS },
  { name: "focus", min: 3, pairs: FOCUS_PAIRS },
];
const SURFACES = ["bg", "surface", "surface-raised", "muted", "hover", "secondary", "field"];
const ALL_TOKENS = [
  ...new Set([
    ...GROUPS.flatMap((group) => group.pairs.flatMap(([, fg, bg]) => [fg, bg])),
    ...SURFACES.map((surface) => `--ambar-color-${surface}`),
    "--ambar-color-control-edge",
  ]),
];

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

for (const theme of THEMES) {
  test(`role binding / ${theme}: primary button background resolves to --ambar-amber-400`, async ({ page }) => {
    await page.goto(`/?theme=${theme}`);
    const colors = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
      document.body.append(probe);
      const read = (token) => {
        probe.style.color = `var(${token})`;
        return getComputedStyle(probe).color;
      };
      const result = {
        button: read("--ambar-button-primary-bg"),
        role: read("--ambar-color-primary"),
        amber: read("--ambar-amber-400"),
      };
      probe.remove();
      return result;
    });
    expect(colors.button).toBe(colors.amber);
    expect(colors.role).toBe(colors.amber);
  });
}

for (const theme of THEMES) {
  test(`prefers-contrast / ${theme}: control edge reaches 3:1 on every surface`, async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    await page.goto(`/?theme=${theme}`);
    const colors = await resolveColors(page, "body");
    const failures = [];
    for (const surface of SURFACES) {
      const value = ratio(colors["--ambar-color-control-edge"], colors[`--ambar-color-${surface}`]);
      if (value < 3) failures.push(`control edge / ${surface} = ${value.toFixed(2)}`);
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
}
