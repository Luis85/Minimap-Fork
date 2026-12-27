<script setup lang="ts">
import type { ReviewLine } from '../../git-bar/review-files'
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'

/** Die Zellen vor dem Text einer Zeile: ihre Nummern und das Zeichen der Änderung. `sides`: welche Spalten der Nummern stehen; ohne alle beide. */
const props = defineProps<{ line: ReviewLine; sides?: readonly ('old' | 'new')[] | undefined }>()
const t = useMessages()
const columns = computed(() => props.sides ?? (['old', 'new'] as const))
function lineLabel(side: 'old' | 'new', number: number | null) {
  return number === null ? undefined : t.value.gitBar.review[side](number)
}

const mark = computed(() => {
  if (props.line.kind === 'added') return { symbol: '＋', label: t.value.gitBar.diff.added }
  if (props.line.kind === 'removed') return { symbol: '−', label: t.value.gitBar.diff.removed }
  return undefined
})
</script>
<template>
  <td v-for="side in columns" :key="side" class="number" :aria-label="lineLabel(side, line[side])">{{ line[side] }}</td>
  <td class="mark">
    <template v-if="mark">
      <span aria-hidden="true">{{ mark.symbol }}</span>
      <span class="visually-hidden">{{ mark.label }}</span>
    </template>
  </td>
</template>
