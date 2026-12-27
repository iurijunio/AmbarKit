import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import sunIcon from "lucide-static/icons/sun.svg?raw";
import moonIcon from "lucide-static/icons/moon.svg?raw";

export default {
  group: "Forms",
  order: 90,
  title: "Switch",
  summary: "Native checkbox switch with a neutral off state, an amber on state and optional track icons.",
  content: `
    <pre class="snippet" data-label="Switch import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/switch.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Click the label or press Space while the hidden native input has focus.</p></header>
      <div class="preview-stage">
        <label class="ambar-switch">
          <input class="ambar-switch__input" type="checkbox" role="switch" name="live-notifications">
          <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
          <span class="ambar-switch__label">Email notifications</span>
        </label>
        <label class="ambar-switch">
          <input class="ambar-switch__input" type="checkbox" role="switch" name="live-dark" aria-label="Dark theme preview">
          <span class="ambar-switch__track" aria-hidden="true">
            ${icon(sunIcon)}
            ${icon(moonIcon)}
            <span class="ambar-switch__thumb"></span>
          </span>
        </label>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>The thumb position and the active track icon carry state as well as color.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-switch-group">
          <h3 class="state-group__title" id="state-switch-group">Switch</h3>
          <div class="state-samples">
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-default">
                <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                <span class="ambar-switch__label">Email notifications</span>
              </label>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-on" checked>
                <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                <span class="ambar-switch__label">Weekly digest</span>
              </label>
              <span class="state">On</span>
            </div>
            <div class="demo">
              <label class="ambar-switch" data-hover>
                <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-hover">
                <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                <span class="ambar-switch__label">Product updates</span>
              </label>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <label class="ambar-switch" data-focus>
                <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-focus" checked>
                <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                <span class="ambar-switch__label">Security alerts</span>
              </label>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-disabled" disabled>
                <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                <span class="ambar-switch__label">Auto-archive</span>
              </label>
              <span class="state">Disabled</span>
            </div>
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-disabled-on" checked disabled>
                <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                <span class="ambar-switch__label">Beta features</span>
              </label>
              <span class="state">Disabled on</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-switch">
                  <input class="ambar-switch__input" type="checkbox" role="switch" name="switch-error" aria-invalid="true" aria-describedby="switch-error-text">
                  <span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span>
                  <span class="ambar-switch__label">Public profile</span>
                </label>
                <p class="ambar-field__error" id="switch-error-text">Confirm this setting before saving.</p>
              </div>
              <span class="state">Error</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-switch-icons-group">
          <h3 class="state-group__title" id="state-switch-icons-group">Icons</h3>
          <div class="state-samples">
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" aria-label="Icons off">
                <span class="ambar-switch__track" aria-hidden="true">
                  ${icon(sunIcon)}
                  ${icon(moonIcon)}
                  <span class="ambar-switch__thumb"></span>
                </span>
              </label>
              <span class="state">Off</span>
            </div>
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" aria-label="Icons on" checked>
                <span class="ambar-switch__track" aria-hidden="true">
                  ${icon(sunIcon)}
                  ${icon(moonIcon)}
                  <span class="ambar-switch__thumb"></span>
                </span>
              </label>
              <span class="state">On</span>
            </div>
            <div class="demo">
              <label class="ambar-switch" data-hover>
                <input class="ambar-switch__input" type="checkbox" role="switch" aria-label="Icons hover">
                <span class="ambar-switch__track" aria-hidden="true">
                  ${icon(sunIcon)}
                  ${icon(moonIcon)}
                  <span class="ambar-switch__thumb"></span>
                </span>
              </label>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <label class="ambar-switch" data-focus>
                <input class="ambar-switch__input" type="checkbox" role="switch" aria-label="Icons focus" checked>
                <span class="ambar-switch__track" aria-hidden="true">
                  ${icon(sunIcon)}
                  ${icon(moonIcon)}
                  <span class="ambar-switch__thumb"></span>
                </span>
              </label>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <label class="ambar-switch">
                <input class="ambar-switch__input" type="checkbox" role="switch" aria-label="Icons disabled" disabled>
                <span class="ambar-switch__track" aria-hidden="true">
                  ${icon(sunIcon)}
                  ${icon(moonIcon)}
                  <span class="ambar-switch__thumb"></span>
                </span>
              </label>
              <span class="state">Disabled</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>The plain switch uses a label; the icon switch puts two decorative SVGs inside the track.</p></header>
      <pre class="snippet" data-label="Switch HTML example"><code>&lt;label class="ambar-switch"&gt;
  &lt;input class="ambar-switch__input" type="checkbox" role="switch" name="digest" checked&gt;
  &lt;span class="ambar-switch__track" aria-hidden="true"&gt;
    &lt;span class="ambar-switch__thumb"&gt;&lt;/span&gt;
  &lt;/span&gt;
  &lt;span class="ambar-switch__label"&gt;Weekly digest&lt;/span&gt;
&lt;/label&gt;

&lt;label class="ambar-switch"&gt;
  &lt;input class="ambar-switch__input" type="checkbox" role="switch" aria-label="Dark theme"&gt;
  &lt;span class="ambar-switch__track" aria-hidden="true"&gt;
    ${iconCode(sunIcon)}
    ${iconCode(moonIcon)}
    &lt;span class="ambar-switch__thumb"&gt;&lt;/span&gt;
  &lt;/span&gt;
&lt;/label&gt;</code></pre>
    </section>

    ${tokenTable("switch")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Keep the native checkbox input with <code>role="switch"</code> inside the label so Space toggling and form submission keep working.</li>
        <li>Name the input with the label text or an <code>aria-label</code>; track icons are decorative and carry <code>aria-hidden="true"</code>.</li>
        <li>State is shown by thumb position and the active icon or amber fill, never by color alone.</li>
        <li>Use the neutral icon version for two equal choices such as light and dark theme.</li>
        <li>Use <code>aria-invalid</code> with <code>aria-describedby</code> for errors and native <code>disabled</code> for unavailable settings.</li>
      </ul>
    </section>`,
};
