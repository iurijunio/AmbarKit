# Ambar

Ambar is a flat CSS UI kit built from semantic design tokens, with eighteen native-first components: button, input, textarea, field, select, checkbox, radio, switch, card, dialog, tooltip, spinner, skeleton, progress, badge, alert, toast and empty state. It ships as plain CSS with no build step, plus small ESM modules for tooltip and toast behavior and a dialog fallback. The current version is `0.0.0` and is not published on npm yet: install it from a local checkout or packed tarball, not from the npm registry.

## Quick start

```bash
npm install ./path/to/AmbarKit
```

```js
import "@gemakit/ambar/index.css";
import "@gemakit/ambar/fonts.css"; // optional Poppins
```

`index.css` imports the tokens and every component stylesheet. Fonts are separate so you can use your own typeface.

For one component, import the tokens and that component only:

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
```

```html
<button class="ambar-button" type="button">Save changes</button>
<button class="ambar-button" type="button" data-variant="secondary">Cancel</button>
```

The optional self-hosted Poppins files are exposed through the same package:

```js
import "@gemakit/ambar/fonts.css";
```

## Themes

Dark is the default. Set `data-theme="light"` or `data-theme="dark"` on any element; nested scopes resolve the theme tokens again at that boundary.

```html
<html data-theme="light">
  <body>
    <button class="ambar-button" type="button">Save changes</button>
    <section data-theme="dark">
      <button class="ambar-button" type="button" data-variant="secondary">Nested dark action</button>
    </section>
  </body>
</html>
```

Amber is the single accent colour: primary buttons, checked or indeterminate checkboxes, checked radios, selected cards and focus states. Text over amber uses the near-black primary label token in both themes. Danger and success use red and green for their named purposes.

Only input, select, textarea, unchecked checkbox and unchecked radio have a line at rest, in the muted text colour. Everything else is borderless; focus, invalid fields and selected cards use lines, and checked or indeterminate checkboxes and checked radios stay amber without a grey line. In dark, focus is amber-400 on neutral components and `--ambar-color-focus-on-primary` (amber-700) on amber fills; in light, both use amber-700.

### Changing the accent

Override the five amber primitives in an unlayered `:root` rule; unlayered CSS wins over the kit's `@layer ambar` tokens.

```css
:root {
  --ambar-amber-300: #5eead4; /* dark primary hover */
  --ambar-amber-400: #2dd4bf; /* primary base, dark border and dark focus */
  --ambar-amber-500: #14b8a6; /* dark active and light hover */
  --ambar-amber-600: #0d9488; /* light active */
  --ambar-amber-700: #0f766e; /* light border and focus, focus on amber fills */
}
```

The values above are an example. Check readable contrast in both themes after changing them.

## Components

Component markup, states and behavior live in [docs/components.md](docs/components.md).

| Component | CSS import | JavaScript |
| --- | --- | --- |
| Button | `@gemakit/ambar/button.css` | No |
| Input | `@gemakit/ambar/input.css` | No |
| [Textarea](docs/components.md#textarea) | `@gemakit/ambar/textarea.css` | No |
| Field | `@gemakit/ambar/field.css` | No |
| Select | `@gemakit/ambar/select.css` | No |
| Checkbox | `@gemakit/ambar/checkbox.css` | No |
| [Radio](docs/components.md#radio) | `@gemakit/ambar/radio.css` | No |
| [Switch](docs/components.md#switch) | `@gemakit/ambar/switch.css` | No |
| Card | `@gemakit/ambar/card.css` | No |
| [Dialog](docs/components.md#dialog) | `@gemakit/ambar/dialog.css` | Optional fallback: `registerDialog()` for browsers without `commandfor`/`closedby` |
| [Tooltip](docs/components.md#tooltip) | `@gemakit/ambar/tooltip.css` | Yes: `registerTooltip()` |
| [Spinner](docs/components.md#loading-states) | `@gemakit/ambar/spinner.css` | No |
| [Skeleton](docs/components.md#loading-states) | `@gemakit/ambar/skeleton.css` | No |
| [Progress](docs/components.md#loading-states) | `@gemakit/ambar/progress.css` | No |
| [Badge](docs/components.md#badge) | `@gemakit/ambar/badge.css` | No |
| [Alert](docs/components.md#alert) | `@gemakit/ambar/alert.css` | No |
| [Toast](docs/components.md#toast) | `@gemakit/ambar/toast.css` | Yes: `toast()` |
| [Empty State](docs/components.md#empty-state) | `@gemakit/ambar/empty.css` | No |

`@gemakit/ambar/tokens.css` supplies the shared tokens; every component stylesheet works with it alone. `@gemakit/ambar/index.css` combines tokens and all eighteen components. `@gemakit/ambar/fonts.css` is optional.

On coarse pointer devices, button, input and select accept `data-size` (`sm`, `md`, `lg`) at 32/40/48 px, with 16 px field text; desktop keeps 28/34/42 px. Textarea uses the same 16 px field text on touch. Small and medium buttons, checkboxes, radios and switches keep 44×44 px hit areas; large buttons do not get an extra hit area. Small or medium buttons and switches need at least 10 px (`--ambar-spacing-sm`) between them. A narrow button's hit area extends past its visible edge, so leave about 10 px at viewport edges and inside scroll or overflow containers.

## Icons

The published package ships the `.ambar-icon` contract plus a few inline SVG paths in `toast.js`; it does not ship icon files. Any inline SVG with `class="ambar-icon"` renders at 16 px in `sm` and `md` controls and 20 px in `lg` controls. It inherits colour, ignores pointer events and keeps its own stroke width. Decorative icons use `aria-hidden="true"`; icon-only controls need an `aria-label`.

Use `.ambar-icon` inside a Button (leading, trailing or with `data-icon-only`), an Input group or a Dialog header close button. Button treats `data-icon-only="false"` as absent. An Input group overlays icons and an optional ghost icon-only action on the input.

The input fills the group and keeps its own height, focus, invalid and disabled states. The group action button is 28 px wide on desktop and 44 px wide on touch. The input reserves that width plus a 6 px gap. Inside a `.ambar-field`, the coarse pointer gap is 6 px so the action target stays off the label and hint. A dialog with a header close button should put `autofocus` on its first form field.

```html
<button class="ambar-button" type="button">
  <svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24">…</svg>
  Save changes
