import { tokenTable } from "../tokens.js";

export default {
  group: "Forms",
  order: 85,
  title: "Radio",
  summary: "Native radio inputs with a drawn round mark, an inner dot and a fieldset group.",
  content: `
    <pre class="snippet" data-label="Radio import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/radio.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Choose one delivery option; arrow keys move and select inside the group.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <fieldset class="ambar-radio-group" aria-describedby="live-delivery-hint">
            <legend>Delivery</legend>
            <label class="ambar-radio">
              <input class="ambar-radio__input" type="radio" name="live-delivery" value="standard" checked>
              <span class="ambar-radio__mark" aria-hidden="true"></span>
              <span class="ambar-radio__label">Standard delivery</span>
            </label>
            <label class="ambar-radio">
              <input class="ambar-radio__input" type="radio" name="live-delivery" value="express">
              <span class="ambar-radio__mark" aria-hidden="true"></span>
              <span class="ambar-radio__label">Express delivery</span>
            </label>
            <p class="ambar-field__hint" id="live-delivery-hint">Express arrives in one business day.</p>
          </fieldset>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Checked pairs the amber fill with an inner dot so state never relies on color alone.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-radio-group">
          <h3 class="state-group__title" id="state-radio-group">Radio</h3>
          <div class="state-samples">
            <div class="demo">
              <label class="ambar-radio">
                <input class="ambar-radio__input" type="radio" name="state-radio-default" value="standard">
                <span class="ambar-radio__mark" aria-hidden="true"></span>
                <span class="ambar-radio__label">Standard delivery</span>
              </label>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <label class="ambar-radio">
                <input class="ambar-radio__input" type="radio" name="state-radio-checked" value="express" checked>
                <span class="ambar-radio__mark" aria-hidden="true"></span>
                <span class="ambar-radio__label">Express delivery</span>
              </label>
              <span class="state">Checked</span>
            </div>
            <div class="demo">
              <label class="ambar-radio" data-hover>
                <input class="ambar-radio__input" type="radio" name="state-radio-hover" value="pickup">
                <span class="ambar-radio__mark" aria-hidden="true"></span>
                <span class="ambar-radio__label">Store pickup</span>
              </label>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <label class="ambar-radio" data-focus>
                <input class="ambar-radio__input" type="radio" name="state-radio-focus" value="courier" checked>
                <span class="ambar-radio__mark" aria-hidden="true"></span>
                <span class="ambar-radio__label">Courier delivery</span>
              </label>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <label class="ambar-radio">
                <input class="ambar-radio__input" type="radio" name="state-radio-disabled" value="standard" disabled>
                <span class="ambar-radio__mark" aria-hidden="true"></span>
                <span class="ambar-radio__label">Standard delivery</span>
              </label>
              <span class="state">Disabled</span>
            </div>
            <div class="demo">
              <label class="ambar-radio">
                <input class="ambar-radio__input" type="radio" name="state-radio-disabled-checked" value="express" checked disabled>
                <span class="ambar-radio__mark" aria-hidden="true"></span>
                <span class="ambar-radio__label">Express delivery</span>
              </label>
              <span class="state">Disabled checked</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-radio-group-fields">
          <h3 class="state-group__title" id="state-radio-group-fields">Group</h3>
          <div class="state-samples">
            <div class="demo">
              <fieldset class="ambar-radio-group" aria-describedby="state-delivery-hint">
                <legend>Delivery</legend>
                <label class="ambar-radio">
                  <input class="ambar-radio__input" type="radio" name="state-group-delivery" value="standard" checked>
                  <span class="ambar-radio__mark" aria-hidden="true"></span>
                  <span class="ambar-radio__label">Standard delivery</span>
                </label>
                <label class="ambar-radio">
                  <input class="ambar-radio__input" type="radio" name="state-group-delivery" value="express">
                  <span class="ambar-radio__mark" aria-hidden="true"></span>
                  <span class="ambar-radio__label">Express delivery</span>
                </label>
                <p class="ambar-field__hint" id="state-delivery-hint">Express arrives in one business day.</p>
              </fieldset>
              <span class="state">Vertical</span>
            </div>
            <div class="demo">
              <fieldset class="ambar-radio-group" data-orientation="horizontal">
                <legend>Pickup day</legend>
                <label class="ambar-radio">
                  <input class="ambar-radio__input" type="radio" name="state-group-pickup" value="monday" checked>
                  <span class="ambar-radio__mark" aria-hidden="true"></span>
                  <span class="ambar-radio__label">Monday</span>
                </label>
                <label class="ambar-radio">
                  <input class="ambar-radio__input" type="radio" name="state-group-pickup" value="tuesday">
                  <span class="ambar-radio__mark" aria-hidden="true"></span>
                  <span class="ambar-radio__label">Tuesday</span>
                </label>
              </fieldset>
              <span class="state">Horizontal</span>
            </div>
            <div class="demo">
              <fieldset class="ambar-radio-group" aria-describedby="state-delivery-error">
                <legend>Delivery</legend>
                <label class="ambar-radio">
                  <input class="ambar-radio__input" type="radio" name="state-group-error" value="standard" aria-invalid="true">
                  <span class="ambar-radio__mark" aria-hidden="true"></span>
                  <span class="ambar-radio__label">Standard delivery</span>
                </label>
                <label class="ambar-radio">
                  <input class="ambar-radio__input" type="radio" name="state-group-error" value="express" aria-invalid="true">
                  <span class="ambar-radio__mark" aria-hidden="true"></span>
                  <span class="ambar-radio__label">Express delivery</span>
                </label>
                <p class="ambar-field__error" id="state-delivery-error">Choose a delivery option to continue.</p>
              </fieldset>
              <span class="state">Error</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Use a fieldset and legend; each label wraps one native radio and its mark.</p></header>
      <pre class="snippet" data-label="Radio HTML example"><code>&lt;fieldset class="ambar-radio-group" aria-describedby="delivery-hint"&gt;
  &lt;legend&gt;Delivery&lt;/legend&gt;
  &lt;label class="ambar-radio"&gt;
    &lt;input class="ambar-radio__input" type="radio" name="delivery" value="standard" checked&gt;
    &lt;span class="ambar-radio__mark" aria-hidden="true"&gt;&lt;/span&gt;
    &lt;span class="ambar-radio__label"&gt;Standard delivery&lt;/span&gt;
  &lt;/label&gt;
  &lt;label class="ambar-radio"&gt;
    &lt;input class="ambar-radio__input" type="radio" name="delivery" value="express"&gt;
    &lt;span class="ambar-radio__mark" aria-hidden="true"&gt;&lt;/span&gt;
    &lt;span class="ambar-radio__label"&gt;Express delivery&lt;/span&gt;
  &lt;/label&gt;
  &lt;p class="ambar-field__hint" id="delivery-hint"&gt;Express arrives in one business day.&lt;/p&gt;
&lt;/fieldset&gt;</code></pre>
    </section>

    ${tokenTable("radio")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Give radios in one choice the same <code>name</code>; arrow keys move and select, and Tab enters the checked option.</li>
        <li>Wrap the group in <code>&lt;fieldset&gt;</code> with a <code>&lt;legend&gt;</code>; connect hints and errors with <code>aria-describedby</code>.</li>
        <li>Set <code>aria-invalid="true"</code> on radios when the group is invalid and show the message in text beside the group.</li>
        <li>The checked state shows an amber mark with an inner dot, and disabled keeps native disabled semantics.</li>
      </ul>
    </section>`,
};
