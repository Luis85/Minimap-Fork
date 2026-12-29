<script setup lang="ts">
/** In der Übersicht: welche Prüfungen fehlschlugen, und der Weg zu ihnen. Ohne Namen laden sie noch, oder die Plattform nennt sie nicht. */
import { ChevronRight } from '@lucide/vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { checkLooks } from '../../state-looks'
import StateWord from '../ui/StateWord.vue'

defineProps<{ names: string[]; loading: boolean }>()
defineEmits<{ open: [] }>()
const t = useRemoteText()
</script>

<template>
  <button
    type="button"
    data-slot="failed-checks"
    class="mt-2 flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border border-solid border-error/50 bg-error/10 px-4 py-2 text-left"
    @click="$emit('open')"
  >
    <span class="min-w-0 flex-1"
      ><StateWord
        :look="checkLooks.failed"
        :text="names.length ? t.pulls.failedChecks(names.length) : t.pulls.ci.failed"
      /><span class="block truncate text-sm">{{
        names.join(', ') || (loading ? t.loading : t.pulls.notRead)
      }}</span></span
    >
    <ChevronRight class="size-5 flex-none text-muted" aria-hidden="true" />
  </button>
</template>
