import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import xIcon from "lucide-static/icons/x.svg?raw";

export default {
  group: "Overlays",
  order: 110,
  title: "Dialog",
  summary: "Native dialog with command triggers, a header close icon button, backdrop dismissal and a JS fallback.",
  content: `
    <pre class="snippet" data-label="Dialog import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/input.css";
import "@gemakit/ambar/dialog.css";
import { registerDialog } from "@gemakit/ambar/dialog.js";
registerDialog();</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Open the modal, close it from the header icon button, or press Esc or click the backdrop.</p></header>
      <div class="preview-stage">
        <button id="demo-dialog-open" class="ambar-button" type="button" data-variant="secondary" commandfor="demo-dialog" command="show-modal">Open invite dialog</button>
      </div>
      <dialog class="ambar-dialog" id="demo-dialog" closedby="any" aria-labelledby="demo-dialog-title" aria-describedby="demo-dialog-body">
        <div class="ambar-dialog__header">
          <h2 class="ambar-dialog__title" id="demo-dialog-title">Invite teammate</h2>
          <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close" commandfor="demo-dialog" command="close">${icon(xIcon)}</button>
        </div>
        <p class="ambar-dialog__body" id="demo-dialog-body">They get editor access to the Amber Studio workspace.</p>
        <div class="ambar-field">
          <label class="ambar-field__label" for="dialog-email">Email address</label>
          <input class="ambar-input" id="dialog-email" name="email" type="email" placeholder="name@studio.dev" autocomplete="email" autofocus>
        </div>
        <div class="ambar-dialog__footer">
          <button class="ambar-button" type="button" data-variant="secondary" commandfor="demo-dialog" command="close">Cancel</button>
          <button class="ambar-button" type="button" commandfor="demo-dialog" command="close">Send invite</button>
        </div>
      </dialog>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Modal dialogs open in the top layer; long titles wrap beside the close button.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-dialog-group">
          <h3 class="state-group__title" id="state-dialog-group">Modal</h3>
          <div class="state-samples">
            <div class="demo">
              <button id="demo-dialog-state-open" class="ambar-button" type="button" data-variant="secondary" commandfor="state-dialog" command="show-modal">Open modal state</button>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <button id="demo-state-dialog-open" class="ambar-button" type="button" data-variant="secondary" commandfor="state-dialog" command="show-modal">Open long-title state</button>
              <span class="state">Long title</span>
            </div>
          </div>
        </section>
      </div>
      <dialog class="ambar-dialog" id="state-dialog" closedby="any" aria-labelledby="state-dialog-title">
        <div class="ambar-dialog__header">
          <h2 class="ambar-dialog__title" id="state-dialog-title">Invite a teammate to the Amber Studio workspace and choose their first review queue</h2>
          <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close" commandfor="state-dialog" command="close">${icon(xIcon)}</button>
        </div>
        <p class="ambar-dialog__body">They get editor access to the Amber Studio workspace.</p>
        <div class="ambar-dialog__footer">
          <button class="ambar-button" type="button" data-variant="secondary" commandfor="state-dialog" command="close">Cancel</button>
        </div>
      </dialog>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Wire buttons with <code>commandfor</code> and <code>command</code>.</p></header>
      <pre class="snippet" data-label="Dialog HTML example"><code>&lt;button class="ambar-button" type="button" commandfor="invite" command="show-modal"&gt;Invite teammate&lt;/button&gt;
&lt;dialog class="ambar-dialog" id="invite" closedby="any" aria-labelledby="invite-title"&gt;
  &lt;div class="ambar-dialog__header"&gt;
    &lt;h2 class="ambar-dialog__title" id="invite-title"&gt;Invite teammate&lt;/h2&gt;
    &lt;button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close" commandfor="invite" command="close"&gt;
      ${iconCode(xIcon)}
    &lt;/button&gt;
  &lt;/div&gt;
  &lt;p class="ambar-dialog__body"&gt;They get editor access.&lt;/p&gt;
  &lt;div class="ambar-field"&gt;
    &lt;label class="ambar-field__label" for="invite-email"&gt;Email address&lt;/label&gt;
    &lt;input class="ambar-input" id="invite-email" name="email" type="email" autocomplete="email" autofocus&gt;
  &lt;/div&gt;
  &lt;div class="ambar-dialog__footer"&gt;
    &lt;button class="ambar-button" type="button" data-variant="secondary" commandfor="invite" command="close"&gt;Cancel&lt;/button&gt;
  &lt;/div&gt;
&lt;/dialog&gt;</code></pre>
    </section>

    ${tokenTable("dialog")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Open modally with <code>show-modal()</code> so the dialog enters the top layer, traps focus and shows a backdrop; add <code>aria-labelledby</code> and optional <code>aria-describedby</code>.</li>
        <li><code>commandfor</code>/<code>command</code> and <code>closedby="any"</code> are native; include <code>dialog.js</code> for browsers without them.</li>
        <li>Put a close icon button in <code>.ambar-dialog__header</code> with <code>aria-label="Close"</code> and <code>command="close"</code>; keep it visible.</li>
        <li>When a dialog with a header close button has form fields, put <code>autofocus</code> on the first field.</li>
        <li>Closing returns focus to the opener, so keep the opener logical in reading order.</li>
      </ul>
    </section>`,
};
