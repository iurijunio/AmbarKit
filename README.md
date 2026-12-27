# Ambar

Ambar is a flat CSS UI kit built from semantic design tokens, with sixteen native-first components: button, input, field, select, checkbox, switch, card, dialog, tooltip, spinner, skeleton, progress, badge, alert, toast and empty state. It ships as plain CSS with no build step, plus small ESM modules for tooltip and toast behavior and a dialog fallback. The current version is `0.0.0` and is not published on npm yet: install it from a local checkout or packed tarball, not from the npm registry.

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

Amber is the single accent colour: primary buttons, checked or indeterminate checkboxes, selected cards and focus states. Text over amber uses the near-black primary label token in both themes. Danger and success use red and green for their named purposes.

Only input, select and unchecked checkbox have a line at rest, in the muted text colour. Everything else is borderless; focus, invalid fields and selected cards use lines, and checked or indeterminate checkboxes stay amber without a grey line. In dark, focus is amber-400 on neutral components and `--ambar-color-focus-on-primary` (amber-700) on amber fills; in light, both use amber-700.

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

| Component | CSS import | JavaScript |
| --- | --- | --- |
| Button | `@gemakit/ambar/button.css` | No |
| Input | `@gemakit/ambar/input.css` | No |
| Field | `@gemakit/ambar/field.css` | No |
| Select | `@gemakit/ambar/select.css` | No |
| Checkbox | `@gemakit/ambar/checkbox.css` | No |
| Switch | `@gemakit/ambar/switch.css` | No |
| Card | `@gemakit/ambar/card.css` | No |
| Dialog | `@gemakit/ambar/dialog.css` | Optional fallback: `registerDialog()` for browsers without `commandfor`/`closedby` |
| Tooltip | `@gemakit/ambar/tooltip.css` | Yes: `registerTooltip()` |
| Spinner | `@gemakit/ambar/spinner.css` | No |
| Skeleton | `@gemakit/ambar/skeleton.css` | No |
| Progress | `@gemakit/ambar/progress.css` | No |
| Badge | `@gemakit/ambar/badge.css` | No |
| Alert | `@gemakit/ambar/alert.css` | No |
| Toast | `@gemakit/ambar/toast.css` | Yes: `toast()` |
| Empty State | `@gemakit/ambar/empty.css` | No |

`@gemakit/ambar/tokens.css` supplies the shared tokens; every component stylesheet works with it alone. `@gemakit/ambar/index.css` combines tokens and all sixteen components. `@gemakit/ambar/fonts.css` is optional.

On coarse pointer devices, button, input and select accept `data-size` (`sm`, `md`, `lg`) at 32/40/48 px, with 16 px field text; desktop keeps 28/34/42 px. Small and medium buttons, checkboxes and switches keep 44×44 px hit areas; large buttons do not get an extra hit area. Small or medium buttons and switches need at least 10 px (`--ambar-spacing-sm`) between them. A narrow button's hit area extends past its visible edge, so leave about 10 px at viewport edges and inside scroll or overflow containers.

Dialog markup uses native `<button commandfor command>` and `<dialog closedby>` attributes:

```html
<button class="ambar-button" type="button" commandfor="invite-dialog" command="show-modal">
  Open invite dialog
</button>
<dialog class="ambar-dialog" id="invite-dialog" closedby="any" aria-labelledby="invite-title">
  <h2 class="ambar-dialog__title" id="invite-title">Invite teammate</h2>
  <p class="ambar-dialog__body">They get editor access to the workspace.</p>
  <div class="ambar-dialog__footer">
    <button class="ambar-button" type="button" data-variant="secondary" commandfor="invite-dialog" command="close">
      Cancel
    </button>
  </div>
</dialog>
```

Tooltip markup links a trigger to a `popover="hint"` bubble:

```html
<button class="ambar-button" type="button" data-tooltip aria-describedby="save-tip">Save</button>
<div class="ambar-tooltip" id="save-tip" role="tooltip" popover="hint">Saves changes to the workspace.</div>
```

