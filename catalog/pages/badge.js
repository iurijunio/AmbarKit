import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import checkIcon from "lucide-static/icons/check.svg?raw";
import circleAlertIcon from "lucide-static/icons/circle-alert.svg?raw";

export default {
  group: "Feedback",
  order: 150,
  title: "Badge",
  summary: "Compact one-line status label with a neutral fill, optional icon and tabular numbers.",
  content: `
    <pre class="snippet" data-label="Badge import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/card.css";
import "@gemakit/ambar/badge.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Badges sit next to text, in a Card header and inside a Button.</p></header>
      <div class="preview-stage">
        <p style="margin:0">Release status: <span class="ambar-badge" data-variant="success">Ready</span></p>
        <article class="ambar-card" style="width:100%;max-width:var(--ambar-size-448)">
          <div class="ambar-card__header">
            <h3 class="ambar-card__title">Team</h3>
            <span class="ambar-badge" data-variant="success">${icon(checkIcon)}Active</span>
          </div>
          <p class="ambar-card__body">All services are responding normally.</p>
        </article>
        <button class="ambar-button" type="button" data-variant="secondary">Queue <span class="ambar-badge">12</span></button>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Neutral is the default; success and danger only tint the icon or dot, never the fill.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-badge-group">
          <h3 class="state-group__title" id="state-badge-group">Badge</h3>
          <div class="state-samples">
            <div class="demo"><span class="ambar-badge">Neutral</span><span class="state">Neutral</span></div>
            <div class="demo"><span class="ambar-badge" data-variant="success">Active</span><span class="state">Success</span></div>
            <div class="demo"><span class="ambar-badge" data-variant="danger">Failed</span><span class="state">Danger</span></div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-badge-icon-group">
          <h3 class="state-group__title" id="state-badge-icon-group">Icon</h3>
          <div class="state-samples">
            <div class="demo"><span class="ambar-badge" data-variant="success">${icon(checkIcon)}Active</span><span class="state">Check</span></div>
            <div class="demo"><span class="ambar-badge" data-variant="danger">${icon(circleAlertIcon)}Failed</span><span class="state">Alert</span></div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-badge-numeric-group">
          <h3 class="state-group__title" id="state-badge-numeric-group">Numeric</h3>
          <div class="state-samples">
            <div class="demo"><span class="ambar-badge">1,204</span><span class="state">Count</span></div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Use short status text; the optional icon is decorative.</p></header>
      <pre class="snippet" data-label="Badge HTML example"><code>&lt;span class="ambar-badge"&gt;Neutral&lt;/span&gt;
&lt;span class="ambar-badge" data-variant="success"&gt;
  ${iconCode(checkIcon)}
  Active
&lt;/span&gt;
&lt;span class="ambar-badge" data-variant="danger"&gt;Failed&lt;/span&gt;</code></pre>
    </section>

    ${tokenTable("badge")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Write the status in the badge text so meaning never depends only on colour.</li>
        <li>Mark optional icons <code>aria-hidden="true"</code>; a badge containing only an icon needs an <code>aria-label</code>.</li>
        <li>Neutral is the default; <code>data-variant="success"</code> or <code>danger</code> only tints the icon or dot.</li>
        <li>Numbers use tabular figures so counts keep a steady width in a row.</li>
      </ul>
    </section>`,
};
