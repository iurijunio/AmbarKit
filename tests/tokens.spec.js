import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
expect(componentNames).toEqual(["alert", "badge", "button", "card", "checkbox", "dialog", "empty", "field", "input", "progress", "radio", "select", "skeleton", "spinner", "switch", "textarea", "toast", "tooltip"]);
const componentFiles = componentNames.map((name) => `src/components/${name}/${name}.css`);
const tokensCss = stripComments(read("src/foundations/tokens.css"));
const componentCss = Object.fromEntries(componentNames.map((name, index) => [name, stripComments(read(componentFiles[index]))]));
const declarationsIn = (css) => [...css.matchAll(/(^|[\s;{])(--ambar-[a-z0-9-]+)\s*:/gim)].map((match) => match[2]);
const declarations = Object.fromEntries(componentNames.map((name) => [name, declarationsIn(componentCss[name])]));
const isComponentToken = (token) => componentNames.some((name) => token.startsWith(`--ambar-${name}-`));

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

test("component CSS reads only its declared component tokens, and every component token is used", () => {
  const declared = new Set(declarationsIn(tokensCss));
  expect([...declared].filter(isComponentToken), "tokens.css must not declare component tokens").toEqual([]);
  for (const name of componentNames) {
    declared.add(...declarations[name]);
  }
  const used = new Set();
  const problems = [];

  for (const [index, name] of componentNames.entries()) {
    const file = componentFiles[index];
    const css = componentCss[name];
    expect(css.trim(), file).not.toBe("");
    const ownPrefix = `--ambar-${name}-`;
    for (const token of declarations[name]) {
      if (!token.startsWith(ownPrefix)) problems.push(`${file}: declares ${token}, not ${ownPrefix}*`);
    }
    const tokenBlock = css.match(/:root,\s*\[data-theme\]\s*\{([\s\S]*?)\n  \}/);
    expect(tokenBlock, `${file} must declare tokens under :root, [data-theme]`).not.toBeNull();
    expect(declarationsIn(tokenBlock[1]), `${file} tokens belong in its :root, [data-theme] block`).toEqual(declarations[name]);
    const rulesCss = css.replace(tokenBlock[0], "");
    for (const match of rulesCss.matchAll(/var\((--ambar-[a-z0-9-]+)\s*[,)]/g)) {
      used.add(match[1]);
      if (!isComponentToken(match[1])) problems.push(`${file}: ${match[1]} is not a component token`);
      if (!match[1].startsWith(ownPrefix)) problems.push(`${file}: ${match[1]} is not its own component token`);
      if (!declarations[name].includes(match[1])) problems.push(`${file}: ${match[1]} is not declared in its file`);
    }
    const rawColors = css.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi) ?? [];
    expect(rawColors, `${file} uses raw color literals`).toEqual([]);
    const layerWrapped = css.trim().startsWith("@layer ambar {") && css.trim().endsWith("}");
    expect(layerWrapped, `${file} must wrap rules in @layer ambar`).toBe(true);
  }
  expect(problems).toEqual([]);

  const unused = [...declared].filter((name) => isComponentToken(name) && !used.has(name));
  expect(unused, "component tokens without a planned use").toEqual([]);

  for (const name of componentNames) {
    expect(declarations[name].some((token) => token.startsWith(`--ambar-${name}-`)), name).toBe(true);
  }
});

test("index.css aggregates tokens and every component file, without fonts", () => {
  const index = stripComments(read("src/index.css"));
  for (const file of [
    "./foundations/tokens.css",
    ...componentNames.map((name) => `./components/${name}/${name}.css`),
  ]) {
    expect(index).toContain(`@import "${file}";`);
  }
  expect(index).not.toMatch(/fonts/i);
  expect(read("src/index.css")).toMatch(/fonts/i);
});

test("component tokens point at semantic roles or component aliases, never raw primitives", () => {
  const primitive = /^--ambar-(neutral|amber|red|green|alpha|shadow-none|font-sans|font-size|font-weight|line-height|tracking|space|radius-[0-9]|border-width-[0-9]|size-|opacity-|duration-|ease-|z-[0-9])/;
  const offenders = [];
  for (const name of componentNames) {
    for (const match of componentCss[name].matchAll(/(--ambar-[a-z0-9-]+)\s*:\s*([^;]+);/g)) {
      const [, token, value] = match;
      if (!token.startsWith(`--ambar-${name}-`)) continue;
      for (const ref of value.matchAll(/var\((--ambar-[a-z0-9-]+)\s*[,)]/g)) {
        if (primitive.test(ref[1])) offenders.push(`${token} -> ${ref[1]}`);
      }
    }
  }
  expect(offenders).toEqual([]);
});
