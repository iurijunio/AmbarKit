export default {
  group: "Foundations",
  order: 10,
  title: "Type",
  summary: "Poppins at three weights, from display to caption, with a system fallback when the optional font is absent.",
  content: `
    <section class="page-section" aria-labelledby="type-scale-title">
      <header class="section-head"><h2 id="type-scale-title">Type scale</h2><p>Each row pairs a role with its size and line-height token. Display, title and heading use medium weight; body and captions stay regular.</p></header>
      <div class="type-scale">
        <div class="type-row">
          <span class="type-label">Display · 36</span>
          <p class="type-display">Build once, theme everywhere.</p>
        </div>
        <div class="type-row">
          <span class="type-label">Title · 22</span>
          <p class="type-title">Design tokens</p>
        </div>
        <div class="type-row">
          <span class="type-label">Heading · 18</span>
          <p class="type-heading">Component states</p>
        </div>
        <div class="type-row">
          <span class="type-label">Body · 16</span>
          <p class="type-body">Ambar ships plain CSS and HTML attributes, so the same markup works in Angular, React, Vue or static pages. A token change cascades to every component that reads it.</p>
        </div>
        <div class="type-row">
          <span class="type-label">Small · 14</span>
          <p class="type-small">Hints and secondary copy stay readable in both themes without relying on color alone.</p>
        </div>
        <div class="type-row">
          <span class="type-label">Caption · 12</span>
          <p class="type-caption">Required fields · selected state</p>
        </div>
      </div>
    </section>`,
};
