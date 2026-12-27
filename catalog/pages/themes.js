export default {
  group: "Foundations",
  order: 30,
  title: "Themes",
  summary: "Dark OLED is the default theme; light and dark scopes can nest through data-theme on any container.",
  content: `
    <section class="page-section" aria-labelledby="nested-title">
      <header class="section-head"><h2 id="nested-title">Nested theme</h2><p>A theme scope nested inside the opposite theme. The topbar switch echoes here, so tokens resolve again at this boundary.</p></header>
      <div class="nested-scope" id="nested-scope" data-theme="light" data-nested-scope>
        <p class="nested-note" id="nested-note" data-nested-note>Light scope inside a dark page.</p>
        <div class="nested-row">
          <button class="ambar-button" type="button" data-variant="secondary">Save changes</button>
          <div class="ambar-field nested-field">
            <label class="ambar-field__label" for="nested-email">Email</label>
            <input class="ambar-input" id="nested-email" type="email" placeholder="name@studio.dev" data-focus>
          </div>
          <label class="ambar-checkbox">
            <input class="ambar-checkbox__input" type="checkbox" checked>
            <span class="ambar-checkbox__box" aria-hidden="true"></span>
            <span class="ambar-checkbox__label">Weekly digest</span>
          </label>
        </div>
      </div>
    </section>`,
};