On touch, an info-only trigger marked with `data-tooltip-trigger="tap"` opens the bubble on a single tap. Any other trigger opens on a long press of about 500 ms without running its action; a normal tap runs the action and shows no tooltip. Tapping outside or pressing Esc dismisses the bubble, including in the manual and no-Popover fallbacks.

### Switch

Switch styles a native checkbox with `role="switch"` in a label; off is neutral, on is amber and touch keeps a 44 px target. The icon version puts two `aria-hidden` `.ambar-icon` SVGs in the track, first unchecked and second checked. The thumb marks the active one and stays neutral for equal choices. Use `aria-invalid` with `aria-describedby` and native `disabled`; motion and contrast follow the shared tokens.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/switch.css";
```
```html
<label class="ambar-switch"><input class="ambar-switch__input" type="checkbox" role="switch" name="digest" checked><span class="ambar-switch__track" aria-hidden="true"><span class="ambar-switch__thumb"></span></span><span class="ambar-switch__label">Weekly digest</span></label>
```

## Loading states

Spinner, Skeleton and Progress are CSS only and need no JavaScript module.

Inside a Button that already has text, mark the spinner `aria-hidden="true"` and set `aria-busy="true"` on the Button. A standalone spinner uses `role="status"` with visible loading text. Sizes are `sm`, `md` and `lg` through `data-size`. Inside a `data-size="lg"` Button, an unsized spinner matches the 20 px leading icon; an explicit `data-size` on the spinner wins. `aria-busy` does not block a second click, so disable the Button or guard the submit handler.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/spinner.css";
```
```html
<button class="ambar-button" type="button" aria-busy="true">
  <span class="ambar-spinner" aria-hidden="true"></span>
  Saving
</button>
<span class="ambar-spinner" role="status">Loading…</span>
<span class="ambar-spinner" data-size="lg" role="status">Loading…</span>
```

Skeleton shapes are decorative and always `aria-hidden="true"`. Set `aria-busy="true"` on the loading container, and place `.ambar-skeleton__status` with `role="status"` as its sibling so assistive technology announces the loading text. `data-shape` picks `text`, `block` or `circle`, with text as the default.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/skeleton.css";
```
```html
<div aria-busy="true">
  <span class="ambar-skeleton" data-shape="circle" aria-hidden="true"></span>
  <span class="ambar-skeleton" data-shape="text" aria-hidden="true"></span>
  <span class="ambar-skeleton" data-shape="block" aria-hidden="true"></span>
</div>
<span class="ambar-skeleton__status" role="status">Loading workspace…</span>
```

Progress wraps the native `<progress>` element. Set `max` and `value` for determinate work; omit `value` for an indeterminate bar. A normal label names the control, and the optional value uses tabular numbers.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/progress.css";
```

```html
<div class="ambar-field">
  <label class="ambar-field__label" for="upload">Upload progress <span class="ambar-progress__value">64%</span></label>
  <progress class="ambar-progress" id="upload" max="100" value="64">64%</progress>
</div>
<div class="ambar-field">
  <label class="ambar-field__label" for="loading">Loading workspace</label>
  <progress class="ambar-progress" id="loading"></progress>
</div>
```

The spinner turn, skeleton pulse and indeterminate bar are the only looping motions. Under `prefers-reduced-motion` they stop, keeping a static arc, a steady skeleton and a 40% bar resting centred in both directions. The progress fill reaches at least 3:1 against the neutral track in both themes. In forced colors the spinner uses CanvasText, ButtonText or GrayText and the progress bar uses system colours.

## Feedback

Badge, Alert and Empty State are CSS only. Their fills stay neutral; green and red only appear on a short label, icon or dot, never as a tinted panel or side stripe. There is no warning variant.

### Badge