</button>
<button class="ambar-button" type="button" data-variant="ghost" data-icon-only aria-label="Close">
  <svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24">…</svg>
</button>
```

The official Lucide packages work without a wrapper; install the one for your framework and keep the single-icon imports tree-shakeable:

```bash
npm install @lucide/angular
npm install lucide-react
npm install @lucide/vue
```

Angular (`@lucide/angular`, standalone component):

```ts
import { Component } from "@angular/core";
import { LucideFileText } from "@lucide/angular";

@Component({
  selector: "app-save",
  imports: [LucideFileText],
  template: `<button class="ambar-button" type="button"><svg lucideFileText class="ambar-icon" aria-hidden="true"></svg> Save changes</button>`,
})
export class SaveButton {}
```

React (`lucide-react`):

```jsx
import { Save } from "lucide-react";

export function SaveButton() {
  return (
    <button className="ambar-button" type="button">
      <Save className="ambar-icon" aria-hidden="true" />
      Save changes
    </button>
  );
}
```

Vue (`@lucide/vue`):

```vue
<script setup>
import { Save } from "@lucide/vue";
</script>

<template>
  <button class="ambar-button" type="button">
    <Save class="ambar-icon" aria-hidden="true" />
    Save changes
  </button>
</template>
```

## JavaScript registration

Both modules are dependency-free ESM. Importing them does not access `document` or `window`, so they are safe to import during server-side rendering. Register them in the browser after the DOM exists (for example in a mount lifecycle) and call the returned cleanup when the owning UI is removed.

```js
import { registerTooltip } from "@gemakit/ambar/tooltip.js";
import { registerDialog } from "@gemakit/ambar/dialog.js";

const stopTooltip = registerTooltip();
const stopDialog = registerDialog();

// later, on teardown
stopTooltip();
stopDialog();
```

- `registerTooltip()` is required for tooltip hover/focus behavior, placement, Esc dismissal and the `popover="manual"` fallback when `popover="hint"` is unsupported.
- `registerDialog()` is only needed as a fallback. It installs command handling only when `commandForElement` is missing, and backdrop/`closedby` handling only when `closedBy` is missing. Calling it in every browser is safe: it adds only what is missing and never handles the same event twice.
- Both are idempotent per document, share one registration through `Symbol.for`, and return a cleanup function. Call every cleanup when the last mount unmounts.
- When `document` or `window` is unavailable, both functions return a no-op cleanup.

## Angular, React and Vue

Ambar uses native HTML elements and attributes, so no framework wrapper is needed. Put the stylesheet imports in the app's global stylesheet or entry module.

- **Angular**: regular attributes work as written (`commandfor`, `closedby`, `data-tooltip=""`). Reactive forms use `[formGroup]`/`formControlName`; register in `ngOnInit` and clean up in `ngOnDestroy`.
- **React**: use `className` and `htmlFor`. Pass DOM attributes as strings (`command="show-modal"`, `closedby="any"`, `data-variant="secondary"`, `data-tooltip=""`); bind dynamic ids with `commandfor={dialogId}`. React 19's DOM types already type `closedby` but omit `command` and `commandfor`; declare the two missing attributes locally if TypeScript reports them:

```ts
import "react";

