<script setup lang="ts">
/** Der Kopf jeder Ansicht: „Zurück“, Titel, eine Zeile darunter, rechts höchstens zwei Aktionen. */
import { back } from '../store'
defineProps<{ title: string; root?: boolean }>()
</script>

<template>
  <header class="flex min-h-14 shrink-0 items-center gap-1 border-b border-default px-2 py-1.5">
    <UButton v-if="!root" icon="i-lucide-arrow-left" color="neutral" variant="ghost" square aria-label="Zurück" @click="back" />
    <div class="min-w-0 flex-1" :class="root && 'pl-2'">
      <h1 class="truncate text-lg leading-tight font-bold text-highlighted">{{ title }}</h1>
      <div v-if="$slots['default']" class="flex min-w-0 items-center gap-2 truncate text-sm text-muted"><slot /></div>
    </div>
    <slot name="end" />
  </header>
</template>
