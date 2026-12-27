import { tokenTable } from "../tokens.js";

export default {
  group: "Surfaces",
  order: 90,
  title: "Card",
  summary: "Default, selected and interactive surfaces with optional actions and a check badge.",
  content: `
    <pre class="snippet" data-label="Card import example"><code>import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/card.css";</code></pre>
    <section class="page-section" aria-labelledby="preview-title">
      <header class="section-head"><h2 id="preview-title">Live preview</h2><p>An interactive card is a real link; hover or focus it to see the state.</p></header>
      <div class="preview-stage preview-stage--cards">
        <a class="ambar-card" data-interactive="true" href="#/components/dialog">
          <div class="ambar-card__header"><h3 class="ambar-card__title">Billing settings</h3></div>
          <p class="ambar-card__body">Update the payment method and download past invoices.</p>
          <p class="ambar-card__meta">Opens settings</p>
        </a>
      </div>
    </section>

    <section class="page-section" aria-labelledby="states-title">
      <header class="section-head"><h2 id="states-title">States</h2><p>Selected cards pair an amber state line with a text badge so state never relies on color alone.</p></header>
      <div class="states-grid states-grid--cards">
        <div class="state-row">
        <div class="demo">
          <article class="ambar-card">
            <div class="ambar-card__header"><h3 class="ambar-card__title">Starter</h3></div>
            <p class="ambar-card__body">One workspace for a solo builder, with community support.</p>
            <p class="ambar-card__meta">Free forever · 1 seat</p>
            <div class="ambar-card__actions">
              <button class="ambar-button" type="button" data-variant="secondary">Compare</button>
              <button class="ambar-button" type="button">Choose Starter</button>
            </div>
          </article>
          <span class="state">Default</span>
        </div>
        <div class="demo">
          <article class="ambar-card" data-selected="true">
            <div class="ambar-card__header">
              <h3 class="ambar-card__title">Team</h3>
              <span class="ambar-card__badge"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Selected</span>
            </div>
            <p class="ambar-card__body">Shared components, review history and priority support for teams.</p>
            <p class="ambar-card__meta">$12 per editor / month</p>
            <div class="ambar-card__actions">
              <button class="ambar-button" type="button" data-variant="secondary">Compare</button>
              <button class="ambar-button" type="button">Manage plan</button>
            </div>
          </article>
          <span class="state">Selected · amber line, check and label</span>
        </div>
        <div class="demo">
          <a class="ambar-card" data-interactive="true" data-hover href="#/components/dialog">
            <div class="ambar-card__header"><h3 class="ambar-card__title">Billing settings</h3></div>
            <p class="ambar-card__body">Update the payment method and download past invoices.</p>
            <p class="ambar-card__meta">Opens settings</p>
          </a>
          <span class="state">Interactive · hover</span>
        </div>
        <div class="demo">
          <a class="ambar-card" data-interactive="true" data-focus href="#/components/card">
            <div class="ambar-card__header"><h3 class="ambar-card__title">Usage limits</h3></div>
            <p class="ambar-card__body">Review seats, storage and monthly request counts.</p>
            <p class="ambar-card__meta">Opens usage</p>
          </a>
          <span class="state">Interactive · focus</span>
        </div>
        </div>
      </div>
    </section>

    <section class="page-section" aria-labelledby="snippet-title">
      <header class="section-head"><h2 id="snippet-title">HTML</h2><p>Use an article for static cards and an anchor for whole-card navigation.</p></header>
      <pre class="snippet" data-label="Card HTML example"><code>&lt;article class="ambar-card" data-selected="true"&gt;
  &lt;div class="ambar-card__header"&gt;
    &lt;h3 class="ambar-card__title"&gt;Team&lt;/h3&gt;
    &lt;span class="ambar-card__badge"&gt;&lt;svg viewBox="0 0 12 12" aria-hidden="true"&gt;&lt;path d="M2.5 6.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/&gt;&lt;/svg&gt;Selected&lt;/span&gt;
  &lt;/div&gt;
  &lt;p class="ambar-card__body"&gt;Shared components and review history.&lt;/p&gt;
  &lt;p class="ambar-card__meta"&gt;$12 per editor / month&lt;/p&gt;
&lt;/article&gt;</code></pre>
    </section>

    ${tokenTable("card")}

    <section class="page-section" aria-labelledby="a11y-title">
      <header class="section-head"><h2 id="a11y-title">Accessibility notes</h2></header>
      <ul class="notes-list">
        <li>Use <code>&lt;article&gt;</code> for static cards; use an <code>&lt;a&gt;</code> or <code>&lt;button&gt;</code> with <code>data-interactive="true"</code> only when the whole card is actionable.</li>
        <li>Selected cards show an amber state line plus a visible <code>Selected</code> badge; the badge is hidden when <code>data-selected</code> is absent.</li>
        <li>Interactive cards use <code>:focus-visible</code>; keep a descriptive title as the accessible name.</li>
        <li>Do not nest a second interactive control inside an interactive card link.</li>
      </ul>
    </section>`,
};
