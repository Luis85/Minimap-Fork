<script setup lang="ts">
/** Ein Knopf im Eingabefeld, der woandershin führt: vor „Senden“ zwischen Chat und Mindmap (remote-control/340), links davon „Abzweigen“ (308). */
import type { Component } from 'vue'

defineProps<{ icon: Component; label: string }>()
</script>

<template>
  <button type="button" class="way" :aria-label="label" :title="label">
    <component :is="icon" aria-hidden="true" />
  </button>
</template>
