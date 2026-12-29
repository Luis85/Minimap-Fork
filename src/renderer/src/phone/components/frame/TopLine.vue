<script setup lang="ts">
/** Ein Hinweis zur ganzen Seite in der zweiten Zeile der Titelleiste (`use-top-line.ts`). Ein Tipp zeigt mehr. */
import { CircleAlert, RefreshCw, WifiOff } from '@lucide/vue'
import type { TopLine } from '../../composables/use-top-line'

defineProps<{ line: TopLine }>()
defineEmits<{ open: [] }>()
const icons = { offline: WifiOff, news: CircleAlert, newer: RefreshCw }
</script>

<template>
  <!-- Die Zeile ist niedrig, der Tipp trifft auch den Titel darüber. -->
  <button
    type="button"
    :data-slot="line.kind"
    aria-haspopup="dialog"
    class="absolute top-0 left-0 z-1 flex max-w-full cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-left text-sm leading-4 font-semibold after:absolute after:-inset-x-2 after:-top-6 after:-bottom-1"
    :class="line.kind === 'newer' ? 'text-primary' : 'text-warning'"
    @click="$emit('open')"
  >
    <component :is="icons[line.kind]" class="size-4 flex-none" aria-hidden="true" /><span class="truncate">{{
      line.text
    }}</span>
  </button>
</template>
