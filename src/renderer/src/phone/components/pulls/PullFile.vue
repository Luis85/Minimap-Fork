<script setup lang="ts">
/** Eine geänderte Datei; sie klappt ihren Diff auf. Fehlt er oder ist er gekürzt, steht das hier. */
import { ChevronRight } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { PrFileView } from '../../../../../shared/pull-request-view'
import { diffLinesOf } from '../../../../../shared/git/diff-lines'
import DiffTable from '../../../components/ui/DiffTable.vue'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{ file: PrFileView; open: boolean }>()
const t = useRemoteText()
const opened = ref(props.open && !!props.file.patch)
const lines = computed(() => (opened.value ? diffLinesOf(props.file.patch) : undefined))
const gap = computed(() => {
  if (props.file.gap) return t.value.pulls.gap[props.file.gap]
  return props.file.patch ? undefined : t.value.pulls.gap.same
})
</script>

<template>
  <section data-slot="file" class="mb-2 overflow-hidden rounded-lg border border-default">
    <component
      :is="file.patch ? 'button' : 'div'"
      class="box-border flex min-h-12 w-full items-center gap-2 border-0 bg-elevated px-3 py-1.5 text-left text-default"
      :class="file.patch ? 'cursor-pointer focus-visible:-outline-offset-2' : 'pl-9'"
      v-bind="file.patch && { type: 'button', 'aria-expanded': opened }"
      @click="opened = !opened && !!file.patch"
    >
      <ChevronRight
        v-if="file.patch"
        class="size-4 flex-none text-muted"
        :class="{ 'rotate-90': opened }"
        aria-hidden="true"
      />
      <span class="min-w-0 flex-1 font-mono text-sm wrap-anywhere"
        >{{ file.path }}<small v-if="gap" class="block font-sans text-sm text-muted">{{ gap }}</small></span
      >
      <!-- Zu einem Bild kennt der Rechner keine Zahlen; ohne geänderte Zeilen sagt es das Wort daneben. -->
      <span v-if="file.added || file.removed" class="flex-none text-sm text-muted tabular-nums"
        >+{{ file.added }} −{{ file.removed }}</span
      >
    </component>
    <div v-if="lines" class="bg-(--inset) py-1.5 font-mono text-xs leading-relaxed">
      <DiffTable :view="lines" :sides="['new']" wrap />
    </div>
  </section>
</template>
