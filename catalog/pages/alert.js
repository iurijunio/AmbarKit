import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import infoIcon from "lucide-static/icons/info.svg?raw";
import checkIcon from "lucide-static/icons/check.svg?raw";
import circleCheckIcon from "lucide-static/icons/circle-check.svg?raw";
import circleAlertIcon from "lucide-static/icons/circle-alert.svg?raw";
import xIcon from "lucide-static/icons/x.svg?raw";

export default {
  group: "Feedback",
  order: 160,
  title: "Alert",
  summary: "Neutral message panel with icon, title, text, optional actions and an optional close button.",
  content: `
    <pre class="snippet" data-label="Alert import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/alert.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>A neutral panel keeps text readable while the icon and copy carry the status.</p></header>
      <div class="preview-stage">
        <div class="ambar-alert" style="width:100%;max-width:var(--ambar-size-448)">
          <span class="ambar-alert__icon" aria-hidden="true">${icon(infoIcon)}</span>
          <div class="ambar-alert__content">
            <p class="ambar-alert__title">Maintenance window</p>
            <p class="ambar-alert__text">Read-only mode starts at 22:00 UTC and lasts one hour.</p>
            <div class="ambar-alert__actions">
              <button class="ambar-button" type="button" data-variant="secondary" data-size="sm">View schedule</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Icons carry success and danger colour; the fill stays neutral and wraps at 320px.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-alert-variants">
          <h3 class="state-group__title" id="state-alert-variants">Variants</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-alert">
                <span class="ambar-alert__icon" aria-hidden="true">${icon(infoIcon)}</span>
                <div class="ambar-alert__content">
                  <p class="ambar-alert__title">Draft restored</p>
                  <p class="ambar-alert__text">The last local version is open again.</p>
                </div>
              </div>
              <span class="state">Neutral</span>
            </div>
            <div class="demo">
              <div class="ambar-alert" data-variant="success">
                <span class="ambar-alert__icon" aria-hidden="true">${icon(circleCheckIcon)}</span>
                <div class="ambar-alert__content">
                  <p class="ambar-alert__title">Changes saved</p>
                  <p class="ambar-alert__text">Your workspace settings are up to date.</p>
                </div>
              </div>
              <span class="state">Success</span>
            </div>
            <div class="demo">
              <div class="ambar-alert" data-variant="danger">
                <span class="ambar-alert__icon" aria-hidden="true">${icon(circleAlertIcon)}</span>
                <div class="ambar-alert__content">
                  <p class="ambar-alert__title">Upload failed</p>
                  <p class="ambar-alert__text">The file is too large for this workspace.</p>
                </div>
              </div>
              <span class="state">Danger</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-alert-actions">
          <h3 class="state-group__title" id="state-alert-actions">Actions</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-alert" data-variant="danger">
                <span class="ambar-alert__icon" aria-hidden="true">${icon(circleAlertIcon)}</span>
                <div class="ambar-alert__content">
                  <p class="ambar-alert__title">Connection lost</p>
                  <p class="ambar-alert__text">Check your network and try the sync again.</p>
                  <div class="ambar-alert__actions">
                    <button class="ambar-button" type="button" data-variant="secondary" data-size="sm">Retry sync</button>
                    <button class="ambar-button" type="button" data-variant="ghost" data-size="sm">View details</button>
                  </div>
                </div>
              </div>
              <span class="state">Two buttons</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-alert-close">
          <h3 class="state-group__title" id="state-alert-close">Close</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-alert">
                <span class="ambar-alert__icon" aria-hidden="true">${icon(infoIcon)}</span>
                <div class="ambar-alert__content">
                  <p class="ambar-alert__title">New editor tools</p>
                  <p class="ambar-alert__text">Review notes now appear in the side panel.</p>
                </div>
                <button class="ambar-button ambar-alert__close" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Dismiss">${icon(xIcon)}</button>
              </div>
              <span class="state">Dismiss button</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Pick no role for static content, <code>role="status"</code> for polite updates or <code>role="alert"</code> for urgent errors.</p></header>
      <pre class="snippet" data-label="Alert HTML example"><code>&lt;div class="ambar-alert" data-variant="success" role="status"&gt;
  &lt;span class="ambar-alert__icon" aria-hidden="true"&gt;
    ${iconCode(circleCheckIcon)}
  &lt;/span&gt;
  &lt;div class="ambar-alert__content"&gt;
    &lt;p class="ambar-alert__title"&gt;Changes saved&lt;/p&gt;
    &lt;p class="ambar-alert__text"&gt;Your workspace settings are up to date.&lt;/p&gt;
    &lt;div class="ambar-alert__actions"&gt;
      &lt;button class="ambar-button" data-variant="secondary" data-size="sm" type="button"&gt;Review&lt;/button&gt;
    &lt;/div&gt;
  &lt;/div&gt;
  &lt;button class="ambar-button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Dismiss" type="button"&gt;
    ${iconCode(xIcon)}
  &lt;/button&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("alert")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Use no role for static content, <code>role="status"</code> for polite updates and <code>role="alert"</code> for urgent errors.</li>
        <li>Mark the icon <code>aria-hidden="true"</code>; the title and text carry the message, never colour alone.</li>
        <li>Optional actions and the close button reuse Button; closing is the consumer's code.</li>
        <li>Keep text and actions wrapping inside narrow viewports; long words break instead of overflowing.</li>
      </ul>
    </section>`,
};
