import { tokenTable } from "../tokens.js";

export default {
  group: "Surfaces",
  order: 100,
  title: "Dialog",
  summary: "Native dialog with command triggers, backdrop dismissal and a JS fallback for older browsers.",
  content: `
    <pre class="snippet" aria-label="Dialog import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/input.css";
import "@gemakit/ambar/dialog.css";
import { registerDialog } from "@gemakit/ambar/dialog.js";
registerDialog();</code></pre>
    <section class="page-section" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Open the modal, tab through the form, or press Esc or click the backdrop to close it.</p></header>
      <div class="preview-stage">
        <button id="demo-dialog-open" class="ambar-button" type="button" data-variant="secondary" commandfor="demo-dialog" command="show-modal">Open invite dialog</button>
      </div>
      <dialog class="ambar-dialog" id="demo-dialog" closedby="any" aria-labelledby="demo-dialog-title" aria-describedby="demo-dialog-body">
        <h2 class="ambar-dialog__title" id="demo-dialog-title">Invite teammate</h2>
        <p class="ambar-dialog__body" id="demo-dialog-body">They get editor access to the Amber Studio workspace.</p>
        <div class="ambar-field">
          <label class="ambar-field__label" for="dialog-email">Email address</label>
          <input class="ambar-input" id="dialog-email" name="email" type="email" placeholder="name@studio.dev" autocomplete="email">
        </div>
        <div class="ambar-dialog__footer">
          <button class="ambar-button" type="button" data-variant="secondary" commandfor="demo-dialog" command="close">Cancel</button>
          <button class="ambar-button" type="button" commandfor="demo-dialog" command="close">Send invite</button>
        </div>
      </dialog>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Modal dialogs open in the top layer; long content scrolls inside.</p></header>
      <div class="states-grid">
        <div class="state-row">
        <div class="demo">
          <button id="demo-dialog-state-open" class="ambar-button" type="button" data-variant="secondary" commandfor="demo-dialog" command="show-modal">Open modal state</button>
          <span class="state">Modal · long content scrolls inside</span>
        </div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Wire buttons with <code>commandfor</code> and <code>command</code>.</p></header>
      <pre class="snippet" aria-label="Dialog HTML example"><code>&lt;button class="ambar-button" type="button" commandfor="invite" command="show-modal"&gt;Invite teammate&lt;/button&gt;
&lt;dialog class="ambar-dialog" id="invite" closedby="any" aria-labelledby="invite-title"&gt;
  &lt;h2 class="ambar-dialog__title" id="invite-title"&gt;Invite teammate&lt;/h2&gt;
  &lt;p class="ambar-dialog__body"&gt;They get editor access.&lt;/p&gt;
  &lt;div class="ambar-dialog__footer"&gt;
    &lt;button class="ambar-button" type="button" data-variant="secondary" commandfor="invite" command="close"&gt;Cancel&lt;/button&gt;
  &lt;/div&gt;
&lt;/dialog&gt;</code></pre>
    </section>

    ${tokenTable("dialog")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Open modally with <code>show-modal()</code> so the dialog enters the top layer, traps focus and shows a backdrop.</li>
        <li>Give the dialog an <code>aria-labelledby</code> title and an optional <code>aria-describedby</code> body.</li>
        <li><code>commandfor</code>/<code>command</code> and <code>closedby="any"</code> are native; include <code>dialog.js</code> for browsers without them.</li>
        <li>Keep a visible close button; users need a clear way to dismiss the dialog.</li>
        <li>Closing returns focus to the opener, so keep the opener logical in reading order.</li>
      </ul>
    </section>`,
};
