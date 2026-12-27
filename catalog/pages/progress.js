import { tokenTable } from "../tokens.js";

export default {
  group: "Feedback",
  order: 150,
  title: "Progress",
  summary: "Native progress element with determinate value or indeterminate motion, amber fill and neutral track.",
  content: `
    <pre class="snippet" data-label="Progress import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/progress.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>A labelled determinate progress with an optional visible value.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-progress">Upload progress <span class="ambar-progress__value">64%</span></label>
          <progress class="ambar-progress" id="live-progress" max="100" value="64">64%</progress>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Value makes progress determinate; omitting value shows the indeterminate bar.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-progress-determinate">
          <h3 class="state-group__title" id="state-progress-determinate">Determinate</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="prog-empty">Upload progress <span class="ambar-progress__value">0%</span></label>
                <progress class="ambar-progress" id="prog-empty" max="100" value="0">0%</progress>
              </div>
              <span class="state">Empty</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="prog-partial">Upload progress <span class="ambar-progress__value">60%</span></label>
                <progress class="ambar-progress" id="prog-partial" max="100" value="60">60%</progress>
              </div>
              <span class="state">Partial</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="prog-full">Upload progress <span class="ambar-progress__value">100%</span></label>
                <progress class="ambar-progress" id="prog-full" max="100" value="100">100%</progress>
              </div>
              <span class="state">Complete</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-progress-indeterminate">
          <h3 class="state-group__title" id="state-progress-indeterminate">Indeterminate</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="prog-loading">Upload progress</label>
                <progress class="ambar-progress" id="prog-loading" aria-describedby="prog-loading-hint"></progress>
                <p class="ambar-field__hint" id="prog-loading-hint">No value attribute keeps the bar moving.</p>
              </div>
              <span class="state">No value</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Label the native element and omit value for indeterminate work.</p></header>
      <pre class="snippet" data-label="Progress HTML example"><code>&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="upload"&gt;Upload progress &lt;span class="ambar-progress__value"&gt;64%&lt;/span&gt;&lt;/label&gt;
  &lt;progress class="ambar-progress" id="upload" max="100" value="64"&gt;64%&lt;/progress&gt;
&lt;/div&gt;
&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="loading"&gt;Loading&lt;/label&gt;
  &lt;progress class="ambar-progress" id="loading"&gt;&lt;/progress&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("progress")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Link a normal <code>&lt;label for&gt;</code> to the progress element; keep fallback text between its tags.</li>
        <li>Set <code>max</code> and <code>value</code> for determinate work; omit <code>value</code> for indeterminate progress.</li>
        <li>The amber fill reaches at least 3:1 against the neutral track; optional values use tabular numbers.</li>
        <li>With <code>prefers-reduced-motion</code> the slide stops, and forced-colors maps track and fill to system colours.</li>
      </ul>
    </section>`,
};
