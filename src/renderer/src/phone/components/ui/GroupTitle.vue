<script setup lang="ts">
/** Die Überschrift einer Gruppe von Zeilen. */
defineSlots<{ default(): unknown }>()
</script>

<template>
  <h2 class="m-0 px-3 pt-5 pb-1 text-sm font-semibold text-muted"><slot /></h2>
</template>
