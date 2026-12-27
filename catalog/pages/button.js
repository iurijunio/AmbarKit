import { tokenTable } from "../tokens.js";

export default {
  group: "Controls",
  order: 40,
  title: "Button",
  summary: "Primary, secondary, ghost and danger actions on native buttons or links, with three heights.",
  content: `
    <pre class="snippet" data-label="Button import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";</code></pre>
    <section class="page-section" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Real buttons and a link: hover, focus or tab through them to see native states.</p></header>
      <div class="preview-stage">
        <button class="ambar-button" type="button">Save changes</button>
        <button class="ambar-button" type="button" data-variant="secondary">Cancel</button>
        <button class="ambar-button" type="button" data-variant="ghost">Skip setup</button>
        <a class="ambar-button" data-variant="secondary" href="#/foundations/color">Read docs</a>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Static previews use data-hover and data-focus; live focus uses :focus-visible.</p></header>
      <div class="states-grid">
        <div class="state-row" role="group" aria-label="Primary">
          <div class="demo"><button class="ambar-button" type="button">Save changes</button><span class="state">Primary · default</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-hover>Save changes</button><span class="state">Primary · hover</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-focus>Save changes</button><span class="state">Primary · focus</span></div>
          <div class="demo"><button class="ambar-button" type="button" disabled>Save changes</button><span class="state">Primary · disabled</span></div>
        </div>
        <div class="state-row" role="group" aria-label="Secondary">
          <div class="demo"><button class="ambar-button" type="button" data-variant="secondary">Cancel</button><span class="state">Secondary · default</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="secondary" data-hover>Cancel</button><span class="state">Secondary · hover</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="secondary" data-focus>Cancel</button><span class="state">Secondary · focus</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="secondary" disabled>Cancel</button><span class="state">Secondary · disabled</span></div>
        </div>
        <div class="state-row" role="group" aria-label="Ghost">
          <div class="demo"><button class="ambar-button" type="button" data-variant="ghost">Skip setup</button><span class="state">Ghost · default</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="ghost" data-hover>Skip setup</button><span class="state">Ghost · hover</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="ghost" data-focus>Skip setup</button><span class="state">Ghost · focus</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="ghost" disabled>Skip setup</button><span class="state">Ghost · disabled</span></div>
        </div>
        <div class="state-row" role="group" aria-label="Danger">
          <div class="demo"><button class="ambar-button" type="button" data-variant="danger">Delete workspace</button><span class="state">Danger · default</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="danger" data-hover>Delete workspace</button><span class="state">Danger · hover</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="danger" data-focus>Delete workspace</button><span class="state">Danger · focus</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-variant="danger" disabled>Delete workspace</button><span class="state">Danger · disabled</span></div>
        </div>
        <div class="state-row" role="group" aria-label="Link and sizes">
          <div class="demo"><a class="ambar-button" data-variant="secondary" href="#/foundations/color">Read docs</a><span class="state">Link · secondary</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-size="sm">Small</button><span class="state">Size sm</span></div>
          <div class="demo"><button class="ambar-button" type="button">Medium</button><span class="state">Size md</span></div>
          <div class="demo"><button class="ambar-button" type="button" data-size="lg">Large</button><span class="state">Size lg</span></div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Copy the markup and adjust the variant or size data attributes.</p></header>
      <pre class="snippet" data-label="Button HTML example"><code>&lt;button class="ambar-button" type="button"&gt;Save changes&lt;/button&gt;
&lt;button class="ambar-button" data-variant="secondary" type="button"&gt;Cancel&lt;/button&gt;
&lt;a class="ambar-button" data-variant="ghost" href="/docs"&gt;Docs&lt;/a&gt;
&lt;button class="ambar-button" data-variant="danger" type="button"&gt;Delete&lt;/button&gt;</code></pre>
    </section>

    ${tokenTable("button")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Use a native <code>&lt;button type="button"&gt;</code> for actions and an <code>&lt;a href&gt;</code> for navigation; both share the same variants.</li>
        <li><code>:focus-visible</code> adds the 2px focus line touching the button; <code>data-focus</code> is only a static preview.</li>
        <li>Disabled controls use native <code>disabled</code> or <code>aria-disabled="true"</code>; the CSS drops pointer events and keeps readable contrast.</li>
        <li><code>data-variant</code> changes the role styling and <code>data-size</code> changes height; write clear action labels.</li>
      </ul>
    </section>`,
};
