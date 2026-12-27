import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import inboxIcon from "lucide-static/icons/inbox.svg?raw";
import folderOpenIcon from "lucide-static/icons/folder-open.svg?raw";
import plusIcon from "lucide-static/icons/plus.svg?raw";

export default {
  group: "Feedback",
  order: 180,
  title: "Empty State",
  summary: "Centered icon, heading, text and optional action for cards or page areas.",
  content: `
    <pre class="snippet" data-label="Empty State import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/card.css";
import "@gemakit/ambar/empty.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Use the same markup as a page area or inside a Card; choose the heading level that fits the page.</p></header>
      <div class="preview-stage">
        <div class="ambar-empty">
          <span class="ambar-empty__icon" aria-hidden="true">${icon(inboxIcon)}</span>
          <h3 class="ambar-empty__title">No projects yet</h3>
          <p class="ambar-empty__text">Create a project to organize reviews and approvals in one place.</p>
          <div class="ambar-empty__actions">
            <button class="ambar-button" type="button">${icon(plusIcon)}Create project</button>
          </div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Empty state works standalone as a page area, inside a Card or without an action.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-empty-area">
          <h3 class="state-group__title" id="state-empty-area">Empty State</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-empty">
                <span class="ambar-empty__icon" aria-hidden="true">${icon(folderOpenIcon)}</span>
                <h3 class="ambar-empty__title">No shared folders</h3>
                <p class="ambar-empty__text">Shared folders appear here after a teammate invites you.</p>
                <div class="ambar-empty__actions">
                  <button class="ambar-button" type="button" data-variant="secondary" data-size="sm">Request access</button>
                </div>
              </div>
              <span class="state">Page area</span>
            </div>
            <div class="demo">
              <article class="ambar-card">
                <div class="ambar-empty">
                  <span class="ambar-empty__icon" aria-hidden="true">${icon(inboxIcon)}</span>
                  <h3 class="ambar-empty__title">No open reviews</h3>
                  <p class="ambar-empty__text">New review requests will show up in this card.</p>
                  <div class="ambar-empty__actions">
                    <button class="ambar-button" type="button" data-variant="secondary" data-size="sm">Invite reviewer</button>
                  </div>
                </div>
              </article>
              <span class="state">Inside Card</span>
            </div>
            <div class="demo">
              <div class="ambar-empty">
                <span class="ambar-empty__icon" aria-hidden="true">${icon(folderOpenIcon)}</span>
                <h3 class="ambar-empty__title">No results</h3>
                <p class="ambar-empty__text">Try a shorter search or clear the active filters.</p>
              </div>
              <span class="state">Without action</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Wrap it in a Card or drop the wrapper to use it as a page area.</p></header>
      <pre class="snippet" data-label="Empty State HTML example"><code>&lt;article class="ambar-card"&gt;
  &lt;div class="ambar-empty"&gt;
    &lt;span class="ambar-empty__icon" aria-hidden="true"&gt;
      ${iconCode(inboxIcon)}
    &lt;/span&gt;
    &lt;h3 class="ambar-empty__title"&gt;No projects yet&lt;/h3&gt;
    &lt;p class="ambar-empty__text"&gt;Create a project to organize reviews and approvals.&lt;/p&gt;
    &lt;div class="ambar-empty__actions"&gt;
      &lt;button class="ambar-button" type="button"&gt;Create project&lt;/button&gt;
    &lt;/div&gt;
  &lt;/div&gt;
&lt;/article&gt;</code></pre>
    </section>

    ${tokenTable("empty")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Use a real heading for the title and choose its level to match the surrounding page hierarchy.</li>
        <li>Mark the decorative icon wrapper <code>aria-hidden="true"</code>; the heading and text carry the message.</li>
        <li>The action is optional; omit the actions wrapper when there is nothing to do.</li>
        <li>Use it inside a Card or directly in a page area; the component stays centered in both.</li>
      </ul>
    </section>`,
};
