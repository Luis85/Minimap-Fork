<script setup lang="ts">
/** Der Weg zwischen Chat und Mindmap, neben dem Plus (remote-control/307): in beiden Feldern an derselben Stelle. */
import type { Component } from 'vue'

defineProps<{ icon: Component; label: string }>()
</script>

<template>
  <button type="button" class="way" :aria-label="label" :title="label">
    <component :is="icon" aria-hidden="true" />
  </button>
</template>
