import { test, expect } from "@playwright/test";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readPackage() {
  return JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
}

test("manifest describes a dependency-free ESM CSS package with one file per component", () => {
  const pkg = readPackage();
  expect(pkg.name).toBe("@gemakit/ambar");
  expect(pkg.version).toBe("0.0.0");
  expect(pkg.type).toBe("module");
  expect(pkg.license).toBe("MIT");
  expect(pkg.author).toBe("Gemakit contributors");
  expect(pkg.dependencies ?? {}).toEqual({});
  expect(pkg.repository).toBeUndefined();
  expect(pkg.sideEffects).toEqual(["**/*.css"]);
  expect(Object.keys(pkg.devDependencies).sort()).toEqual(["@playwright/test", "vite"]);
  expect(Object.keys(pkg.exports).sort()).toEqual([
    "./button.css",
    "./card.css",
    "./checkbox.css",
    "./dialog.css",
    "./dialog.js",
    "./field.css",
    "./fonts.css",
    "./index.css",
    "./input.css",
    "./select.css",
    "./tokens.css",
    "./tooltip.css",
    "./tooltip.js",
  ]);
  expect(pkg.exports["./tooltip.js"]).toEqual({
    types: "./src/tooltip.d.ts",
    import: "./src/tooltip.js",
    default: "./src/tooltip.js",
  });
  expect(pkg.exports["./dialog.js"]).toEqual({
    types: "./src/dialog.d.ts",
    import: "./src/dialog.js",
    default: "./src/dialog.js",
  });
  for (const target of Object.values(pkg.exports)) {
    const paths = typeof target === "string" ? [target] : Object.values(target);
    for (const file of paths) {
      expect(existsSync(path.join(root, file)), file).toBe(true);
    }
  }
});

test("npm pack ships only publishable files", () => {
  const output = execSync("npm pack --dry-run --json", { cwd: root, encoding: "utf8" });
  const [report] = JSON.parse(output);
  const files = report.files.map((file) => file.path.split("\\").join("/")).sort();
  const expected = [
    "LICENSE",
    "THIRD_PARTY_NOTICES.md",
    "package.json",
    "src/button.css",
    "src/card.css",
    "src/checkbox.css",
    "src/dialog.css",
    "src/dialog.d.ts",
    "src/dialog.js",
    "src/field.css",
    "src/fonts.css",
    "src/fonts/OFL.txt",
    "src/fonts/poppins-latin-400-normal.woff2",
    "src/fonts/poppins-latin-500-normal.woff2",
    "src/fonts/poppins-latin-600-normal.woff2",
    "src/fonts/poppins-latin-ext-400-normal.woff2",
    "src/fonts/poppins-latin-ext-500-normal.woff2",
    "src/fonts/poppins-latin-ext-600-normal.woff2",
    "src/index.css",
    "src/input.css",
    "src/select.css",
    "src/tokens.css",
    "src/tooltip.css",
    "src/tooltip.d.ts",
    "src/tooltip.js",
  ].sort();
  expect(files).toEqual(expected);
  for (const forbidden of ["catalog/", "tests/", "scripts/", "playwright"]) {
    expect(files.some((file) => file.startsWith(forbidden)), forbidden).toBe(false);
  }
});
