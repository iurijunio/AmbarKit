import { tokenTable } from "../tokens.js";

export default {
  group: "Controls",
  order: 60,
  title: "Field",
  summary: "Label, required marker, hint and error text wired to a control by id.",
  content: `
    <pre class="snippet" data-label="Field import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/input.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>A complete field with label, required marker, input and hint.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-field-email">Email <span class="ambar-field__required" aria-hidden="true">*</span></label>
          <input class="ambar-input" id="live-field-email" type="email" placeholder="name@studio.dev" required aria-describedby="live-field-hint">
          <p class="ambar-field__hint" id="live-field-hint">Required for workspace invitations.</p>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>The marker is decorative; native <code>required</code> carries the requirement.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-field-group">
          <h3 class="state-group__title" id="state-field-group">Field</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="f-name">Workspace name</label>
                <input class="ambar-input" id="f-name" type="text" value="Amber Studio" aria-describedby="f-name-hint">
                <p class="ambar-field__hint" id="f-name-hint">Shown in the title bar.</p>
              </div>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="f-email">Email <span class="ambar-field__required" aria-hidden="true">*</span></label>
                <input class="ambar-input" id="f-email" type="email" placeholder="name@studio.dev" required aria-describedby="f-email-hint">
                <p class="ambar-field__hint" id="f-email-hint">Required for workspace invitations.</p>
              </div>
              <span class="state">Required</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="f-slug">Workspace slug</label>
                <input class="ambar-input" id="f-slug" type="text" value="Amber Studio!" aria-invalid="true" aria-describedby="f-slug-error">
                <p class="ambar-field__error" id="f-slug-error">Use lowercase letters and hyphens only.</p>
              </div>
              <span class="state">Error</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="f-id">Workspace ID</label>
                <input class="ambar-input" id="f-id" type="text" value="ws_8f2c41" disabled aria-describedby="f-id-hint">
                <p class="ambar-field__hint" id="f-id-hint">Assigned automatically.</p>
              </div>
              <span class="state">Disabled</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Wire the label, required marker, input and error text.</p></header>
      <pre class="snippet" data-label="Field HTML example"><code>&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="slug"&gt;Workspace slug &lt;span class="ambar-field__required" aria-hidden="true"&gt;*&lt;/span&gt;&lt;/label&gt;
  &lt;input class="ambar-input" id="slug" name="slug" required aria-invalid="true" aria-describedby="slug-error"&gt;
  &lt;p class="ambar-field__error" id="slug-error"&gt;Use lowercase letters and hyphens only.&lt;/p&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("field")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Connect the label to the control with matching <code>for</code> and <code>id</code>.</li>
        <li>Mark required inputs with native <code>required</code>; hide the visual asterisk with <code>aria-hidden="true"</code>.</li>
        <li>Associate hint and error paragraphs with the control through <code>aria-describedby</code>.</li>
        <li>Error color is a cue only; every error message must explain how to fix the value.</li>
      </ul>
    </section>`,
};
