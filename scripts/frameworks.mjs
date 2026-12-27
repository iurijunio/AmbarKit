// Packs the current source, installs the tarball in Angular, React and Vue apps, builds, serves and tests them.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frameworks = path.join(root, "tests", "frameworks");
const packDir = path.join(frameworks, ".pack");
const tarball = path.join(packDir, "ambar.tgz");
const apps = [
  { name: "angular", dir: path.join(frameworks, "angular"), typecheck: true },
  { name: "react", dir: path.join(frameworks, "react"), typecheck: true },
  { name: "vue", dir: path.join(frameworks, "vue"), typecheck: false },
];

// Angular 22 requires Node ^22.22.3 || ^24.15.0 || >=26; re-exec under a compatible Node when needed.
function nodeSupportsAngular(version) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!match) return false;
  const [major, minor, patch] = match.slice(1).map(Number);
  if (major === 22) return minor > 22 || (minor === 22 && patch >= 3);
  if (major === 24) return minor > 15 || (minor === 15 && patch >= 0);
  return major >= 26;
}

function nodeVersion(executable) {
  const result = spawnSync(executable, ["-v"], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
}

function sameExecutable(a, b) {
  const left = path.resolve(a);
  const right = path.resolve(b);
  return process.platform === "win32" ? left.toLowerCase() === right.toLowerCase() : left === right;
}

function findPathNode() {
  const names = process.platform === "win32" ? ["node.exe", "node"] : ["node"];
  const seen = new Set();
  for (const raw of (process.env.PATH ?? "").split(path.delimiter)) {
    const dir = raw.replace(/^"|"$/g, "");
    if (!dir) continue;
    for (const name of names) {
      const candidate = path.join(dir, name);
      const key = process.platform === "win32" ? candidate.toLowerCase() : candidate;
      if (seen.has(key) || sameExecutable(candidate, process.execPath)) continue;
      seen.add(key);
      if (!existsSync(candidate)) continue;
      const version = nodeVersion(candidate);
      if (version && nodeSupportsAngular(version)) return candidate;
    }
  }
  return null;
}

const requiredNode = "^22.22.3 || ^24.15.0 || >=26";
const currentNodeSupported = nodeSupportsAngular(process.versions.node);
if (!currentNodeSupported) {
  const compatible = findPathNode();
  if (!compatible) {
    console.error(
      `[frameworks] Angular 22 needs Node ${requiredNode}; current is v${process.versions.node}. Put a compatible node on PATH.`,
    );
    process.exit(1);
  }
  const result = spawnSync(compatible, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], {
    stdio: "inherit",
    env: { ...process.env, PATH: `${path.dirname(compatible)}${path.delimiter}${process.env.PATH}` },
  });
  process.exit(result.status ?? 1);
}

const npmCli = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");

function cleanEnv(extra = {}) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) =>
        !/^npm_(config|package|lifecycle)_/i.test(key) &&
        !/^npm_(execpath|node_execpath)$/i.test(key) &&
        !/^(force_color|no_color)$/i.test(key),
    ),
  );
  return { ...env, CI: "1", NG_CLI_ANALYTICS: "false", ...extra };
}

function npm(args, cwd) {
  const options = { cwd, stdio: "inherit", env: cleanEnv() };
  const result = existsSync(npmCli)
    ? spawnSync(process.execPath, [npmCli, ...args], options)
    : spawnSync("npm", args, { ...options, shell: process.platform === "win32" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`npm ${args.join(" ")} failed in ${path.relative(root, cwd) || "."} (exit ${result.status})`);
  }
}

function integrityOf(file) {
  return `sha512-${createHash("sha512").update(readFileSync(file)).digest("base64")}`;
}

const originalLocks = new Map();

// Pin the lockfile to the freshly packed tarball so npm ci cannot reuse a cached older package.
function syncLock(app, integrity) {
  const lockPath = path.join(app.dir, "package-lock.json");
  if (!existsSync(lockPath)) throw new Error(`Missing lockfile: ${path.relative(root, lockPath)}`);
  const original = readFileSync(lockPath);
  const lock = JSON.parse(original.toString("utf8"));
  const entry = lock.packages?.["node_modules/@gemakit/ambar"];
  if (!entry) throw new Error(`Missing @gemakit/ambar in ${path.relative(root, lockPath)}`);
  entry.integrity = integrity;
  const next = `${JSON.stringify(lock, null, 2)}\n`;
  if (original.toString("utf8") !== next) {
    originalLocks.set(lockPath, original);
    writeFileSync(lockPath, next);
  }
}

