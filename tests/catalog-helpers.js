import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const read = (file) => readFileSync(path.join(root, file), "utf8");
export const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const titleCase = (value) => value.charAt(0).toUpperCase() + value.slice(1);
export const FOUNDATION_ROUTES = ["#/", "#/foundations/type", "#/foundations/color", "#/foundations/themes"];
export const COMPONENT_ROUTES = componentNames.map((name) => `#/components/${name}`);
export const ALL_ROUTES = [...FOUNDATION_ROUTES, ...COMPONENT_ROUTES];
export const TITLES = {
  "#/": "Overview",
  "#/foundations/type": "Type",
  "#/foundations/color": "Color",
  "#/foundations/themes": "Themes",
  ...Object.fromEntries(COMPONENT_ROUTES.map((hash) => [hash, titleCase(hash.split("/").pop())])),
  "#/components/empty": "Empty State",
};
export const STATE_COUNTS = {
  button: 23,
  input: 8,
  textarea: 5,
  field: 4,
  select: 5,
  checkbox: 7,
  radio: 9,
  switch: 12,
  card: 4,
  dialog: 2,
  tooltip: 3,
  spinner: 7,
  skeleton: 5,
  progress: 4,
  badge: 6,
  alert: 5,
  toast: 4,
  empty: 3,
};
export const CATALOG_PAGES = readdirSync(path.join(root, "catalog/pages"))
  .filter((file) => file.endsWith(".js"))
  .map((file) => file.replace(/\.js$/, ""))
  .sort();
