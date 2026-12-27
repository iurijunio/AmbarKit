import { tokenTable } from "../tokens.js";

export default {
  group: "Controls",
  order: 70,
  title: "Select",
  summary: "Native select with an optional base-select picker enhancement inside @supports.",
  content: `
    <pre class="snippet" data-label="Select import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/select.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Open the native picker and choose a role.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-role">Role</label>
          <select class="ambar-select" id="live-role" name="live-role">
            <option>Viewer</option>
            <option selected>Editor</option>
            <option>Admin</option>
            <option>Owner</option>
          </select>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p><code>appearance: base-select</code> and <code>::picker(select)</code> apply only inside <code>@supports</code>.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-select-group">
          <h3 class="state-group__title" id="state-select-group">Select</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="sel-role">Role</label>
                <select class="ambar-select" id="sel-role" name="role">
                  <option>Viewer</option>
                  <option selected>Editor</option>
                  <option>Admin</option>
                  <option>Owner</option>
                </select>
              </div>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="sel-hover">Role</label>
                <select class="ambar-select" id="sel-hover" data-hover>
                  <option>Viewer</option>
                  <option selected>Admin</option>
                  <option>Owner</option>
                </select>
              </div>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="sel-focus">Role</label>
                <select class="ambar-select" id="sel-focus" data-focus>
                  <option selected>Viewer</option>
                  <option>Editor</option>
                  <option>Admin</option>
                </select>
              </div>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="sel-disabled">Role</label>
                <select class="ambar-select" id="sel-disabled" disabled>
                  <option selected>Owner</option>
                </select>
              </div>
              <span class="state">Disabled</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="sel-error">Role</label>
                <select class="ambar-select" id="sel-error" aria-invalid="true" aria-describedby="sel-error-msg">
                  <option selected>Choose a role</option>
                  <option>Viewer</option>
                  <option>Editor</option>
                </select>
                <p class="ambar-field__error" id="sel-error-msg">Choose a role for this member.</p>
              </div>
              <span class="state">Error</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Keep the native options and label.</p></header>
      <pre class="snippet" data-label="Select HTML example"><code>&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="role"&gt;Role&lt;/label&gt;
  &lt;select class="ambar-select" id="role" name="role"&gt;
    &lt;option&gt;Viewer&lt;/option&gt;
    &lt;option selected&gt;Editor&lt;/option&gt;
    &lt;option&gt;Admin&lt;/option&gt;
  &lt;/select&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("select")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>A native <code>&lt;select&gt;</code> keeps platform keyboard and assistive-technology behavior; give it a visible label.</li>
        <li>The base-select picker is progressive enhancement inside <code>@supports</code>; older browsers keep the native picker.</li>
        <li>Set <code>aria-invalid="true"</code> and an associated error message when the selected value is invalid.</li>
        <li>Disabled select controls use native <code>disabled</code> and remain readable.</li>
      </ul>
    </section>`,
};
