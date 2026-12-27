import tokensCss from "../src/foundations/tokens.css?raw";

const componentCss = import.meta.glob("../src/components/*/*.css", {
  eager: true,
  query: "?raw",
  import: "default",
});
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const declared = (css) =>
  [...strip(css).matchAll(/(^|[\s;{])(--ambar-[a-z0-9-]+)\s*:/gm)].map((match) => match[2]);
const components = Object.fromEntries(
  Object.entries(componentCss).map(([file, css]) => {
    const name = file.match(/\/([^/]+)\/[^/]+\.css$/)?.[1] ?? file;
    return [name, declared(css).filter((token) => token.startsWith(`--ambar-${name}-`))];
  }),
);
let probe;

function getProbe() {
  if (!probe) {
    probe = document.createElement("span");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
    document.body.append(probe);
  }
  return probe;
}

export function componentTokenNames(component) {
  return [...(components[component] ?? [])];
}

export function refreshValues(root = document) {
  const tokenCells = [...root.querySelectorAll("[data-token-value]")];
  if (tokenCells.length > 0) {
    const names = [...new Set(tokenCells.map((cell) => cell.dataset.tokenValue))];
    const values = {};
    for (const name of names) values[name] = getComputedStyle(getProbe()).getPropertyValue(name).trim();
    for (const cell of tokenCells) cell.textContent = values[cell.dataset.tokenValue] ?? "";
  }
  for (const cell of root.querySelectorAll("[data-color-token]")) {
    const element = getProbe();
    element.style.color = `var(${cell.dataset.colorToken})`;
    const color = getComputedStyle(element).color;
    const channels = color.match(/\d+(\.\d+)?/g);
    cell.textContent =
      channels && channels.length >= 3
        ? `#${channels.slice(0, 3).map((value) => Math.round(Number(value)).toString(16).padStart(2, "0")).join("")}`
        : color;
  }
}

export function tokenTable(component) {
  const rows = componentTokenNames(component)
    .map(
      (name) =>
        `<tr><th scope="row"><code>${name}</code></th><td><code data-token-value="${name}"></code></td></tr>`,
    )
    .join("");
  return `<section class="page-section" aria-labelledby="tokens-${component}">
      <header class="section-head"><h2 id="tokens-${component}">Component tokens</h2><p>Computed values from <code>src/components/${component}/${component}.css</code> in the active theme.</p></header>
      <div class="table-wrap" role="region" aria-label="${component} token values" tabindex="0"><table class="token-table"><thead><tr><th scope="col">Token</th><th scope="col">Computed value</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>`;
}
