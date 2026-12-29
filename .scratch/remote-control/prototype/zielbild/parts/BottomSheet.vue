<script setup lang="ts">
/** Ein Blatt von unten: Auswahl oder Rückfrage zu dem, was darunter offen bleibt. Kein eigener Schritt im Weg. */
defineProps<{ title: string; description?: string }>()
const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <UDrawer v-model:open="open" :title="title" :description="description ?? title" portal="#phone">
    <template #header>
      <div>
        <h2 class="text-lg font-bold text-highlighted">{{ title }}</h2>
        <p v-if="description" class="mt-1 text-[15px] text-muted">{{ description }}</p>
      </div>
    </template>
    <template #body><slot /></template>
    <template v-if="$slots['footer']" #footer><slot name="footer" /></template>
  </UDrawer>
</template>
