import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const vite = path.join(root, "node_modules", "vite", "bin", "vite.js");

function preview(app, port, args = []) {
  const flags = [...args, "--host", "127.0.0.1", "--port", String(port), "--strictPort"].join(" ");
  return {
    command: `${JSON.stringify(process.execPath)} ${JSON.stringify(vite)} preview ${flags}`,
    cwd: path.join(here, app),
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
    timeout: 60000,
  };
}

export default defineConfig({
  testDir: ".",
  testMatch: "framework.spec.js",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: true,
  reporter: "list",
  use: {
    headless: true,
    trace: "off",
  },
  projects: [
    { name: "angular", use: { baseURL: "http://127.0.0.1:4341" } },
    { name: "react", use: { baseURL: "http://127.0.0.1:4342" } },
    { name: "vue", use: { baseURL: "http://127.0.0.1:4343" } },
  ],
  webServer: [
    preview("angular", 4341, ["--outDir", "dist/app/browser"]),
    preview("react", 4342),
    preview("vue", 4343),
  ],
});
