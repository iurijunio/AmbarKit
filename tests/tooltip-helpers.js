import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const moduleUrl = (file) => `${encodeURI(`/@fs/${path.join(root, file).replace(/\\/g, "/")}`)}?v=${Date.now()}`;

export function fixture(id, text, position = "top:160px;left:120px;") {
  return `<div style="position:fixed;${position}z-index:3;">
    <button id="${id}" class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="${id}-tip">Trigger</button>
    <div class="ambar-tooltip" id="${id}-tip" role="tooltip" popover="hint">${text}</div>
  </div>`;
}

export async function openCatalog(page, theme = "dark") {
  await page.goto(`/?theme=${theme}#/components/tooltip`);
  await page.evaluate(() => document.fonts.ready);
}

export async function append(page, html) {
  await page.evaluate((markup) => {
    const host = document.createElement("div");
    host.id = "test-host";
    host.innerHTML = markup;
    document.body.append(host);
  }, html);
}

export function isOpen(page, selector) {
  return page.evaluate((target) => {
    const element = document.querySelector(target);
    return Boolean(element && (element.matches(":popover-open") || element.getAttribute("data-open") === "true"));
  }, selector);
}

export function parseRgb(value) {
  return value.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
}

export function luminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(fg, bg) {
  const a = luminance(parseRgb(fg));
  const b = luminance(parseRgb(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
