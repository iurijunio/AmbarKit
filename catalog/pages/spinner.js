import { tokenTable } from "../tokens.js";
import { icon } from "../icon.js";
import saveIcon from "lucide-static/icons/save.svg?raw";

export default {
  group: "Feedback",
  order: 160,
  title: "Spinner",
  summary: "A currentColor ring with a moving arc, sized for buttons and standalone loading states.",
  content: `
    <pre class="snippet" data-label="Spinner import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/spinner.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>The loading Button keeps the same width as the leading-icon Button; standalone uses a status text.</p></header>
      <div class="preview-stage">
        <button class="ambar-button" type="button" aria-busy="true"><span class="ambar-spinner" aria-hidden="true"></span>Saving</button>
        <button class="ambar-button" type="button">${icon(saveIcon)}Saving</button>
        <span class="ambar-spinner" role="status">Loading…</span>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Spinner sizes use sm, md and lg; the ring inherits button text colour.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-spinner-sizes">
          <h3 class="state-group__title" id="state-spinner-sizes">Sizes</h3>
          <div class="state-samples">
            <div class="demo"><span class="ambar-spinner" data-size="sm" role="status">Loading</span><span class="state">sm</span></div>
            <div class="demo"><span class="ambar-spinner" role="status">Loading</span><span class="state">md</span></div>
            <div class="demo"><span class="ambar-spinner" data-size="lg" role="status">Loading</span><span class="state">lg</span></div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-spinner-buttons">
          <h3 class="state-group__title" id="state-spinner-buttons">Buttons</h3>
          <div class="state-samples">
            <div class="demo"><button class="ambar-button" type="button" aria-busy="true"><span class="ambar-spinner" aria-hidden="true"></span>Saving</button><span class="state">Primary</span></div>
            <div class="demo"><button class="ambar-button" type="button" data-variant="secondary" aria-busy="true"><span class="ambar-spinner" aria-hidden="true"></span>Saving</button><span class="state">Secondary</span></div>
            <div class="demo"><button class="ambar-button" type="button" data-variant="ghost" aria-busy="true"><span class="ambar-spinner" aria-hidden="true"></span>Saving</button><span class="state">Ghost</span></div>
            <div class="demo"><button class="ambar-button" type="button" data-variant="danger" aria-busy="true"><span class="ambar-spinner" aria-hidden="true"></span>Saving</button><span class="state">Danger</span></div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Use aria-hidden inside labelled buttons and role="status" with text when standalone.</p></header>
      <pre class="snippet" data-label="Spinner HTML example"><code>&lt;button class="ambar-button" type="button" aria-busy="true"&gt;
  &lt;span class="ambar-spinner" aria-hidden="true"&gt;&lt;/span&gt;
  Saving
&lt;/button&gt;
&lt;span class="ambar-spinner" role="status"&gt;Loading…&lt;/span&gt;
&lt;span class="ambar-spinner" data-size="lg" role="status"&gt;Loading…&lt;/span&gt;</code></pre>
    </section>

    ${tokenTable("spinner")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Inside a Button that already has text, mark the spinner <code>aria-hidden="true"</code> and set <code>aria-busy="true"</code> on the Button. <code>aria-busy</code> does not block a second click, so disable the Button or guard against a double submit.</li>
        <li>Standalone spinners use <code>role="status"</code> and carry visible loading text so screen readers announce it.</li>
        <li>The ring uses <code>currentColor</code>, so it follows the label colour on primary, neutral and danger buttons.</li>
        <li>Under <code>prefers-reduced-motion</code> the rotation stops and the static arc stays visible.</li>
      </ul>
    </section>`,
};
