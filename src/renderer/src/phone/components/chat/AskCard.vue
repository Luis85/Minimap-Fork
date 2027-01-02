<script setup lang="ts">
/** Der Rahmen um etwas, das auf dich wartet, mitten im Verlauf. */
defineProps<{ label: string }>()
defineSlots<{ title(): unknown; default(): unknown }>()
</script>

<template>
  <section class="ask-card" tabindex="-1" :aria-label="label">
    <h2><slot name="title" /></h2>
    <slot />
  </section>
</template>

<style scoped>
.ask-card {
  margin-top: 16px;
  padding: 14px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 18px;
}

h2 {
  margin: 0;
  color: var(--amber);
  font-size: var(--text-m);
}
</style>
