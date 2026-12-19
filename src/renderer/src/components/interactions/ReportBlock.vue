<script setup lang="ts">
/**
 * Der Baustein `report` im App-Rahmen (agent-driven-interactions/30, E3, Q89): Befunde einer Revision mit Beleg oder
 * Lücke und die Prüfungen. Filter, Tabelle, Diagramm und Beleg lesen dieselben Zeilen (`findingRows`): dieselben IDs,
 * dieselbe Revision, derselbe Zustand. Alles hier ist Ansicht und sendet nichts; ein Bericht hat keine Antwort.
 *
 * Ob eine genannte Datei in der Umgebung liegt, fragt die Ansicht einmal je Fassung beim Hauptprozess
 * (`explorer.existingFiles`, nur Vorhandensein, kein Inhalt); bis zur Antwort heißt der Beleg „Wird geprüft“.
 */
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'
import type { EntryPath } from '../../../../shared/brands'
import type { FrameItem } from '../../../../shared/interactions/frame'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import {
  REPORT_FILTERS,
  askedPaths,
  findingRows,
  matchesFilter,
  stateCounts,
  type FoundFiles
} from '../../interactions/report-view'
import ReportChart from './ReportChart.vue'
import ReportChecks from './ReportChecks.vue'
import ReportEvidence from './ReportEvidence.vue'
import ReportTable from './ReportTable.vue'

const props = defineProps<{ item: FrameItem; locked?: boolean }>()

const messages = useMessages()
const t = computed(() => messages.value.interactions.report)
const report = computed(() => props.item.report)
const filter = ref<(typeof REPORT_FILTERS)[number]>('all')
const view = ref<'table' | 'chart'>('table')
const selected = ref<string>()
const found = shallowRef<FoundFiles>(new Map())
const evidence = useTemplateRef('evidence')

const rows = computed(() => (report.value ? findingRows(report.value, found.value) : []))
const shown = computed(() => rows.value.filter((row) => matchesFilter(row, filter.value)))
const groups = computed(() => stateCounts(shown.value))
const row = computed(() => rows.value.find((each) => each.finding.id === selected.value))
const evidenced = computed(() => rows.value.filter((each) => each.state === 'evidenced').length)

/** Fragt je Fassung, welche genannten Dateien in der Umgebung liegen; eine spätere Fassung verwirft die Antwort. */
watch(
  () => [props.item.interactionId, props.item.version] as const,
  async () => {
    found.value = new Map()
    const paths = report.value ? askedPaths(report.value) : []
    if (!paths.length) return
    const asked = `${props.item.interactionId}@${props.item.version}`
    const entries = await api.explorer.existingFiles(paths).catch(() => paths.map(() => null))
    if (asked !== `${props.item.interactionId}@${props.item.version}`) return
    found.value = new Map<string, EntryPath | null>(paths.map((path, index) => [path, entries[index] ?? null]))
  },
  { immediate: true }
)

/** Ein Befund wird gezeigt: aus Tabelle, Diagramm oder Prüfung; der Fokus geht zum Beleg. */
async function select(id: string, focus = true): Promise<void> {
  selected.value = id
  if (!focus) return
  await nextTick()
  evidence.value?.focus()
}
</script>

<template>
  <section v-if="report" class="report" data-test="report" :aria-label="report.title">
    <header class="report-head">
      <p class="meta">
        <span data-test="revision">{{ t.revision(report.revision) }}</span>
        <span data-test="counts">{{ t.counts(evidenced, rows.length - evidenced) }}</span>
      </p>
      <p v-if="report.summary" dir="auto">{{ report.summary }}</p>
    </header>
    <div class="control-row">
      <div class="segmented" role="group" :aria-label="t.filter">
        <button
          v-for="each in REPORT_FILTERS"
          :key="each"
          type="button"
          :aria-pressed="filter === each"
          :data-test="`filter-${each}`"
          @click="filter = each"
        >
          {{ t.filters[each] }}
        </button>
      </div>
      <div class="segmented" role="group" :aria-label="t.view">
        <button
          v-for="each in ['table', 'chart'] as const"
          :key="each"
          type="button"
          :aria-pressed="view === each"
          @click="view = each"
        >
          {{ t[each] }}
        </button>
      </div>
    </div>
    <p v-if="!shown.length" class="note">{{ t.noneShown }}</p>
    <ReportTable v-else-if="view === 'table'" :rows="shown" :selected="selected" @select="select" />
    <ReportChart v-else :groups="groups" :rows="shown" :selected="selected" @select="select" />
    <ReportEvidence v-if="row" ref="evidence" :row="row" />
    <ReportChecks v-if="report.checks?.length" :checks="report.checks" :rows="rows" @select="select" />
  </section>
</template>

<style scoped>
.report,
.report-head {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.report-head p {
  margin: 0;
}
.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 12px;
  color: var(--muted);
  font-size: var(--text-s);
}
.note {
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
