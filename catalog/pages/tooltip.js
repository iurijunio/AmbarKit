import { tokenTable } from "../tokens.js";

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
    <section class="page-section" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Hover or focus the trigger; the bubble stays open while you move onto it and Esc dismisses it.</p></header>
      <div class="preview-stage preview-stage--center">
        <button class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="tip-live">What is a token?</button>
        <div class="ambar-tooltip" id="tip-live" role="tooltip" popover="hint">Tokens are CSS custom properties every component reads.</div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Triggers keep their own text; icon-only triggers need an <code>aria-label</code>.</p></header>
      <div class="states-grid">
        <div class="state-row">
        <div class="demo demo--center">
          <button class="ambar-button" type="button" data-variant="secondary" data-tooltip aria-describedby="tip-token">What is a token?</button>
          <div class="ambar-tooltip" id="tip-token" role="tooltip" popover="hint">Tokens are CSS custom properties every component reads.</div>
          <span class="state">Hover or focus · Esc dismisses</span>
        </div>
        <div class="demo demo--center">
          <button class="ambar-button" type="button" data-variant="secondary" aria-label="About tokens" data-tooltip aria-describedby="tip-icon">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 7.2v3.3M8 5.2v.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </button>
          <div class="ambar-tooltip" id="tip-icon" role="tooltip" popover="hint">Icon-only triggers keep an aria-label next to aria-describedby.</div>
          <span class="state">Icon-only trigger · aria-label</span>
        </div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Link the trigger to the tooltip with <code>aria-describedby</code>.</p></header>
      <pre class="snippet" data-label="Tooltip HTML example"><code>&lt;button class="ambar-button" type="button" data-tooltip aria-describedby="tip-save"&gt;Save&lt;/button&gt;
&lt;div class="ambar-tooltip" id="tip-save" role="tooltip" popover="hint"&gt;Saves changes to the workspace.&lt;/div&gt;
&lt;!-- icon-only trigger: keep aria-label="Help" on the button --&gt;</code></pre>
    </section>

    ${tokenTable("tooltip")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Mark the trigger with <code>data-tooltip</code>, give the bubble <code>role="tooltip"</code> and link them with <code>aria-describedby</code>.</li>
        <li><code>popover="hint"</code> provides native light dismiss; Esc dismisses the tooltip and resets the hover or focus state.</li>
        <li>Triggers open on hover and <code>:focus-visible</code>; touch taps are ignored, so never hide essential instructions only in a tooltip.</li>
        <li>Icon-only triggers keep an <code>aria-label</code> because the visual icon has no text alternative.</li>
        <li>Triggers and tooltips must share the same DOM document; Shadow DOM is not supported by the kit CSS.</li>
      </ul>
    </section>`,
};