Badge is a compact one-line label. Always write the status in the text; colour alone never carries meaning. Neutral is the default, and `data-variant="success"` or `data-variant="danger"` tints only the optional icon or dot. Numbers use tabular figures.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/badge.css";
```

```html
<span class="ambar-badge">Neutral</span>
<span class="ambar-badge" data-variant="success">Active</span>
<span class="ambar-badge" data-variant="danger">Failed</span>
```

### Alert

Alert holds an icon, a title, text, optional actions and an optional close button. Use no role for static content, `role="status"` for polite updates and `role="alert"` for urgent errors. Closing is the consumer's code.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/alert.css";
```

```html
<div class="ambar-alert" data-variant="success" role="status">
  <span class="ambar-alert__icon" aria-hidden="true">…</span>
  <div class="ambar-alert__content">
    <p class="ambar-alert__title">Changes saved</p>
    <p class="ambar-alert__text">Your workspace settings are up to date.</p>
    <div class="ambar-alert__actions">
      <button class="ambar-button" type="button" data-variant="secondary" data-size="sm">Review</button>
    </div>
  </div>
  <button class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Dismiss">…</button>
</div>
```

### Empty State

Empty State centers an icon, a real heading, text and an optional action. Use it inside a Card or directly as a page area; choose the heading level to fit the page.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/card.css";
import "@gemakit/ambar/empty.css";
```

```html
<article class="ambar-card">
  <div class="ambar-empty">
    <span class="ambar-empty__icon" aria-hidden="true">…</span>
    <h3 class="ambar-empty__title">No projects yet</h3>
    <p class="ambar-empty__text">Create a project to organize reviews and approvals.</p>
    <div class="ambar-empty__actions">
      <button class="ambar-button" type="button">Create project</button>
    </div>
  </div>
</article>
```

### Toast

Toast stacks notices in one region; actions and the close button reuse Button, so import `button.css` too. Call `toast()` and keep the returned function to close early. The module touches `document` only on the first call, so importing it in Node does nothing.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/button.css";
import "@gemakit/ambar/toast.css";
import { toast } from "@gemakit/ambar/toast.js";

const close = toast("Draft saved", { title: "Draft saved" });
toast("Upload failed", { variant: "danger", title: "Upload failed" });
toast("Project archived", {
  action: { label: "Undo", onClick: () => console.log("Undo") },
  closeLabel: "Dismiss",
  regionLabel: "Notifications",
});
```

The region holds two visually hidden live containers, one polite and one assertive. Announcements are written there as plain text in a later task. Visible toasts carry no live role, so moving the region does not repeat them.

Neutral and success close after about 5 seconds. Only mouse hover, focus inside and a hidden page pause the timer. Danger and any toast with an action stay until closed. `duration` accepts only a finite number above 0; anything else uses the 5000 ms default. `closeLabel` names the close button and `regionLabel` names the region, so both can be translated.

Over three toasts, the oldest self-closing toast is evicted. If none can close, the stack grows and scrolls inside the region. The region does not block clicks around toasts and stays reachable on short screens.

When a modal dialog opens, the region moves inside it and returns to the body when it closes. If that dialog is removed, the region reattaches while toasts remain. If focus is inside a closing toast, it moves to another toast or back to the trigger. Motion uses existing duration and easing tokens and stops under `prefers-reduced-motion`.

```html
<div class="ambar-toast">
  <div class="ambar-toast__content">
    <p class="ambar-toast__title">Draft saved</p>
    <p class="ambar-toast__message">Your changes are saved locally.</p>
  </div>
  <button class="ambar-button ambar-toast__close" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close"><svg class="ambar-icon" aria-hidden="true" viewBox="0 0 24 24">…</svg></button>
</div>
```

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
| `src/index.css` (imports resolved) | 12,634 |
| `src/foundations/fonts.css` | 468 |
| `src/components/button/button.css` | 1,461 |
| `src/components/input/input.css` | 1,336 |
| `src/components/field/field.css` | 487 |
| `src/components/select/select.css` | 1,209 |
| `src/components/checkbox/checkbox.css` | 1,476 |
| `src/components/switch/switch.css` | 1,782 |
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
