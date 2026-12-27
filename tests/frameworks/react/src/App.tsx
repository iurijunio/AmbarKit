import { useEffect, useState } from "react";
import { registerDialog } from "@gemakit/ambar/dialog.js";
import { registerTooltip } from "@gemakit/ambar/tooltip.js";

const initial = { workspace: "Amber Studio", role: "editor", notifications: true, message: "Leave at reception.", delivery: "standard" };
const dialogId = "invite-dialog";
const tipId = "tip";
const stateText = (form: typeof initial) => `${form.workspace}|${form.role}|${form.notifications}|${form.message}|${form.delivery}`;

function Kit() {
  const [form, setForm] = useState(initial);
  const [tick, setTick] = useState(0);
  const [showTrigger, setShowTrigger] = useState(true);

  useEffect(() => {
    const stopTooltip = registerTooltip();
    const stopDialog = registerDialog();
    return () => {
      stopTooltip();
      stopDialog();
    };
  }, []);

  const field = <K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <main>
      <header>
        <h1>Workspace settings</h1>
        <output id="state">{stateText(form)}</output>
      </header>

      <form onSubmit={(event) => event.preventDefault()}>
        <div className="ambar-field">
          <label className="ambar-field__label" htmlFor="workspace">
            Workspace name
          </label>
          <input
            id="workspace"
            className="ambar-input"
            name="workspace"
            type="text"
            value={form.workspace}
            onChange={(event) => field("workspace", event.target.value)}
          />
          <p className="ambar-field__hint">Shown in the title bar.</p>
        </div>

        <div className="ambar-field">
          <label className="ambar-field__label" htmlFor="role">
            Role
          </label>
          <select
            id="role"
            className="ambar-select"
            name="role"
            value={form.role}
            onChange={(event) => field("role", event.target.value)}
          >
            <option value="viewer">Viewer</option>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <div className="ambar-field">
          <label className="ambar-field__label" htmlFor="message">
            Message
          </label>
          <textarea
            id="message"
            className="ambar-textarea"
            name="message"
            rows={3}
            value={form.message}
            onChange={(event) => field("message", event.target.value)}
          />
          <p className="ambar-field__hint">Include delivery notes for the courier.</p>
        </div>

        <label className="ambar-checkbox">
          <input
            id="notifications"
            className="ambar-checkbox__input"
            name="notifications"
            type="checkbox"
            checked={form.notifications}
            onChange={(event) => field("notifications", event.target.checked)}
          />
          <span className="ambar-checkbox__box" aria-hidden="true"></span>
          <span className="ambar-checkbox__label">Email notifications</span>
        </label>

        <fieldset className="ambar-radio-group">
          <legend>Delivery</legend>
          <label className="ambar-radio">
            <input
              id="delivery-standard"
              className="ambar-radio__input"
              name="delivery"
              type="radio"
              value="standard"
              checked={form.delivery === "standard"}
              onChange={() => field("delivery", "standard")}
            />
            <span className="ambar-radio__mark" aria-hidden="true"></span>
            <span className="ambar-radio__label">Standard delivery</span>
          </label>
          <label className="ambar-radio">
            <input
              id="delivery-express"
              className="ambar-radio__input"
              name="delivery"
              type="radio"
              value="express"
              checked={form.delivery === "express"}
              onChange={() => field("delivery", "express")}
            />
            <span className="ambar-radio__mark" aria-hidden="true"></span>
            <span className="ambar-radio__label">Express delivery</span>
          </label>
        </fieldset>

        <div className="actions">
          <button id="save" className="ambar-button" type="submit">
            Save changes
          </button>
          <button id="cancel" className="ambar-button" data-variant="secondary" type="button">
            Cancel
          </button>
          <button
            id="rerender"
            className="ambar-button"
            data-variant="ghost"
            type="button"
            onClick={() => setTick((value) => value + 1)}
          >
            Re-render
          </button>
          <button
            id="defaults"
            className="ambar-button"
            data-variant="ghost"
            type="button"
            onClick={() => setForm(initial)}
          >
            Defaults
          </button>
        </div>
        <p>
          Renders: <span id="tick">{tick}</span>
        </p>
      </form>

      <article className="ambar-card">
        <div className="ambar-card__header">
          <h2 className="ambar-card__title">Starter</h2>
        </div>
        <p className="ambar-card__body">One workspace for a solo builder.</p>
        <p className="ambar-card__meta">Free forever · 1 seat</p>
      </article>

      <div className="dialog-row">
        <button
          id="open-dialog"
          className="ambar-button"
          data-variant="secondary"
          type="button"
          commandfor={dialogId}
          command="show-modal"
        >
          Open invite dialog
        </button>
        <dialog
          id={dialogId}
          className="ambar-dialog"
          closedby="any"
          aria-labelledby="dialog-title"
        >
          <h2 id="dialog-title" className="ambar-dialog__title">
            Invite teammate
          </h2>
          <p className="ambar-dialog__body">They get editor access to the workspace.</p>
          <div className="ambar-dialog__footer">
            <button
              id="close-dialog"
              className="ambar-button"
              data-variant="secondary"
              type="button"
              commandfor={dialogId}
              command="close"
            >
              Cancel
            </button>
            <button className="ambar-button" type="button" commandfor={dialogId} command="close">
              Send invite
            </button>
          </div>
        </dialog>
      </div>

      <div className="tooltip-row">
        <button id="tip-before" className="ambar-button" data-variant="ghost" type="button">
          Before tip
        </button>
        {showTrigger ? (
          <button
            id="tip-trigger"
            className="ambar-button"
            data-variant="secondary"
            type="button"
            data-tooltip=""
            aria-describedby={tipId}
          >
            What is a token?
          </button>
        ) : null}
        <button id="tip-after" className="ambar-button" data-variant="ghost" type="button">
          After tip
        </button>
        <button
          id="toggle-trigger"
          className="ambar-button"
          data-variant="ghost"
          type="button"
          onClick={() => setShowTrigger((value) => !value)}
        >
          {showTrigger ? "Remove trigger" : "Show trigger"}
        </button>
        <div id={tipId} className="ambar-tooltip" role="tooltip" popover="hint">
          A token is a named design decision.
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const [mounted, setMounted] = useState(true);
  return (
    <>
      <button
        id="toggle-kit"
        className="ambar-button"
        data-variant="secondary"
        type="button"
        onClick={() => setMounted((value) => !value)}
      >
        {mounted ? "Unmount kit" : "Mount kit"}
      </button>
      {mounted ? <Kit /> : null}
    </>
  );
}
