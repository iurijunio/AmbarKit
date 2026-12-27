<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { registerDialog } from "@gemakit/ambar/dialog.js";
import { registerTooltip } from "@gemakit/ambar/tooltip.js";

const initial = { workspace: "Amber Studio", role: "editor", notifications: true, message: "Leave at reception.", delivery: "standard" };
const form = reactive({ ...initial });
const tick = ref(0);
const showTrigger = ref(true);
const state = computed(() => `${form.workspace}|${form.role}|${form.notifications}|${form.message}|${form.delivery}`);
const dialogId = "invite-dialog";
const tipId = "tip";

let cleanups = [];
onMounted(() => {
  cleanups = [registerTooltip(), registerDialog()];
});
onUnmounted(() => {
  cleanups.forEach((cleanup) => cleanup());
  cleanups = [];
});

function defaults() {
  Object.assign(form, initial);
}
</script>

<template>
  <main>
    <header>
      <h1>Workspace settings</h1>
      <output id="state">{{ state }}</output>
    </header>

    <form @submit.prevent>
      <div class="ambar-field">
        <label class="ambar-field__label" for="workspace">Workspace name</label>
        <input
          id="workspace"
          v-model="form.workspace"
          class="ambar-input"
          name="workspace"
          type="text"
        >
        <p class="ambar-field__hint">Shown in the title bar.</p>
      </div>

      <div class="ambar-field">
        <label class="ambar-field__label" for="role">Role</label>
        <select id="role" v-model="form.role" class="ambar-select" name="role">
          <option value="viewer">Viewer</option>
          <option value="editor">Editor</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <div class="ambar-field">
        <label class="ambar-field__label" for="message">Message</label>
        <textarea
          id="message"
          v-model="form.message"
          class="ambar-textarea"
          name="message"
          rows="3"
        ></textarea>
        <p class="ambar-field__hint">Include delivery notes for the courier.</p>
      </div>

      <label class="ambar-checkbox">
        <input
          id="notifications"
          v-model="form.notifications"
          class="ambar-checkbox__input"
          name="notifications"
          type="checkbox"
        >
        <span class="ambar-checkbox__box" aria-hidden="true"></span>
        <span class="ambar-checkbox__label">Email notifications</span>
      </label>

      <fieldset class="ambar-radio-group">
        <legend>Delivery</legend>
        <label class="ambar-radio">
          <input
            id="delivery-standard"
            v-model="form.delivery"
            class="ambar-radio__input"
            name="delivery"
            type="radio"
            value="standard"
          >
          <span class="ambar-radio__mark" aria-hidden="true"></span>
          <span class="ambar-radio__label">Standard delivery</span>
        </label>
        <label class="ambar-radio">
          <input
            id="delivery-express"
            v-model="form.delivery"
            class="ambar-radio__input"
            name="delivery"
            type="radio"
            value="express"
          >
          <span class="ambar-radio__mark" aria-hidden="true"></span>
          <span class="ambar-radio__label">Express delivery</span>
        </label>
      </fieldset>

      <div class="actions">
        <button id="save" class="ambar-button" type="submit">Save changes</button>
        <button id="cancel" class="ambar-button" data-variant="secondary" type="button">Cancel</button>
        <button
          id="rerender"
          class="ambar-button"
          data-variant="ghost"
          type="button"
          @click="tick += 1"
        >
          Re-render
        </button>
        <button
          id="defaults"
          class="ambar-button"
          data-variant="ghost"
          type="button"
          @click="defaults"
        >
          Defaults
        </button>
      </div>
      <p>Renders: <span id="tick">{{ tick }}</span></p>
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
        :commandfor="dialogId"
        command="show-modal"
      >
        Open invite dialog
      </button>
      <dialog
        :id="dialogId"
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
            :commandfor="dialogId"
            command="close"
          >
            Cancel
          </button>
          <button class="ambar-button" type="button" :commandfor="dialogId" command="close">
            Send invite
          </button>
        </div>
      </dialog>
    </div>

    <div class="tooltip-row">
      <button id="tip-before" class="ambar-button" data-variant="ghost" type="button">
        Before tip
      </button>
      <button
        v-if="showTrigger"
        id="tip-trigger"
        class="ambar-button"
        data-variant="secondary"
        type="button"
        data-tooltip=""
        :aria-describedby="tipId"
      >
        What is a token?
      </button>
      <button id="tip-after" class="ambar-button" data-variant="ghost" type="button">
        After tip
      </button>
      <button
        id="toggle-trigger"
        class="ambar-button"
        data-variant="ghost"
        type="button"
        @click="showTrigger = !showTrigger"
      >
        {{ showTrigger ? "Remove trigger" : "Show trigger" }}
      </button>
      <div :id="tipId" class="ambar-tooltip" role="tooltip" popover="hint">
        A token is a named design decision.
      </div>
    </div>
  </main>
</template>
