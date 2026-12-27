<script setup lang="ts">
/** Ein Abschnitt in einem Blatt: ein leiser Titel, darunter seine Zeilen auf einer Fläche (remote-control/261). */
defineProps<{ title: string }>()
defineSlots<{ default(): unknown }>()
</script>

<template>
  <section class="mt-4 first:mt-0" :aria-label="title">
    <h3 class="m-0 mb-1.5 text-sm font-medium text-muted">{{ title }}</h3>
    <div class="divide-y divide-default rounded-xl bg-elevated px-3.5"><slot /></div>
  </section>
</template>
