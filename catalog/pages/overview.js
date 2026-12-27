export default {
  group: "Overview",
  order: 0,
  title: "Overview",
  summary:
    "Ambar is a flat UI kit built from semantic CSS tokens: soft fills, tight spacing, small radii and fifteen native-first components.",
  content: ({ pages }) => {
    const foundations = pages.filter((page) => page.group === "Foundations");
    const groups = ["Controls", "Surfaces", "Feedback"];
    const components = pages.filter((page) => groups.includes(page.group));
    const directory = groups
      .map((group) => {
        const items = components.filter((page) => page.group === group);
        if (items.length === 0) return "";
        return `<div class="directory-group"><h3 class="directory-heading">${group}</h3><div class="directory-grid">${items
          .map(
            (page) =>
              `<a class="directory-card" href="#${page.route}"><span class="directory-title">${page.title}</span><span class="directory-summary">${page.summary}</span></a>`,
          )
          .join("")}</div></div>`;
      })
      .join("");

    return `
      <div class="overview-grid">
        <section class="page-section" aria-labelledby="install-title">
          <header class="section-head"><h2 id="install-title">Install locally</h2><p>The package is not published on npm yet. Install it from a local checkout or a packed tarball.</p></header>
          <pre class="snippet" data-label="Local install command"><code>npm install ./path/to/AmbarKit</code></pre>
          <pre class="snippet" data-label="Import CSS"><code>import "@gemakit/ambar/index.css";
import "@gemakit/ambar/fonts.css"; // optional Poppins</code></pre>
        </section>

        <section class="page-section" aria-labelledby="layers-title">
          <header class="section-head"><h2 id="layers-title">Three token layers</h2><p>Every visual decision travels from a primitive scale to a purpose and then to a component token.</p></header>
          <ol class="layer-list">
            <li data-token-layer><strong>1. Primitives</strong> raw neutral, colour, type, space, radius, border and motion scales.</li>
            <li data-token-layer><strong>2. Semantic roles</strong> purpose names for background, surface, field, control, text, primary, focus, danger and success.</li>
            <li data-token-layer><strong>3. Component tokens</strong> per-component aliases declared at the top of each component CSS file.</li>
          </ol>
          <p class="section-note">Foundations: ${foundations
            .map((page) => `<a href="#${page.route}">${page.title}</a>`)
            .join(" · ")}</p>
        </section>
      </div>

      <section class="page-section" aria-labelledby="icons-title">
        <header class="section-head"><h2 id="icons-title">Icons</h2><p>The published package ships the <code>.ambar-icon</code> contract and a few inline SVG paths in <code>toast.js</code>, not icon files. Any inline SVG with that class uses 16 px in sm and md controls and 20 px in lg. It keeps its stroke width, inherits colour and ignores pointer events.</p></header>
        <pre class="snippet" data-label="Icon package install"><code>npm install @lucide/angular
npm install lucide-react
npm install @lucide/vue</code></pre>
        <p class="section-note">Mark decorative icons <code>aria-hidden="true"</code> and give icon-only controls an <code>aria-label</code>. Toast embeds the circle-check, circle-alert and x paths; the catalog imports single Lucide SVG files for its demos.</p>
      </section>

      <section class="page-section" aria-labelledby="directory-title">
        <header class="section-head"><h2 id="directory-title">Component directory</h2><p>Each component ships as its own CSS file and has a live preview, states, HTML and computed token values.</p></header>
        <div class="directory">${directory}</div>
      </section>`;
  },
};