declare module "react" {
  interface ButtonHTMLAttributes<T> {
    command?: string;
    commandfor?: string;
  }
}
```

Register once in `useEffect`; React StrictMode's mount/unmount cycle is safe because cleanup is returned:

```jsx
import { useEffect } from "react";
import { registerTooltip } from "@gemakit/ambar/tooltip.js";
import { registerDialog } from "@gemakit/ambar/dialog.js";

useEffect(() => {
  const stopTooltip = registerTooltip();
  const stopDialog = registerDialog();
  return () => {
    stopTooltip();
    stopDialog();
  };
}, []);
```

- **Vue**: use `v-model`, `@submit.prevent` and dynamic bindings such as `:commandfor="dialogId"`, `:id="tipId"` and `:aria-describedby="tipId"`. Register in `onMounted` and clean up in `onUnmounted`.

```js
import { onMounted, onUnmounted } from "vue";
import { registerTooltip } from "@gemakit/ambar/tooltip.js";
import { registerDialog } from "@gemakit/ambar/dialog.js";

let cleanups = [];
onMounted(() => {
  cleanups = [registerTooltip(), registerDialog()];
});
onUnmounted(() => {
  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];
});
```

The repository proves these bindings, cleanup paths, dialog fallback and tooltip behavior in `tests/frameworks/` with Angular 22, React 19 and Vue 3 apps.

## CSS layers and Tailwind v4

Component and token rules live in `@layer ambar`; `fonts.css` holds unlayered `@font-face` rules. Without Tailwind, unlayered app CSS overrides the kit; if your app uses layers, declare its layer after `ambar`.

With Tailwind v4, declare the layer order before the imports so Ambar sits after Tailwind's base/components layers and before utilities:

```css
@layer theme, base, components, ambar, utilities;
@import "tailwindcss";
@import "@gemakit/ambar/index.css";
```

Tailwind utilities can then override component styles normally, while Tailwind's preflight does not erase kit styling.

## Browser support

Verified with Playwright in Chromium only (desktop, 320px layout, dark/light themes, coarse-pointer, prefers-contrast, forced-colors and reduced-motion emulation). Firefox, Safari and screen readers were not tested.

Native select styling uses `appearance: base-select` only inside `@supports`; other browsers keep the native picker. Tooltip has a `popover="manual"` fallback, and `registerDialog()` covers missing `commandfor`/`closedby` support. Colours come from tokens, except `transparent` and system colour keywords used in forced-colors mode.

## Gzip sizes

Measured with Node `zlib` gzip level 9; budgets live in `tests/size.spec.js`.

| File | Gzip bytes |
| --- | ---: |
| `src/foundations/tokens.css` | 2,940 |
| `src/index.css` (imports resolved) | 13,811 |
| `src/foundations/fonts.css` | 468 |
| `src/components/button/button.css` | 1,461 |
| `src/components/input/input.css` | 1,336 |
| `src/components/textarea/textarea.css` | 944 |
| `src/components/field/field.css` | 487 |
| `src/components/select/select.css` | 1,209 |
| `src/components/checkbox/checkbox.css` | 1,468 |
| `src/components/radio/radio.css` | 1,495 |
| `src/components/switch/switch.css` | 1,757 |
| `src/components/card/card.css` | 1,209 |
| `src/components/dialog/dialog.css` | 840 |
| `src/components/tooltip/tooltip.css` | 954 |
| `src/components/spinner/spinner.css` | 716 |
| `src/components/skeleton/skeleton.css` | 595 |
| `src/components/progress/progress.css` | 835 |
| `src/components/badge/badge.css` | 726 |
| `src/components/alert/alert.css` | 791 |
| `src/components/toast/toast.css` | 1,314 |
| `src/components/empty/empty.css` | 749 |
| `src/components/tooltip/tooltip.js` | 3,908 |
| `src/components/dialog/dialog.js` | 1,465 |
| `src/components/toast/toast.js` | 3,421 |

## Development

```bash
npm install
npm test                  # main Playwright suite
npm run cycles            # circular CSS/JS import check
npm run build:catalog     # build the catalog into dist/
npm run test:frameworks   # pack, install and prove Angular, React and Vue apps
```

`npm run test:frameworks` packs the current source, installs that tarball in the Angular, React and Vue apps under `tests/frameworks/`, type-checks/builds them and runs the shared Playwright spec. Angular 22 requires Node `^22.22.3 || ^24.15.0 || >=26`; the script re-executes under a compatible `node` found on `PATH`, or exits with a clear message when none exists.

## License

MIT. See `LICENSE` and `THIRD_PARTY_NOTICES.md`; Poppins files are under the SIL Open Font License in `src/foundations/fonts/OFL.txt`.
