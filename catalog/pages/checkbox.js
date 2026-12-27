import { tokenTable } from "../tokens.js";

export default {
  group: "Controls",
  order: 80,
  title: "Checkbox",
  summary: "Native checkbox input with a drawn box, including checked, indeterminate, invalid and disabled states.",
  content: `
    <pre class="snippet" data-label="Checkbox import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/checkbox.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Click the label or press Space while the hidden native input has focus.</p></header>
      <div class="preview-stage">
        <label class="ambar-checkbox">
          <input class="ambar-checkbox__input" type="checkbox" name="live-newsletter">
          <span class="ambar-checkbox__box" aria-hidden="true"></span>
          <span class="ambar-checkbox__label">Email notifications</span>
        </label>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p><code>data-indeterminate</code> sets the native <code>indeterminate</code> property after render.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-checkbox-group">
          <h3 class="state-group__title" id="state-checkbox-group">Checkbox</h3>
          <div class="state-samples">
            <div class="demo">
              <label class="ambar-checkbox">
                <input class="ambar-checkbox__input" type="checkbox" name="notifications">
                <span class="ambar-checkbox__box" aria-hidden="true"></span>
                <span class="ambar-checkbox__label">Email notifications</span>
              </label>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <label class="ambar-checkbox">
                <input class="ambar-checkbox__input" type="checkbox" name="digest" checked>
                <span class="ambar-checkbox__box" aria-hidden="true"></span>
                <span class="ambar-checkbox__label">Weekly digest</span>
              </label>
              <span class="state">Checked</span>
            </div>
            <div class="demo">
              <label class="ambar-checkbox">
                <input class="ambar-checkbox__input" type="checkbox" name="beta" data-indeterminate>
                <span class="ambar-checkbox__box" aria-hidden="true"></span>
                <span class="ambar-checkbox__label">Beta features</span>
              </label>
              <span class="state">Indeterminate</span>
            </div>
            <div class="demo">
              <label class="ambar-checkbox" data-hover>
                <input class="ambar-checkbox__input" type="checkbox" name="updates">
                <span class="ambar-checkbox__box" aria-hidden="true"></span>
                <span class="ambar-checkbox__label">Product updates</span>
              </label>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <label class="ambar-checkbox" data-focus>
                <input class="ambar-checkbox__input" type="checkbox" name="security">
                <span class="ambar-checkbox__box" aria-hidden="true"></span>
                <span class="ambar-checkbox__label">Security alerts</span>
              </label>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <label class="ambar-checkbox">
                <input class="ambar-checkbox__input" type="checkbox" name="archive" disabled>
                <span class="ambar-checkbox__box" aria-hidden="true"></span>
                <span class="ambar-checkbox__label">Auto-archive</span>
              </label>
              <span class="state">Disabled</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-checkbox">
                  <input class="ambar-checkbox__input" type="checkbox" name="terms" aria-invalid="true" aria-describedby="cb-terms-error">
                  <span class="ambar-checkbox__box" aria-hidden="true"></span>
                  <span class="ambar-checkbox__label">Accept the terms</span>
                </label>
                <p class="ambar-field__error" id="cb-terms-error">You must accept the terms to continue.</p>
              </div>
              <span class="state">Error</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>The native input stays in the label even though it is visually hidden.</p></header>
      <pre class="snippet" data-label="Checkbox HTML example"><code>&lt;label class="ambar-checkbox"&gt;
  &lt;input class="ambar-checkbox__input" type="checkbox" name="digest" checked&gt;
  &lt;span class="ambar-checkbox__box" aria-hidden="true"&gt;&lt;/span&gt;
  &lt;span class="ambar-checkbox__label"&gt;Weekly digest&lt;/span&gt;
&lt;/label&gt;
&lt;!-- mixed: set input.indeterminate = true in JS --&gt;</code></pre>
    </section>

    ${tokenTable("checkbox")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Keep the native checkbox input in the DOM so keyboard toggling, form submission and screen readers keep working.</li>
        <li>Wrap the input, drawn box and label in one <code>&lt;label&gt;</code> so clicking the text toggles the control.</li>
        <li>Set <code>input.indeterminate = true</code> in JavaScript; there is no HTML attribute for the mixed state.</li>
        <li>Use <code>aria-invalid</code> on the input and connect the error paragraph with <code>aria-describedby</code>.</li>
        <li>The box uses a solid fill and a drawn check mark as well as color, and the label remains visible for context.</li>
      </ul>
    </section>`,
};
