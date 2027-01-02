<script setup lang="ts">
/** Eine Angabe in einer Liste (`dl`): links, was es ist, rechts der Wert. */
defineProps<{ name: string }>()
defineSlots<{ default(): unknown }>()
</script>

<template>
  <div data-slot="fact" class="flex justify-between gap-4">
    <dt class="min-w-0 wrap-anywhere">{{ name }}</dt>
    <dd class="m-0 max-w-[62%] flex-none text-right wrap-anywhere text-muted"><slot /></dd>
  </div>
</template>
