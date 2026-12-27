import { tokenTable } from "../tokens.js";

export default {
  group: "Controls",
  order: 50,
  title: "Input",
  summary: "Native text-like inputs with default, hover, focus, invalid and disabled states.",
  content: `
    <pre class="snippet" data-label="Input import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/input.css";</code></pre>
    <section class="page-section" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Type into the field or tab to its focus line.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-workspace">Workspace name</label>
          <input class="ambar-input" id="live-workspace" name="live-workspace" type="text" value="Amber Studio" aria-describedby="live-workspace-hint">
          <p class="ambar-field__hint" id="live-workspace-hint">Shown in the title bar and on invitations.</p>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Invalid styling follows <code>aria-invalid="true"</code> or native <code>:user-invalid</code>.</p></header>
      <div class="states-grid">
        <div class="state-row">
        <div class="demo">
          <div class="ambar-field">
            <label class="ambar-field__label" for="in-name">Workspace name</label>
            <input class="ambar-input" id="in-name" name="workspace" type="text" value="Amber Studio" aria-describedby="in-name-hint">
            <p class="ambar-field__hint" id="in-name-hint">Shown in the title bar and on invitations.</p>
          </div>
          <span class="state">Default · hint</span>
        </div>
        <div class="demo">
          <div class="ambar-field">
            <label class="ambar-field__label" for="in-email">Billing email</label>
            <input class="ambar-input" id="in-email" name="billing" type="email" value="billing@studio.dev" data-hover aria-describedby="in-email-hint">
            <p class="ambar-field__hint" id="in-email-hint">Receipts and invoices go here.</p>
          </div>
          <span class="state">Hover</span>
        </div>
        <div class="demo">
          <div class="ambar-field">
            <label class="ambar-field__label" for="in-slug">Workspace slug</label>
            <input class="ambar-input" id="in-slug" name="slug" type="text" placeholder="e.g. amber-studio" data-focus aria-describedby="in-slug-hint">
            <p class="ambar-field__hint" id="in-slug-hint">Lowercase letters and hyphens only.</p>
          </div>
          <span class="state">Focus · placeholder</span>
        </div>
        <div class="demo">
          <div class="ambar-field">
            <label class="ambar-field__label" for="in-id">Workspace ID</label>
            <input class="ambar-input" id="in-id" name="workspace-id" type="text" value="ws_8f2c41" disabled aria-describedby="in-id-hint">
            <p class="ambar-field__hint" id="in-id-hint">Assigned when the workspace is created.</p>
          </div>
          <span class="state">Disabled</span>
        </div>
        <div class="demo">
          <div class="ambar-field">
            <label class="ambar-field__label" for="in-invite">Invite email</label>
            <input class="ambar-input" id="in-invite" name="invite" type="email" value="mara@" aria-invalid="true" aria-describedby="in-invite-error">
            <p class="ambar-field__error" id="in-invite-error">Enter a complete email address, like mara@studio.dev.</p>
          </div>
          <span class="state">Error · aria-invalid</span>
        </div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Pair the input with a label and hint.</p></header>
      <pre class="snippet" data-label="Input HTML example"><code>&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="workspace"&gt;Workspace name&lt;/label&gt;
  &lt;input class="ambar-input" id="workspace" name="workspace" type="text" aria-describedby="workspace-hint"&gt;
  &lt;p class="ambar-field__hint" id="workspace-hint"&gt;Shown in the title bar.&lt;/p&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("input")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Always pair the input with a visible <code>&lt;label for&gt;</code>; a placeholder is not a label.</li>
        <li>Use native <code>type</code> and <code>required</code> validation, then set <code>aria-invalid="true"</code> when an error is shown.</li>
        <li>Connect hint and error text to the input with <code>aria-describedby</code> and keep the message in text.</li>
        <li>Disabled fields use native <code>disabled</code> and keep readable text inside a neutral fill.</li>
      </ul>
    </section>`,
};
