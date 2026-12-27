import { Component, OnDestroy, OnInit, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { registerDialog } from "@gemakit/ambar/dialog.js";
import { registerTooltip } from "@gemakit/ambar/tooltip.js";
import type { Subscription } from "rxjs";

const initial = { workspace: "Amber Studio", role: "editor", notifications: true, message: "Leave at reception.", delivery: "standard" };

@Component({
  selector: "app-kit",
  imports: [ReactiveFormsModule],
  template: `
    <main>
      <header>
        <h1>Workspace settings</h1>
        <output id="state">{{ state() }}</output>
      </header>

      <form [formGroup]="form">
        <div class="ambar-field">
          <label class="ambar-field__label" for="workspace">Workspace name</label>
          <input
            id="workspace"
            class="ambar-input"
            name="workspace"
            type="text"
            formControlName="workspace"
          />
          <p class="ambar-field__hint">Shown in the title bar.</p>
        </div>

        <div class="ambar-field">
          <label class="ambar-field__label" for="role">Role</label>
          <select id="role" class="ambar-select" name="role" formControlName="role">
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div class="ambar-field">
          <label class="ambar-field__label" for="message">Message</label>
          <textarea
            id="message"
            class="ambar-textarea"
            name="message"
            rows="3"
            formControlName="message"
          ></textarea>
          <p class="ambar-field__hint">Include delivery notes for the courier.</p>
        </div>

        <label class="ambar-checkbox">
          <input
            id="notifications"
            class="ambar-checkbox__input"
            name="notifications"
            type="checkbox"
            formControlName="notifications"
          />
          <span class="ambar-checkbox__box" aria-hidden="true"></span>
          <span class="ambar-checkbox__label">Email notifications</span>
        </label>

        <fieldset class="ambar-radio-group">
          <legend>Delivery</legend>
          <label class="ambar-radio">
            <input
              id="delivery-standard"
              class="ambar-radio__input"
              name="delivery"
              type="radio"
              value="standard"
              formControlName="delivery"
            />
            <span class="ambar-radio__mark" aria-hidden="true"></span>
            <span class="ambar-radio__label">Standard delivery</span>
          </label>
          <label class="ambar-radio">
            <input
              id="delivery-express"
              class="ambar-radio__input"
              name="delivery"
              type="radio"
              value="express"
              formControlName="delivery"
            />
            <span class="ambar-radio__mark" aria-hidden="true"></span>
            <span class="ambar-radio__label">Express delivery</span>
          </label>
        </fieldset>

        <div class="actions">
          <button id="save" class="ambar-button" type="submit">Save changes</button>
          <button id="cancel" class="ambar-button" data-variant="secondary" type="button">
            Cancel
          </button>
          <button
            id="rerender"
            class="ambar-button"
            data-variant="ghost"
            type="button"
            (click)="tick.set(tick() + 1)"
          >
            Re-render
          </button>
          <button
            id="defaults"
            class="ambar-button"
            data-variant="ghost"
            type="button"
            (click)="form.setValue(initial)"
          >
            Defaults
          </button>
        </div>
        <p>Renders: <span id="tick">{{ tick() }}</span></p>
      </form>

      <article class="ambar-card">
        <div class="ambar-card__header">
          <h2 class="ambar-card__title">Starter</h2>
        </div>
        <p class="ambar-card__body">One workspace for a solo builder.</p>
        <p class="ambar-card__meta">Free forever · 1 seat</p>
      </article>

      <div class="dialog-row">
        <button
          id="open-dialog"
          class="ambar-button"
          data-variant="secondary"
          type="button"
          commandfor="invite-dialog"
          command="show-modal"
        >
          Open invite dialog
        </button>
        <dialog
          id="invite-dialog"
          class="ambar-dialog"
          closedby="any"
          aria-labelledby="dialog-title"
        >
          <h2 id="dialog-title" class="ambar-dialog__title">Invite teammate</h2>
          <p class="ambar-dialog__body">They get editor access to the workspace.</p>
          <div class="ambar-dialog__footer">
            <button
              id="close-dialog"
              class="ambar-button"
              data-variant="secondary"
              type="button"
              commandfor="invite-dialog"
              command="close"
            >
              Cancel
            </button>
            <button
              class="ambar-button"
              type="button"
              commandfor="invite-dialog"
              command="close"
            >
              Send invite
            </button>
          </div>
        </dialog>
      </div>

      <div class="tooltip-row">
        <button id="tip-before" class="ambar-button" data-variant="ghost" type="button">
          Before tip
        </button>
        @if (showTrigger()) {
          <button
            id="tip-trigger"
            class="ambar-button"
            data-variant="secondary"
            type="button"
            data-tooltip=""
            aria-describedby="tip"
          >
            What is a token?
          </button>
        }
        <button id="tip-after" class="ambar-button" data-variant="ghost" type="button">
          After tip
        </button>
        <button
          id="toggle-trigger"
          class="ambar-button"
          data-variant="ghost"
          type="button"
          (click)="showTrigger.set(!showTrigger())"
        >
          {{ showTrigger() ? "Remove trigger" : "Show trigger" }}
        </button>
        <div id="tip" class="ambar-tooltip" role="tooltip" popover="hint">
          A token is a named design decision.
        </div>
      </div>
    </main>
  `,
})
export class KitComponent implements OnInit, OnDestroy {
  protected readonly initial = initial;
  protected readonly form = new FormGroup({
    workspace: new FormControl(initial.workspace, { nonNullable: true }),
    role: new FormControl(initial.role, { nonNullable: true }),
    notifications: new FormControl(initial.notifications, { nonNullable: true }),
    message: new FormControl(initial.message, { nonNullable: true }),
    delivery: new FormControl(initial.delivery, { nonNullable: true }),
  });
  protected readonly state = signal(this.stateText());
  protected readonly tick = signal(0);
  protected readonly showTrigger = signal(true);
  private subscription?: Subscription;
  private cleanups: Array<() => void> = [];

  ngOnInit(): void {
    this.cleanups = [registerTooltip(), registerDialog()];
    this.subscription = this.form.valueChanges.subscribe(() => this.state.set(this.stateText()));
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups = [];
  }

  private stateText(): string {
    const value = this.form.getRawValue();
    return `${value.workspace}|${value.role}|${value.notifications}|${value.message}|${value.delivery}`;
  }
}
