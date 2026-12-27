import { tokenTable } from "../tokens.js";
import { icon } from "../icon.js";
import infoIcon from "lucide-static/icons/info.svg?raw";
import trashIcon from "lucide-static/icons/trash-2.svg?raw";

export default {
  group: "Surfaces",
  order: 110,
  title: "Tooltip",
  summary: "Hover and focus hints with native popover dismissal, a hover bridge and arrow placement.",
  content: `
    <pre class="snippet" data-label="Tooltip import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/tooltip.css";
import { registerTooltip } from "@gemakit/ambar/tooltip.js";
registerTooltip();</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Hover, focus or tap the trigger; the bubble stays open while you move onto it and Esc dismisses it.</p></header>
      <div class="preview-stage preview-stage--center">
        <button class="ambar-button" type="button" data-variant="secondary" data-tooltip data-tooltip-trigger="tap" aria-describedby="tip-live">What is a token?</button>
        <div class="ambar-tooltip" id="tip-live" role="tooltip" popover="hint">Tokens are CSS custom properties every component reads.</div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Triggers keep their own text; icon-only triggers need an <code>aria-label</code>.</p></header>
      <div class="states-grid">
        <section class="state-group" aria-labelledby="state-tooltip-pointer">
          <h3 class="state-group__title" id="state-tooltip-pointer">Hover and focus</h3>
          <div class="state-samples">
            <div class="demo demo--center">
              <button class="ambar-button" type="button" data-variant="secondary" data-tooltip data-tooltip-trigger="tap" aria-describedby="tip-token">What is a token?</button>
              <div class="ambar-tooltip" id="tip-token" role="tooltip" popover="hint">Tokens are CSS custom properties every component reads.</div>
              <span class="state">Hover or focus</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-tooltip-touch">
          <h3 class="state-group__title" id="state-tooltip-touch">Touch</h3>
          <div class="state-samples">
            <div class="demo demo--center">
              <button class="ambar-button" type="button" data-variant="secondary" aria-label="About tokens" data-tooltip data-tooltip-trigger="tap" aria-describedby="tip-icon">${icon(infoIcon)}</button>
              <div class="ambar-tooltip" id="tip-icon" role="tooltip" popover="hint">Tap this info button to open the hint. Keep aria-label on icon-only triggers.</div>
              <span class="state">Tap info</span>
            </div>
            <div class="demo demo--center">
              <button id="demo-delete" class="ambar-button" type="button" data-variant="danger" data-icon-only aria-label="Delete workspace" data-tooltip aria-describedby="tip-delete" data-demo-delete="demo-delete-status">${icon(trashIcon)}</button>
              <div class="ambar-tooltip" id="tip-delete" role="tooltip" popover="hint">Long press on touch to read this instead of deleting.</div>
              <span class="state">Long press · <span id="demo-delete-status" role="status" aria-live="polite">0 deletes</span></span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Link the trigger to the tooltip with <code>aria-describedby</code>.</p></header>
      <pre class="snippet" data-label="Tooltip HTML example"><code>&lt;button class="ambar-button" type="button" data-tooltip aria-describedby="tip-save"&gt;Save&lt;/button&gt;
&lt;div class="ambar-tooltip" id="tip-save" role="tooltip" popover="hint"&gt;Saves changes to the workspace.&lt;/div&gt;
&lt;!-- info-only touch trigger: add data-tooltip-trigger="tap" --&gt;
&lt;!-- other triggers: long press opens on touch; a normal tap runs the action --&gt;</code></pre>
    </section>

    ${tokenTable("tooltip")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Mark the trigger with <code>data-tooltip</code>, give the bubble <code>role="tooltip"</code> and link them with <code>aria-describedby</code>.</li>
        <li><code>popover="hint"</code> provides native light dismiss; Esc dismisses the tooltip and resets the hover or focus state.</li>
        <li>On touch, info-only triggers with <code>data-tooltip-trigger="tap"</code> open on tap; other triggers open on long press while a normal tap runs the action. Tapping outside closes the bubble in every fallback.</li>
        <li>Icon-only triggers keep an <code>aria-label</code> because the visual icon has no text alternative.</li>
        <li>Triggers and tooltips must share the same DOM document; Shadow DOM is not supported by the kit CSS.</li>
      </ul>
    </section>`,
};
