import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

const tokensCss = stripComments(read("src/tokens.css"));
const componentFiles = [
  "src/button.css",
  "src/input.css",
  "src/field.css",
  "src/select.css",
  "src/checkbox.css",
  "src/card.css",
  "src/dialog.css",
  "src/tooltip.css",
];
const COMPONENT_TOKEN = /^--ambar-(button|input|field|select|checkbox|card|dialog|tooltip)-/;

test("tokens.css wraps every rule in @layer ambar and prefixes every token with --ambar-", () => {
  const trimmed = tokensCss.trim();
  expect(trimmed.startsWith("@layer ambar {")).toBe(true);
  expect(trimmed.endsWith("}")).toBe(true);
  let depth = 0;
  let closesEarly = false;
  for (let index = 0; index < trimmed.length; index += 1) {
    if (trimmed[index] === "{") depth += 1;
    if (trimmed[index] === "}") {
      depth -= 1;
      if (depth === 0 && index < trimmed.length - 1) closesEarly = true;
    }
  }
  expect(depth).toBe(0);
  expect(closesEarly).toBe(false);

  const declared = [...tokensCss.matchAll(/(^|[\s;{])(--[a-z0-9-]+)\s*:/gim)].map((match) => match[2]);
  expect(declared.length).toBeGreaterThan(0);
  expect(declared.filter((name) => !name.startsWith("--ambar-"))).toEqual([]);
});

test("component CSS reads only declared component tokens, and every component token is used", () => {
  const declared = new Set(
    [...tokensCss.matchAll(/(^|[\s;{])(--ambar-[a-z0-9-]+)\s*:/gim)].map((match) => match[2]),
  );
  const componentTokens = new Set([...declared].filter((name) => COMPONENT_TOKEN.test(name)));
  const used = new Set();
  const problems = [];

  for (const file of componentFiles) {
    const css = stripComments(read(file));
    expect(css.trim(), file).not.toBe("");
    for (const match of css.matchAll(/var\((--ambar-[a-z0-9-]+)\s*[,)]/g)) {
      used.add(match[1]);
      if (!COMPONENT_TOKEN.test(match[1])) problems.push(`${file}: ${match[1]} is not a component token`);
      if (!declared.has(match[1])) problems.push(`${file}: ${match[1]} is not declared in tokens.css`);
    }
    const rawColors = css.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi) ?? [];
    expect(rawColors, `${file} uses raw color literals`).toEqual([]);
    const layerWrapped = css.trim().startsWith("@layer ambar {") && css.trim().endsWith("}");
    expect(layerWrapped, `${file} must wrap rules in @layer ambar`).toBe(true);
  }
  expect(problems).toEqual([]);

  const unused = [...componentTokens].filter((name) => !used.has(name));
  expect(unused, "component tokens without a planned use").toEqual([]);

  for (const component of ["button", "input", "field", "select", "checkbox", "card", "dialog", "tooltip"]) {
    expect([...componentTokens].some((name) => name.startsWith(`--ambar-${component}-`)), component).toBe(true);
  }
});

test("index.css aggregates tokens and every component file, without fonts", () => {
  const index = stripComments(read("src/index.css"));
  for (const file of ["./tokens.css", "./button.css", "./input.css", "./field.css", "./select.css", "./checkbox.css", "./card.css", "./dialog.css", "./tooltip.css"]) {
    expect(index).toContain(`@import "${file}";`);
  }
  expect(index).not.toMatch(/fonts/i);
  expect(read("src/index.css")).toMatch(/fonts/i);
});

test("component tokens point at semantic roles or component aliases, never raw primitives", () => {
  const block = tokensCss.slice(tokensCss.indexOf("Component tokens"));
  const primitive = /^--ambar-(neutral|amber|red|green|alpha|shadow-none|font-sans|font-size|font-weight|line-height|tracking|space|radius-[0-9]|border-width-[0-9]|size-|opacity-|duration-|ease-|z-[0-9])/;
  const offenders = [];
  for (const match of block.matchAll(/(--ambar-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (!COMPONENT_TOKEN.test(name)) continue;
    for (const ref of value.matchAll(/var\((--ambar-[a-z0-9-]+)\s*[,)]/g)) {
      if (primitive.test(ref[1])) offenders.push(`${name} -> ${ref[1]}`);
    }
  }
  expect(offenders).toEqual([]);
});
