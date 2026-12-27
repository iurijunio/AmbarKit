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
  expect(pkg.description).toContain("Ambar");
  expect(pkg.keywords).toEqual(expect.arrayContaining(["css", "ui-kit", "design-tokens"]));
  expect(pkg.repository).toEqual({ type: "git", url: "git+https://github.com/iurijunio/AmbarKit.git" });
  expect(pkg.homepage).toBe("https://github.com/iurijunio/AmbarKit#readme");
  expect(pkg.bugs).toEqual({ url: "https://github.com/iurijunio/AmbarKit/issues" });
  expect(pkg.publishConfig).toEqual({ access: "public" });
  expect(pkg.dependencies ?? {}).toEqual({});
  expect(pkg.files).toContain("README.md");
  expect(pkg.files).toContain("docs/components.md");
  expect(pkg.sideEffects).toEqual(["**/*.css"]);
  expect(Object.keys(pkg.devDependencies).sort()).toEqual(["@playwright/test", "axe-core", "lucide-static", "vite"]);
  expect(pkg.devDependencies["axe-core"]).toMatch(/^\d+\.\d+\.\d+$/);
  expect(pkg.devDependencies["lucide-static"]).toBe("1.96.0");
  expect(Object.keys(pkg.exports).sort()).toEqual([
    "./alert.css",
    "./badge.css",
    "./button.css",
    "./card.css",
    "./checkbox.css",
    "./dialog.css",
    "./dialog.js",
    "./empty.css",
    "./field.css",
    "./fonts.css",
    "./index.css",
    "./input.css",
    "./progress.css",
    "./radio.css",
    "./select.css",
    "./skeleton.css",
    "./spinner.css",
    "./switch.css",
    "./textarea.css",
    "./toast.css",
    "./toast.js",
    "./tokens.css",
    "./tooltip.css",
    "./tooltip.js",
  ]);
  expect(pkg.exports["./toast.js"]).toEqual({
    types: "./src/components/toast/toast.d.ts",
    import: "./src/components/toast/toast.js",
    default: "./src/components/toast/toast.js",
  });
  expect(pkg.exports["./tooltip.js"]).toEqual({
    types: "./src/components/tooltip/tooltip.d.ts",
    import: "./src/components/tooltip/tooltip.js",
    default: "./src/components/tooltip/tooltip.js",
  });
  expect(pkg.exports["./dialog.js"]).toEqual({
    types: "./src/components/dialog/dialog.d.ts",
    import: "./src/components/dialog/dialog.js",
    default: "./src/components/dialog/dialog.js",
  });
  for (const target of Object.values(pkg.exports)) {
    const paths = typeof target === "string" ? [target] : Object.values(target);
    for (const file of paths) {
      expect(existsSync(path.join(root, file)), file).toBe(true);
    }
  }
});

test("README and component reference examples reference real exports and component classes", () => {
  const sources = ["README.md", "docs/components.md"].map((file) => readFileSync(path.join(root, file), "utf8"));
  const combined = sources.join("\n");
  const pkg = readPackage();
  const specifiers = [...new Set([...combined.matchAll(/@gemakit\/ambar\/([a-z0-9-]+\.(?:css|js))/g)].map((match) => `./${match[1]}`))];
  expect(specifiers.sort()).toEqual(Object.keys(pkg.exports).sort());
  const classes = [...new Set([...combined.matchAll(/class="([^"]+)"/g)].flatMap((match) => match[1].split(/\s+/)))].filter((name) => name.startsWith("ambar-"));
  const sourceCss = ["src/index.css", ...Object.values(pkg.exports).flatMap((target) => (typeof target === "string" && target.endsWith(".css") ? [target] : []))]
    .map((file) => readFileSync(path.join(root, file), "utf8"))
    .join("\n");
  for (const name of classes) expect(sourceCss, name).toContain(`.${name}`);
});

test("npm pack ships only publishable files", () => {
  const output = execSync("npm pack --dry-run --json", { cwd: root, encoding: "utf8" });
  const [report] = JSON.parse(output);
  const files = report.files.map((file) => file.path.split("\\").join("/")).sort();
  const expected = [
    "LICENSE",
    "README.md",
    "THIRD_PARTY_NOTICES.md",
    "docs/components.md",
    "package.json",
    "src/components/alert/alert.css",
    "src/components/badge/badge.css",
    "src/components/button/button.css",
    "src/components/card/card.css",
    "src/components/checkbox/checkbox.css",
    "src/components/dialog/dialog.css",
    "src/components/dialog/dialog.d.ts",
    "src/components/dialog/dialog.js",
    "src/components/empty/empty.css",
    "src/components/field/field.css",
    "src/components/input/input.css",
    "src/components/progress/progress.css",
    "src/components/radio/radio.css",
    "src/components/select/select.css",
    "src/components/skeleton/skeleton.css",
    "src/components/spinner/spinner.css",
    "src/components/switch/switch.css",
    "src/components/textarea/textarea.css",
    "src/components/toast/toast.css",
    "src/components/toast/toast.d.ts",
    "src/components/toast/toast.js",
    "src/components/tooltip/tooltip.css",
    "src/components/tooltip/tooltip.d.ts",
    "src/components/tooltip/tooltip.js",
    "src/foundations/fonts.css",
    "src/foundations/fonts/OFL.txt",
    "src/foundations/fonts/poppins-latin-400-normal.woff2",
    "src/foundations/fonts/poppins-latin-500-normal.woff2",
    "src/foundations/fonts/poppins-latin-600-normal.woff2",
    "src/foundations/fonts/poppins-latin-ext-400-normal.woff2",
    "src/foundations/fonts/poppins-latin-ext-500-normal.woff2",
    "src/foundations/fonts/poppins-latin-ext-600-normal.woff2",
    "src/foundations/tokens.css",
    "src/index.css",
  ].sort();
  expect(files).toEqual(expected);
  for (const forbidden of ["catalog/", "tests/", "scripts/", "playwright", "lucide", "node_modules/"]) {
    expect(files.some((file) => file.toLowerCase().startsWith(forbidden) || file.toLowerCase().includes(`/${forbidden}`)), forbidden).toBe(false);
  }
  expect(files.some((file) => /\.svg$/i.test(file)), "no Lucide SVG files").toBe(false);
});
