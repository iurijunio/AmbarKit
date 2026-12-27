import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import circleCheckIcon from "lucide-static/icons/circle-check.svg?raw";
import circleAlertIcon from "lucide-static/icons/circle-alert.svg?raw";
import xIcon from "lucide-static/icons/x.svg?raw";

const closeButton = `<button class="ambar-button ambar-toast__close" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close">${icon(xIcon)}</button>`;

export default {
  group: "Feedback",
  order: 140,
  title: "Toast",
  summary: "Stacked notices with polite or assertive announcements, paused timers and modal dialog support.",
  content: `
    <pre class="snippet" data-label="Toast import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/dialog.css";
import "@gemakit/ambar/toast.css";
import { toast } from "@gemakit/ambar/toast.js";
import { registerDialog } from "@gemakit/ambar/dialog.js";
registerDialog();</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Trigger neutral, success, danger and action toasts; try the dialog button to show one above a modal.</p></header>
      <div class="preview-stage">
        <button class="ambar-button" type="button" data-demo-toast="neutral" data-toast-title="Draft saved" data-toast-message="Your changes are saved locally.">Show neutral toast</button>
        <button class="ambar-button" type="button" data-variant="secondary" data-demo-toast="success" data-toast-title="Published" data-toast-message="The release is now live for the team.">Show success toast</button>
        <button class="ambar-button" type="button" data-variant="secondary" data-demo-toast="danger" data-toast-title="Upload failed" data-toast-message="The file is too large. Try a smaller file.">Show danger toast</button>
        <button class="ambar-button" type="button" data-variant="secondary" data-demo-toast="neutral" data-toast-title="Project archived" data-toast-message="You can restore it from Trash." data-toast-action="Undo">Show action toast</button>
        <button id="toast-dialog-open" class="ambar-button" type="button" data-variant="secondary" commandfor="toast-dialog" command="show-modal">Open dialog</button>
        <p class="state" id="toast-demo-status" role="status"></p>
      </div>
      <dialog class="ambar-dialog" id="toast-dialog" closedby="any" aria-labelledby="toast-dialog-title">
        <div class="ambar-dialog__header">
          <h2 class="ambar-dialog__title" id="toast-dialog-title">Toast over a dialog</h2>
          <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close" commandfor="toast-dialog" command="close">${icon(xIcon)}</button>
        </div>
        <p class="ambar-dialog__body">Toasts stay visible and clickable here, and survive after this dialog closes.</p>
        <div class="ambar-dialog__footer">
          <button class="ambar-button" type="button" data-variant="secondary" commandfor="toast-dialog" command="close">Close dialog</button>
          <button class="ambar-button" type="button" data-demo-toast="success" data-toast-title="Saved in dialog" data-toast-message="This toast is rendered above the open dialog.">Show toast in dialog</button>
        </div>
      </dialog>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Neutral and success are polite; danger is assertive and stays until dismissed.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-toast-variants">
          <h3 class="state-group__title" id="state-toast-variants">Variants</h3>
          <div class="state-samples">
            <div class="demo" style="width:100%;max-width:360px">
              <div class="ambar-toast">
                <div class="ambar-toast__content">
                  <p class="ambar-toast__title">Draft saved</p>
                  <p class="ambar-toast__message">Your changes are saved locally.</p>
                </div>
                ${closeButton}
              </div>
              <span class="state">Neutral</span>
            </div>
            <div class="demo" style="width:100%;max-width:360px">
              <div class="ambar-toast" data-variant="success">
                <span class="ambar-toast__icon" aria-hidden="true">${icon(circleCheckIcon)}</span>
                <div class="ambar-toast__content">
                  <p class="ambar-toast__title">Published</p>
                  <p class="ambar-toast__message">The release is now live for the team.</p>
                </div>
                ${closeButton}
              </div>
              <span class="state">Success</span>
            </div>
            <div class="demo" style="width:100%;max-width:360px">
              <div class="ambar-toast" data-variant="danger">
                <span class="ambar-toast__icon" aria-hidden="true">${icon(circleAlertIcon)}</span>
                <div class="ambar-toast__content">
                  <p class="ambar-toast__title">Upload failed</p>
                  <p class="ambar-toast__message">The file is too large. Try a smaller file.</p>
                </div>
                ${closeButton}
              </div>
              <span class="state">Danger</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-toast-action">
          <h3 class="state-group__title" id="state-toast-action">Action</h3>
          <div class="state-samples">
            <div class="demo" style="width:100%;max-width:360px">
              <div class="ambar-toast">
                <div class="ambar-toast__content">
                  <p class="ambar-toast__title">Project archived</p>
                  <p class="ambar-toast__message">You can restore it from Trash.</p>
                  <div class="ambar-toast__actions">
                    <button class="ambar-button ambar-toast__action" type="button" data-variant="secondary" data-size="sm">Undo</button>
                  </div>
                </div>
                ${closeButton}
              </div>
              <span class="state">Action stays</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>The module builds this markup with textContent and inline SVG icons.</p></header>
      <pre class="snippet" data-label="Toast HTML example"><code>&lt;div class="ambar-toast" data-variant="success"&gt;
  &lt;span class="ambar-toast__icon" aria-hidden="true"&gt;
    ${iconCode(circleCheckIcon)}
  &lt;/span&gt;
  &lt;div class="ambar-toast__content"&gt;
    &lt;p class="ambar-toast__title"&gt;Draft saved&lt;/p&gt;
    &lt;p class="ambar-toast__message"&gt;Your changes are saved locally.&lt;/p&gt;
  &lt;/div&gt;
  &lt;button class="ambar-button ambar-toast__close" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close" type="button"&gt;
    ${iconCode(xIcon)}
  &lt;/button&gt;
&lt;/div&gt;
&lt;!-- or call toast("Draft saved", { title: "Draft saved" }) from toast.js --&gt;</code></pre>
    </section>

    ${tokenTable("toast")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>The region holds two visually hidden live containers, one polite and one assertive. Announcements are written there as plain text in a later task, then cleared.</li>
        <li>Visible toasts carry no live role and stay readable in browse mode. Strings enter through <code>textContent</code> only; never pass HTML markup.</li>
        <li>Neutral and success close after about 5 seconds; only mouse hover, focus inside or a hidden page pauses the timer. Danger and action toasts stay.</li>
        <li><code>duration</code> accepts only a finite number above 0; anything else uses 5000 ms. Over three toasts, the oldest self-closing one is evicted.</li>
        <li>Pass <code>closeLabel</code> and <code>regionLabel</code> for translation. If the dialog hosting the region is removed, it reattaches while toasts remain.</li>
      </ul>
    </section>`,
};
