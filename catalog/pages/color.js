const SWATCHES = [
  ["Background", "--ambar-color-bg"],
  ["Surface", "--ambar-color-surface"],
  ["Raised", "--ambar-color-surface-raised"],
  ["Muted", "--ambar-color-muted"],
  ["Secondary", "--ambar-color-secondary"],
  ["Hover", "--ambar-color-hover"],
  ["Border", "--ambar-color-border"],
  ["Control border", "--ambar-color-border-control"],
  ["Text", "--ambar-color-text"],
  ["Muted text", "--ambar-color-muted-text"],
  ["Primary", "--ambar-color-primary"],
  ["Focus", "--ambar-color-focus"],
  ["Selection", "--ambar-color-selection"],
  ["Danger", "--ambar-color-danger"],
  ["Success", "--ambar-color-success"],
  ["Inverse surface", "--ambar-color-inverse-surface"],
];

export default {
  group: "Foundations",
  order: 20,
  title: "Color",
  summary: "Semantic color roles organised by purpose, with live computed values for the active theme.",
  content: `
    <section class="page-section" aria-labelledby="color-roles-title">
      <header class="section-head"><h2 id="color-roles-title">Color roles</h2><p>Roles name intent rather than a fixed hue: background, surface, border, text, primary, focus, danger and success. Values below resolve from the active theme; select text to preview the selection role.</p></header>
      <div class="swatches">${SWATCHES.map(
        ([label, token]) =>
          `<div class="swatch"><span class="swatch-chip" style="background: var(${token})"></span><span class="swatch-name">${label}</span><code class="swatch-value" data-color-token="${token}"></code></div>`,
      ).join("")}</div>
    </section>`,
};
