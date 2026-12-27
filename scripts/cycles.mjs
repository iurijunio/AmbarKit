// Fails on circular relative imports in the project's own JS and CSS (CSS @import).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  "dist-tests",
  "test-results",
  "playwright-report",
  "blob-report",
  "coverage",
]);
const EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".css"]);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), files);
    } else if (entry.isFile() && EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

function stripJsComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
}

function jsSpecifiers(source) {
  const clean = stripJsComments(source);
  const specs = [];
  const patterns = [
    /\b(?:import|export)\s+(?:[^;]*?\bfrom\s*)?["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of clean.matchAll(pattern)) specs.push(match[1]);
  }
  return specs;
}

function cssSpecifiers(source) {
  const clean = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const specs = [];
  const pattern = /@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^)\s;]+))/g;
  for (const match of clean.matchAll(pattern)) specs.push(match[1] ?? match[2] ?? match[3]);
  return specs;
}

function resolveRelative(fromFile, specifier) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return null;
  const base = path.resolve(path.dirname(fromFile), specifier.split(/[?#]/)[0]);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.mjs`,
    `${base}.cjs`,
    `${base}.css`,
    path.join(base, "index.js"),
    path.join(base, "index.mjs"),
    path.join(base, "index.cjs"),
  ];
  for (const candidate of candidates) {
    try {
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

function buildGraph(files) {
  const graph = new Map();
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const specs = file.endsWith(".css") ? cssSpecifiers(source) : jsSpecifiers(source);
    const edges = [];
    for (const spec of specs) {
      const target = resolveRelative(file, spec);
      if (target) edges.push(target);
    }
    graph.set(file, edges);
  }
  return graph;
}

function findCycle(graph) {
  const state = new Map();
  const stack = [];
  const visit = (node) => {
    state.set(node, 1);
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      if (state.get(next) === 1) return [...stack.slice(stack.indexOf(next)), next];
      if (!state.has(next)) {
        const cycle = visit(next);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  };
  for (const node of graph.keys()) {
    if (!state.has(node)) {
      const cycle = visit(node);
      if (cycle) return cycle;
    }
  }
  return null;
}

function selfCheck() {
  const cyclic = findCycle(new Map([["a", ["b"]], ["b", ["c"]], ["c", ["a"]]]));
  if (!cyclic || cyclic.join(">") !== "a>b>c>a") throw new Error("self-check failed: cycle not detected");
  if (findCycle(new Map([["a", ["b"]], ["b", []], ["c", ["a"]]])) !== null) {
    throw new Error("self-check failed: false positive");
  }
}

selfCheck();
const files = walk(ROOT);
const cycle = findCycle(buildGraph(files));
if (cycle) {
  const label = cycle.map((file) => path.relative(ROOT, file).split("\\").join("/")).join(" -> ");
  console.error(`cycle: ${label}`);
  process.exitCode = 1;
} else {
  console.log(`cycles: ok (${files.length} files)`);
}
