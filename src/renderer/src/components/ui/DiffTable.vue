<script setup lang="ts">
/**
 * Tabelle der Diff-Hunks in einem Diff-Feld (git/06, I20), der Git-Leiste wie der
 * Ansicht eines Worktrees (worktree-management/30): alte/neue Zeilennummern,
 * ＋/− als Zeichen und unsichtbare Beschreibung für Screenreader. Mit `wrap` brechen lange Zeilen um, statt seitlich
 * zu rollen (der Diff vor dem Schreiben einer Projektdatei, mcp-server/08). `sides` lässt eine Spalte der Nummern weg,
 * die keine Zeile trägt (der neue Skill, workflows/32).
 */
import type { DiffView } from '../../../../shared/git/diff-lines'
import { useMessages } from '../../composables/use-i18n'

import GitDiffNumbers from './GitDiffNumbers.vue'
import { computed, ref } from 'vue'
import type { ReviewLine } from '../../git-bar/review-files'
const props = defineProps<{
  view: DiffView
  gaps?: ReviewLine[][]
  wrap?: boolean
  sides?: readonly ('old' | 'new')[] | undefined
}>()
const sides = computed(() => props.sides ?? (['old', 'new'] as const))
const expanded = ref(new Set<number>())
const groups = computed(() => {
  const items = props.view.hunks.map((hunk, i) => ({ header: hunk.header, lines: hunk.lines, gap: props.gaps?.[i] }))
  const last = props.gaps?.[items.length]
  if (last?.length) items.push({ header: '', lines: [], gap: last })
  return items
})
function toggle(at: number) {
  if (expanded.value.has(at)) expanded.value.delete(at)
  else expanded.value.add(at)
}

/** Erst die aufgeklappte Lücke davor, dann der Abschnitt; nur seine Zeilen bekommen den Platz `line`. */
const partsOf = (hunk: { header: string; lines: ReviewLine[]; gap?: ReviewLine[] | undefined }, at: number) => [
  { header: '', lines: expanded.value.has(at) ? (hunk.gap ?? []) : [], folded: true },
  { header: hunk.header, lines: hunk.lines, folded: false }
]

/** Eine Lücke steht für gleiche Zeilen oder für den Rest eines sehr langen Laufs von Änderungen (`foldDiff`). */
const gapWords = (gap: readonly ReviewLine[]) =>
  gap[0]?.kind === 'context' ? t.value.gitBar.review.lines(gap.length) : t.value.gitBar.review.changedLines(gap.length)

const t = useMessages()
</script>

<template>
  <table :class="{ wrap }">
    <tbody v-for="(hunk, at) in groups" :key="at">
      <tr v-if="hunk.gap?.length" class="gap">
        <td :colspan="sides.length + 2">
          <button type="button" :aria-expanded="expanded.has(at)" @click="toggle(at)">
            {{ gapWords(hunk.gap) }}
          </button>
        </td>
      </tr>
      <template v-for="(part, step) in partsOf(hunk, at)" :key="step">
        <tr v-if="part.header" class="hunk">
          <td :colspan="sides.length" class="number"></td>
          <td class="mark"></td>
          <td class="text">{{ part.header }}</td>
        </tr>
        <tr v-for="(line, row) in part.lines" :key="row" :class="line.kind">
          <GitDiffNumbers :line="line" :sides="sides" />
          <td class="text"><slot v-if="!part.folded" name="line" :line="line" />{{ line.text }}</td>
        </tr>
      </template>
    </tbody>
  </table>
</template>

<style scoped>
.gap button {
  background: var(--sidebar);
  color: var(--muted);
  border: 0;
  border-radius: var(--radius-s);
  padding: 4px 12px;
  cursor: pointer;
  font: inherit;
}
.gap button:hover {
  background: var(--hover);
  color: var(--text);
}
.gap button::before {
  content: '› ';
}
.gap button[aria-expanded='true']::before {
  content: '⌄ ';
}
table {
  min-width: 100%;
  border-collapse: collapse;
}

table.wrap {
  width: 100%;
}

.wrap .text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

table :deep(td) {
  padding: 0 10px;
  white-space: pre;
  vertical-align: top;
}

table :deep(.number) {
  width: 1%;
  min-width: 46px;
  color: var(--hidden);
  text-align: right;
  user-select: none;
  font-variant-numeric: tabular-nums;
}

:deep(.mark) {
  width: 1%;
  padding: 0 4px;
  color: var(--hidden);
  user-select: none;
}

.added {
  background: var(--diff-added-bg);
}

/* Auf getöntem Grund reicht `--hidden` nicht für 4,5:1; die Nummern nehmen dort `--muted`. */
.added :deep(.number),
.removed :deep(.number) {
  color: var(--muted);
}

.added :deep(.mark) {
  color: var(--green);
}

.removed {
  background: var(--diff-removed-bg);
}

.removed :deep(.mark) {
  color: var(--red);
}

.hunk td {
  padding-top: 10px;
  padding-bottom: 4px;
  color: var(--hidden);
}
</style>
