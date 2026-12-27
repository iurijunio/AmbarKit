import { test, expect } from "@playwright/test";
import { gzipSync } from "node:zlib";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const gzipSize = (text) => gzipSync(Buffer.from(text), { level: 9 }).length;
const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const BUDGETS = {
  "src/foundations/tokens.css": 3200,
  "src/foundations/fonts.css": 600,
  "src/index.css": 14300,
  "src/components/tooltip/tooltip.js": 4200,
  "src/components/dialog/dialog.js": 1700,
  "src/components/button/button.css": 1600,
  "src/components/card/card.css": 1400,
  "src/components/checkbox/checkbox.css": 1600,
  "src/components/switch/switch.css": 1800,
  "src/components/dialog/dialog.css": 900,
  "src/components/field/field.css": 600,
  "src/components/input/input.css": 1400,
  "src/components/textarea/textarea.css": 1000,
  "src/components/select/select.css": 1400,
  "src/components/radio/radio.css": 1600,
  "src/components/tooltip/tooltip.css": 1000,
  "src/components/spinner/spinner.css": 750,
  "src/components/skeleton/skeleton.css": 700,
  "src/components/progress/progress.css": 900,
  "src/components/badge/badge.css": 800,
  "src/components/alert/alert.css": 870,
  "src/components/toast/toast.css": 1450,
  "src/components/toast/toast.js": 3770,
  "src/components/empty/empty.css": 825,
};
const STATIC_FILES = [
  "src/foundations/tokens.css",
  "src/foundations/fonts.css",
  "src/index.css",
  "src/components/tooltip/tooltip.js",
  "src/components/dialog/dialog.js",
  "src/components/toast/toast.js",
];

function resolveCssImports(file, seen = new Set()) {
  if (seen.has(file)) throw new Error(`Circular CSS import: ${file}`);
  const css = read(file);
  return css.replace(/@import\s+["']([^"']+)["'];?/g, (_, specifier) => {
    if (!specifier.startsWith(".")) throw new Error(`${file}: unsupported import ${specifier}`);
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
    return resolveCssImports(resolved, new Set(seen).add(file));
  });
}

test("published CSS and JS stay within their gzip byte budgets", () => {
  expect(componentNames.length, "component directories").toBeGreaterThan(0);
  const entries = [
    ...componentNames.map((name) => ({ file: `src/components/${name}/${name}.css` })),
    ...STATIC_FILES.map((file) => ({ file })),
  ].map((entry) => ({
    ...entry,
    label: entry.file === "src/index.css" ? "src/index.css (imports resolved)" : entry.file,
    text: entry.file === "src/index.css" ? resolveCssImports(entry.file) : read(entry.file),
  }));
  const entryFiles = new Set(entries.map((entry) => entry.file));
  const budgetFiles = Object.keys(BUDGETS);
  expect(budgetFiles.filter((file) => !existsSync(path.join(root, file))), "budget files must exist").toEqual([]);
  expect(budgetFiles.filter((file) => !entryFiles.has(file)), "budgets without a measured entry").toEqual([]);
  const failures = [];
  for (const entry of entries) {
    const budget = BUDGETS[entry.file];
    if (budget === undefined) {
      failures.push(`${entry.label}: missing gzip budget`);
      continue;
    }
    const size = gzipSize(entry.text);
    if (size > budget) failures.push(`${entry.label}: gzip ${size} B exceeds budget ${budget} B`);
  }
  expect(failures).toEqual([]);
});