function restoreLocks() {
  for (const [lockPath, original] of originalLocks) {
    if (!readFileSync(lockPath).equals(original)) writeFileSync(lockPath, original);
  }
  originalLocks.clear();
}

function listFiles(dir, base = dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listFiles(full, base, files);
    else files.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return files.sort();
}

function publishedSourceFiles() {
  const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const files = [];
  for (const entry of manifest.files) {
    if (!entry.startsWith("src/")) continue;
    const full = path.join(root, entry);
    if (statSync(full).isDirectory()) {
      for (const file of listFiles(full)) files.push(`${entry}/${file}`);
    } else {
      files.push(entry);
    }
  }
  return files.sort();
}

function verifyInstalled(app) {
  const installed = path.join(app.dir, "node_modules", "@gemakit", "ambar");
  const expected = publishedSourceFiles();
  const actual = listFiles(installed).filter((file) => file.startsWith("src/"));
  if (JSON.stringify(expected) !== JSON.stringify(actual)) {
    throw new Error(`${app.name}: installed package file list differs from current source`);
  }
  for (const file of expected) {
    const source = readFileSync(path.join(root, file));
    const packed = readFileSync(path.join(installed, file));
    if (!source.equals(packed)) throw new Error(`${app.name}: installed ${file} differs from current source`);
  }
}

let keepResults = false;

function removeGenerated() {
  for (const app of apps) {
    rmSync(path.join(app.dir, "dist"), { recursive: true, force: true });
    rmSync(path.join(app.dir, ".angular"), { recursive: true, force: true });
  }
  rmSync(packDir, { recursive: true, force: true });
  if (!keepResults) rmSync(path.join(frameworks, "test-results"), { recursive: true, force: true });
}

async function main() {
  removeGenerated();
  mkdirSync(packDir, { recursive: true });
  console.log("[frameworks] pack current source");
  npm(["pack", "--pack-destination", packDir, "--silent"], root);
  const packed = readdirSync(packDir).filter((name) => name.endsWith(".tgz"));
  if (packed.length !== 1) throw new Error(`Expected one tarball, found ${packed.join(", ") || "none"}`);
  if (packed[0] !== "ambar.tgz") renameSync(path.join(packDir, packed[0]), tarball);
  const integrity = integrityOf(tarball);
  console.log(`[frameworks] tarball ${integrity.slice(0, 26)}...`);

  for (const app of apps) {
    console.log(`[frameworks] ${app.name}: install tarball`);
    syncLock(app, integrity);
    npm(["ci", "--no-audit", "--no-fund"], app.dir);
    verifyInstalled(app);
    if (app.typecheck) {
      console.log(`[frameworks] ${app.name}: type-check`);
      npm(["run", "typecheck"], app.dir);
    }
    console.log(`[frameworks] ${app.name}: build`);
    npm(["run", "build"], app.dir);
  }

  console.log("[frameworks] playwright shared spec");
  const cli = path.join(root, "node_modules", "@playwright", "test", "cli.js");
  const result = spawnSync(process.execPath, [cli, "test", "--config", path.join(frameworks, "playwright.config.js")], {
    cwd: root,
    stdio: "inherit",
    env: cleanEnv(),
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    keepResults = true;
    throw new Error(`Playwright failed with exit ${result.status ?? result.signal}`);
  }
}

let cleaned = false;
function cleanup() {
  if (cleaned) return;
  cleaned = true;
  restoreLocks();
  removeGenerated();
}

process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});
process.on("SIGTERM", () => {
  cleanup();
  process.exit(143);
});

try {
  await main();
  console.log("[frameworks] passed");
} catch (error) {
  console.error(`[frameworks] ${error.message}`);
  process.exitCode = 1;
} finally {
  cleanup();
}
