<script setup>
import { ref } from "vue";
import Kit from "./Kit.vue";

const mounted = ref(true);
</script>

<template>
  <button
    id="toggle-kit"
    class="ambar-button"
    data-variant="secondary"
    type="button"
    @click="mounted = !mounted"
  >
    {{ mounted ? "Unmount kit" : "Mount kit" }}
  </button>
  <Kit v-if="mounted" />
</template>
