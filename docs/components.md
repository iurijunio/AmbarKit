# Component reference

Detailed markup, states and behavior for Ambar components. See the [README](../README.md) for installation, theming, icons, frameworks and sizes.

## Dialog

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

## Tooltip

Tooltip markup links a trigger to a `popover="hint"` bubble:

```html
<button class="ambar-button" type="button" data-tooltip aria-describedby="save-tip">Save</button>
<div class="ambar-tooltip" id="save-tip" role="tooltip" popover="hint">Saves changes to the workspace.</div>
```

On touch, an info-only trigger marked with `data-tooltip-trigger="tap"` opens the bubble on a single tap. Any other trigger opens on a long press of about 500 ms without running its action; a normal tap runs the action and shows no tooltip. Tapping outside or pressing Esc dismisses the bubble, including in the manual and no-Popover fallbacks.

## Textarea

Textarea is native `<textarea class="ambar-textarea">` with the same field fill, resting line and states as Input. It resizes vertically only and its minimum height fits about three lines. Use `rows="3"` as the default; `data-size` and `field-sizing: content` are not applied because they would conflict with row-based sizing and manual resize. Read-only fields keep the normal styling because Input has no separate read-only state.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/textarea.css";
```

```html
<div class="ambar-field">
  <label class="ambar-field__label" for="message">Message</label>
  <textarea class="ambar-textarea" id="message" name="message" rows="3" aria-describedby="message-hint"></textarea>
  <p class="ambar-field__hint" id="message-hint">Include steps to reproduce the issue.</p>
</div>
```

## Radio

Radio styles a native radio input with the same label anatomy as Checkbox: `.ambar-radio__input`, `.ambar-radio__mark` and `.ambar-radio__label`. Unchecked shows a 1px resting line; checked uses an amber mark with an inner dot so state does not rely on colour alone.

```js
import "@gemakit/ambar/tokens.css";
import "@gemakit/ambar/field.css";
import "@gemakit/ambar/radio.css";
```

```html
<fieldset class="ambar-radio-group" aria-describedby="delivery-hint">
  <legend>Delivery</legend>
  <label class="ambar-radio">
    <input class="ambar-radio__input" type="radio" name="delivery" value="standard" checked>
    <span class="ambar-radio__mark" aria-hidden="true"></span>
    <span class="ambar-radio__label">Standard delivery</span>
  </label>
  <label class="ambar-radio">
    <input class="ambar-radio__input" type="radio" name="delivery" value="express">
    <span class="ambar-radio__mark" aria-hidden="true"></span>
    <span class="ambar-radio__label">Express delivery</span>
  </label>
  <p class="ambar-field__hint" id="delivery-hint">Express arrives in one business day.</p>
</fieldset>
```

Use the same `name` for one choice; arrow keys and roving focus are native. `.ambar-radio-group` resets the fieldset, styles the legend and stacks radios vertically; add `data-orientation="horizontal"` to wrap them in a row. Use `.ambar-field__hint` or `.ambar-field__error` with `aria-describedby`; set `aria-invalid="true"` on the radios for errors. On touch each radio keeps a 44 px hit area, and long labels wrap. `disabled` works checked and unchecked.

## Switch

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
