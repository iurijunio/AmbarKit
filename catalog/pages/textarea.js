import { tokenTable } from "../tokens.js";

export default {
  group: "Forms",
  order: 65,
  title: "Textarea",
  summary: "Native multiline text field with input states, comfortable line height and vertical resize.",
  content: `
    <pre class="snippet" data-label="Textarea import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/textarea.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Type a message; drag the bottom edge to resize vertically.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-message">Message</label>
          <textarea class="ambar-textarea" id="live-message" name="message" rows="3" aria-describedby="live-message-hint">The checkout page stopped responding after I applied the discount code.</textarea>
          <p class="ambar-field__hint" id="live-message-hint">Include the steps you took so support can reproduce the issue.</p>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Invalid styling follows <code>aria-invalid="true"</code> or native <code>:user-invalid</code>.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-textarea-group">
          <h3 class="state-group__title" id="state-textarea-group">Textarea</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="ta-default">Message</label>
                <textarea class="ambar-textarea" id="ta-default" name="ta-default" rows="3" placeholder="Write a message"></textarea>
              </div>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="ta-hover">Message</label>
                <textarea class="ambar-textarea" id="ta-hover" name="ta-hover" rows="3" data-hover>Hover fills the field a little lighter.</textarea>
              </div>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="ta-focus">Message</label>
                <textarea class="ambar-textarea" id="ta-focus" name="ta-focus" rows="3" data-focus>Focus replaces the resting line.</textarea>
              </div>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="ta-disabled">Message</label>
                <textarea class="ambar-textarea" id="ta-disabled" name="ta-disabled" rows="3" disabled>This message was archived.</textarea>
              </div>
              <span class="state">Disabled</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="ta-error">Message</label>
                <textarea class="ambar-textarea" id="ta-error" name="ta-error" rows="3" aria-invalid="true" aria-describedby="ta-error-text">Short.</textarea>
                <p class="ambar-field__error" id="ta-error-text">Write at least 20 characters so support can help.</p>
              </div>
              <span class="state">Error</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Pair the textarea with a label and optional hint or error text.</p></header>
      <pre class="snippet" data-label="Textarea HTML example"><code>&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="message"&gt;Message&lt;/label&gt;
  &lt;textarea class="ambar-textarea" id="message" name="message" rows="3" aria-describedby="message-hint"&gt;&lt;/textarea&gt;
  &lt;p class="ambar-field__hint" id="message-hint"&gt;Include steps to reproduce the issue.&lt;/p&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("textarea")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Keep the native <code>&lt;textarea&gt;</code>; set <code>rows="3"</code> and let the CSS minimum height match about three lines.</li>
        <li>Connect the label and optional hint or error with <code>for</code> and <code>aria-describedby</code>; use <code>aria-invalid="true"</code> for errors.</li>
        <li>Resize stays vertical only, and disabled fields keep the neutral disabled fill and cursor.</li>
      </ul>
    </section>`,
};
