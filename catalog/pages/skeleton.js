import { tokenTable } from "../tokens.js";

export default {
  group: "Feedback",
  order: 170,
  title: "Skeleton",
  summary: "Neutral text, block and circle placeholders with a quiet pulse; a card skeleton matches the loaded card.",
  content: `
    <pre class="snippet" data-label="Skeleton import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/card.css";
import "@gemakit/ambar/skeleton.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>A loading row with a circle and two text lines; a sibling status announces loading.</p></header>
      <div class="preview-stage">
        <div aria-busy="true" style="display:flex;align-items:center;gap:var(--ambar-spacing-md);width:100%;max-width:var(--ambar-size-448)">
          <span class="ambar-skeleton" data-shape="circle" aria-hidden="true"></span>
          <span style="display:flex;flex-direction:column;gap:var(--ambar-spacing-xs);flex:1;min-width:0" aria-hidden="true">
            <span class="ambar-skeleton" data-shape="text" aria-hidden="true"></span>
            <span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:58%"></span>
          </span>
        </div>
        <span class="ambar-skeleton__status" role="status">Loading profile…</span>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Shapes are decorative; the sibling status announces loading outside the busy container.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-skeleton-shapes">
          <h3 class="state-group__title" id="state-skeleton-shapes">Shapes</h3>
          <div class="state-samples">
            <div class="demo" style="width:110px"><span class="ambar-skeleton" data-shape="text" aria-hidden="true"></span><span class="state">Text</span></div>
            <div class="demo" style="width:110px"><span class="ambar-skeleton" data-shape="block" aria-hidden="true"></span><span class="state">Block</span></div>
            <div class="demo" style="width:110px"><span class="ambar-skeleton" data-shape="circle" aria-hidden="true"></span><span class="state">Circle</span></div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-skeleton-card">
          <h3 class="state-group__title" id="state-skeleton-card">Card</h3>
          <div class="state-samples">
            <div class="demo" style="width:100%;max-width:var(--ambar-size-448)">
              <article class="ambar-card" aria-busy="true" style="width:100%;min-height:160px">
                <div class="ambar-card__header"><span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:45%;height:25px"></span></div>
                <span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:92%;height:20px"></span>
                <span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:64%;height:17px"></span>
              </article>
              <span class="ambar-skeleton__status" role="status">Loading workspace…</span>
              <span class="state">Loading</span>
            </div>
            <div class="demo" style="width:100%;max-width:var(--ambar-size-448)">
              <article class="ambar-card" style="width:100%;min-height:160px">
                <div class="ambar-card__header"><h3 class="ambar-card__title">Workspace settings</h3></div>
                <p class="ambar-card__body">Update name, billing and access.</p>
                <p class="ambar-card__meta">Signed in as Mara · Owner</p>
              </article>
              <span class="state">Loaded</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Busy card container, sibling status and aria-hidden shapes.</p></header>
      <pre class="snippet" data-label="Skeleton HTML example"><code>&lt;article class="ambar-card" aria-busy="true" style="width:100%;min-height:160px"&gt;
  &lt;div class="ambar-card__header"&gt;
    &lt;span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:45%;height:25px"&gt;&lt;/span&gt;
  &lt;/div&gt;
  &lt;span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:92%;height:20px"&gt;&lt;/span&gt;
  &lt;span class="ambar-skeleton" data-shape="text" aria-hidden="true" style="width:64%;height:17px"&gt;&lt;/span&gt;
&lt;/article&gt;
&lt;span class="ambar-skeleton__status" role="status"&gt;Loading workspace…&lt;/span&gt;</code></pre>
    </section>

    ${tokenTable("skeleton")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Mark every shape <code>aria-hidden="true"</code> and give the loading container <code>aria-busy="true"</code>.</li>
        <li>Put <code>.ambar-skeleton__status</code> with <code>role="status"</code> outside the busy container, as its sibling, so assistive technology announces the loading text.</li>
        <li>Pick <code>data-shape="text"</code>, <code>block</code> or <code>circle</code> and match the loaded layout to avoid shift.</li>
        <li>The pulse animates opacity only and stops with <code>prefers-reduced-motion</code>; the shapes are deliberately faint and decorative, and the status text carries the meaning.</li>
      </ul>
    </section>`,
};
