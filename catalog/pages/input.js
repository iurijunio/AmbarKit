import { tokenTable } from "../tokens.js";
import { icon, iconCode } from "../icon.js";
import searchIcon from "lucide-static/icons/search.svg?raw";
import xIcon from "lucide-static/icons/x.svg?raw";
import lockIcon from "lucide-static/icons/lock.svg?raw";
import eyeIcon from "lucide-static/icons/eye.svg?raw";
import eyeOffIcon from "lucide-static/icons/eye-off.svg?raw";

export default {
  group: "Controls",
  order: 50,
  title: "Input",
  summary: "Native text-like inputs with default, hover, focus, invalid and disabled states, plus icon and action groups.",
  content: `
    <pre class="snippet" data-label="Input import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/input.css";</code></pre>
    <section class="page-section page-panel" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>Type into the search field, clear it, or toggle the password visibility.</p></header>
      <div class="preview-stage preview-stage--field">
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-search">Search workspaces</label>
          <div class="ambar-input-group">
            ${icon(searchIcon)}
            <input class="ambar-input" id="live-search" name="live-search" type="search" value="amber studio">
            <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear search" data-demo-clear="live-search">${icon(xIcon)}</button>
          </div>
          <p class="ambar-field__hint" id="live-search-hint">The clear button empties the field and returns focus to it.</p>
        </div>
        <div class="ambar-field">
          <label class="ambar-field__label" for="live-password">Password</label>
          <div class="ambar-input-group">
            ${icon(lockIcon)}
            <input class="ambar-input" id="live-password" name="live-password" type="password" value="amber-studio" autocomplete="current-password">
            <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Show password" data-demo-password="live-password">
              ${icon(eyeIcon, 'data-password-icon="show"')}
              ${icon(eyeOffIcon, 'data-password-icon="hide" style="display:none"')}
            </button>
          </div>
          <p class="ambar-field__hint" id="live-password-hint">Use the eye button to show or hide the password.</p>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Invalid styling follows <code>aria-invalid="true"</code> or native <code>:user-invalid</code>.</p></header>
      <div class="states-grid states-grid--wide">
        <section class="state-group" aria-labelledby="state-input-field">
          <h3 class="state-group__title" id="state-input-field">Field</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-name">Workspace name</label>
                <input class="ambar-input" id="in-name" name="workspace" type="text" value="Amber Studio" aria-describedby="in-name-hint">
                <p class="ambar-field__hint" id="in-name-hint">Shown in the title bar and on invitations.</p>
              </div>
              <span class="state">Default</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-email">Billing email</label>
                <input class="ambar-input" id="in-email" name="billing" type="email" value="billing@studio.dev" data-hover aria-describedby="in-email-hint">
                <p class="ambar-field__hint" id="in-email-hint">Receipts and invoices go here.</p>
              </div>
              <span class="state">Hover</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-slug">Workspace slug</label>
                <input class="ambar-input" id="in-slug" name="slug" type="text" placeholder="e.g. amber-studio" data-focus aria-describedby="in-slug-hint">
                <p class="ambar-field__hint" id="in-slug-hint">Lowercase letters and hyphens only.</p>
              </div>
              <span class="state">Focus</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-id">Workspace ID</label>
                <input class="ambar-input" id="in-id" name="workspace-id" type="text" value="ws_8f2c41" disabled aria-describedby="in-id-hint">
                <p class="ambar-field__hint" id="in-id-hint">Assigned when the workspace is created.</p>
              </div>
              <span class="state">Disabled</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-invite">Invite email</label>
                <input class="ambar-input" id="in-invite" name="invite" type="email" value="mara@" aria-invalid="true" aria-describedby="in-invite-error">
                <p class="ambar-field__error" id="in-invite-error">Enter a complete email address, like mara@studio.dev.</p>
              </div>
              <span class="state">Error</span>
            </div>
          </div>
        </section>
        <section class="state-group" aria-labelledby="state-input-group">
          <h3 class="state-group__title" id="state-input-group">Group</h3>
          <div class="state-samples">
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-search">Search members</label>
                <div class="ambar-input-group">
                  ${icon(searchIcon)}
                  <input class="ambar-input" id="in-search" name="member-search" type="search" value="amber">
                </div>
                <p class="ambar-field__hint" id="in-search-hint">Leading icon sits inside the field box.</p>
              </div>
              <span class="state">Leading icon</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-action">Workspace slug</label>
                <div class="ambar-input-group">
                  <input class="ambar-input" id="in-action" name="slug-action" type="text" value="amber-studio">
                  <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear workspace slug" data-demo-clear="in-action">${icon(xIcon)}</button>
                </div>
                <p class="ambar-field__hint" id="in-action-hint">Trailing ghost icon-only action button.</p>
              </div>
              <span class="state">Trailing action</span>
            </div>
            <div class="demo">
              <div class="ambar-field">
                <label class="ambar-field__label" for="in-locked">Workspace ID</label>
                <div class="ambar-input-group">
                  ${icon(lockIcon)}
                  <input class="ambar-input" id="in-locked" name="locked-id" type="text" value="ws_8f2c41" disabled>
                </div>
                <p class="ambar-field__hint" id="in-locked-hint">Icons keep the muted field colour when disabled.</p>
              </div>
              <span class="state">Disabled icon</span>
            </div>
          </div>
        </section>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Pair the input with a label and hint; wrap icons and actions in a group.</p></header>
      <pre class="snippet" data-label="Input HTML example"><code>&lt;div class="ambar-field"&gt;
  &lt;label class="ambar-field__label" for="workspace"&gt;Workspace name&lt;/label&gt;
  &lt;div class="ambar-input-group"&gt;
    ${iconCode(searchIcon)}
    &lt;input class="ambar-input" id="workspace" name="workspace" type="text" aria-describedby="workspace-hint"&gt;
    &lt;button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear workspace name"&gt;
      ${iconCode(xIcon)}
    &lt;/button&gt;
  &lt;/div&gt;
  &lt;p class="ambar-field__hint" id="workspace-hint"&gt;Shown in the title bar.&lt;/p&gt;
&lt;/div&gt;</code></pre>
    </section>

    ${tokenTable("input")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Always pair the input with a visible <code>&lt;label for&gt;</code>; a placeholder is not a label.</li>
        <li>Use native <code>type</code> and <code>required</code> validation, then set <code>aria-invalid="true"</code> when an error is shown.</li>
        <li>Connect hint and error text to the input with <code>aria-describedby</code> and keep the message in text.</li>
        <li>Disabled fields use native <code>disabled</code> and keep readable text inside a neutral fill.</li>
        <li>Groups are visual only: the input fills the group and keeps its own states. Hide decorative icons and label icon-only actions.</li>
      </ul>
    </section>`,
};
