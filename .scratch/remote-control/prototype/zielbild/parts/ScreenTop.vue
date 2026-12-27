<script setup lang="ts">
/** Auf Bereichsseiten steht das Projekt neben dem Seitentitel. Details behalten Platz für den Rückweg. */
import { computed } from 'vue'
import { look } from '../review'
import { back, here } from '../store'
import MapShortcut from './MapShortcut.vue'
const designed = computed(() => look(here.value.view === 'C8' ? 'C3' : here.value.view)?.heading)
const identity = computed(() => ['C3', 'C8', 'B2', 'B4', 'B6', 'I2', 'E3', 'E6'].includes(here.value.view))
defineProps<{ title: string; root?: boolean; project?: string; returnTo?: () => void }>()
</script>

<template>
  <header class="flex shrink-0 items-center gap-1 px-2" :class="root ? 'pt-3 pb-2' : 'py-2'">
    <UButton
      v-if="!root"
      icon="i-lucide-arrow-left"
      color="neutral"
      variant="ghost"
      square
      aria-label="Zurück"
      @click="(returnTo ?? back)()"
    />
    <div class="min-w-0 flex-1" :class="root && 'pl-2'">
      <h1 tabindex="-1" class="leading-tight font-bold tracking-[-0.025em] text-highlighted" :class="root ? 'text-2xl' : 'text-lg'">
        <span v-if="project" class="mr-1 inline-flex items-center gap-1 text-base font-medium tracking-normal text-muted"
          >{{ project }}<UIcon name="i-lucide-chevron-right" class="size-4"
        /></span>
        {{ designed || title }}
      </h1>
      <p v-if="designed && designed !== title && identity" class="mt-0.5 text-sm wrap-anywhere">{{ title }}</p>
      <div v-if="$slots['default']" class="mt-0.5 flex min-w-0 items-center gap-2 text-sm text-muted"><slot /></div>
    </div>
    <MapShortcut v-if="['C3', 'C8', 'B2', 'B6'].includes(here.view)" />
    <slot name="end" />
  </header>
</template>
