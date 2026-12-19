<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import {
  DATA_PAGE,
  assignment,
  assignmentState,
  assignmentWord,
  cellText,
  chartBars,
  columnTitle,
  csvName,
  dataCsv,
  evidenceQuote,
  shownRows,
  type DataBlock,
  type DataOrder
} from '../../sessions/native-data-view'

const props = defineProps<{ block: DataBlock }>()
const emit = defineEmits<{ quote: [text: string] }>()

const messages = useMessages()
const t = computed(() => messages.value.nativeChat.blocks.data)
const view = ref<'table' | 'chart'>('table')
const order = shallowRef<DataOrder>()
const limit = ref(DATA_PAGE)
const selected = ref<string>()
const exportUrl = ref<string>()
const evidenceView = useTemplateRef<HTMLElement>('evidenceView')
const downloadLink = useTemplateRef<HTMLAnchorElement>('downloadLink')
const exportButton = useTemplateRef<HTMLButtonElement>('exportButton')
const scopeId = useId()

const rows = computed(() => shownRows(props.block, order.value, limit.value, currentLocale()))
const bars = computed(() => chartBars(props.block, rows.value))
const unit = computed(() => props.block.columns.find((column) => column.key === props.block.chart?.value)?.unit)
const scope = computed(() => t.value.scope(rows.value.length, props.block.rows.length, props.block.columns.length))
const origin = computed(() =>
  props.block.sources
    .map((source) => (source.revision ? `${source.label} · ${t.value.revision} ${source.revision}` : source.label))
    .join('; ')
)
const row = computed(() => props.block.rows.find((item) => item.rowId === selected.value))
const result = computed(() => row.value && assignment(props.block, row.value))
const states = computed(
  () => new Map(rows.value.map((item) => [item.rowId, assignmentState(props.block, item, t.value)]))
)

function text(value: string | number | null) {
  return cellText(value, currentLocale())
}
function sorted(index: number) {
  if (order.value?.column !== index) return undefined
  return order.value.descending ? 'descending' : 'ascending'
}
function sort(index: number) {
  order.value = { column: index, descending: order.value?.column === index && !order.value.descending }
}
async function select(rowId: string) {
  selected.value = rowId
  await nextTick()
  evidenceView.value?.focus()
}
function quote() {
  if (row.value) emit('quote', evidenceQuote(props.block, row.value, t.value, currentLocale()))
}

function closeExport() {
  if (!exportUrl.value) return
  URL.revokeObjectURL(exportUrl.value)
  exportUrl.value = undefined
  // Der Fokus bleibt am Export, wenn sein Link verschwindet.
  if (downloadLink.value && document.activeElement === downloadLink.value) exportButton.value?.focus()
}
function cancelExport() {
  closeExport()
  exportButton.value?.focus()
}
async function toggleExport() {
  if (exportUrl.value) return closeExport()
  const csv = dataCsv(props.block, rows.value)
  exportUrl.value = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
  await nextTick()
  downloadLink.value?.focus()
}
// Ein geänderter Umfang braucht einen neuen Blick auf den Export.
watch(rows, closeExport)
onBeforeUnmount(closeExport)
</script>
<template>
  <header>
    <strong data-find-text>{{ block.title }}</strong>
    <div v-if="block.chart" class="segmented" role="group" :aria-label="t.view">
      <button
        v-for="item in ['table', 'chart'] as const"
        :key="item"
        type="button"
        :aria-pressed="view === item"
        @click="view = item"
      >
        {{ t[item] }}
      </button>
    </div>
  </header>
  <div v-if="view === 'table'" class="scroll" tabindex="0" role="region" :aria-label="block.title">
    <table>
      <thead>
        <tr>
          <th v-for="(column, index) in block.columns" :key="column.key" scope="col" :aria-sort="sorted(index)">
            <button class="button quiet small" type="button" @click="sort(index)">
              {{ columnTitle(column)
              }}<span v-if="sorted(index)" aria-hidden="true">{{ sorted(index) === 'ascending' ? ' ↑' : ' ↓' }}</span>
            </button>
          </th>
          <th scope="col">{{ t.evidence }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in rows" :key="item.rowId" :data-selected="item.rowId === selected || undefined">
          <template v-for="(value, index) in item.cells" :key="index">
            <th v-if="index === 0" scope="row">
              <button
                class="button quiet small"
                type="button"
                :aria-pressed="item.rowId === selected"
                @click="select(item.rowId)"
              >
                <span v-if="text(value) === undefined" class="missing">{{ t.missing }}</span
                ><template v-else>{{ text(value) }}</template>
              </button>
            </th>
            <td v-else :class="{ number: block.columns[index]?.kind === 'number' }">
              <span v-if="text(value) === undefined" class="missing">{{ t.missing }}</span
              ><template v-else>{{ text(value) }}</template>
            </td>
          </template>
          <td class="state">{{ states.get(item.rowId) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
  <ul v-else class="bars" :aria-label="block.title">
    <li v-for="bar in bars" :key="bar.rowId">
      <button
        class="button quiet small"
        type="button"
        :aria-pressed="bar.rowId === selected"
        @click="select(bar.rowId)"
      >
        <span class="label">{{ bar.label }}</span
        ><span class="track" aria-hidden="true"><i :style="{ width: bar.share * 100 + '%' }" /></span
        ><span class="value">{{ bar.value === null ? t.missing : text(bar.value) + (unit ? ' ' + unit : '') }}</span
        ><span class="state">{{ states.get(bar.rowId) }}</span>
      </button>
    </li>
  </ul>
  <p class="origin">{{ origin ? `${t.origin}: ${origin}` : t.noSource }}</p>
  <div class="scope-row">
    <span :id="scopeId" class="scope">{{ scope }}</span>
    <button v-if="rows.length < block.rows.length" class="button quiet small" type="button" @click="limit += DATA_PAGE">
      {{ t.more }}
    </button>
    <button
      ref="exportButton"
      class="button quiet small"
      type="button"
      :aria-expanded="!!exportUrl"
      :aria-describedby="scopeId"
      @click="toggleExport"
    >
      {{ t.export }}
    </button>
  </div>
  <div v-if="exportUrl" class="export">
    <a
      ref="downloadLink"
      class="button small"
      :href="exportUrl"
      :download="csvName(block)"
      :aria-describedby="scopeId"
      >{{ t.download }}</a
    >
    <button class="button quiet small" type="button" @click="cancelExport">{{ t.cancel }}</button>
  </div>
  <section v-if="row && result" ref="evidenceView" class="evidence" tabindex="-1" :aria-label="t.evidence">
    <strong>{{ text(row.cells[0] ?? null) ?? t.missing }}</strong>
    <p :class="result.state">{{ assignmentWord(result, t) }}</p>
    <p v-if="'source' in result || row.evidence" class="meta">
      <span v-if="'source' in result">{{ t.source }}: {{ result.source.label }}</span>
      <span v-if="row.evidence?.revision">{{ t.revision }} {{ row.evidence.revision }}</span>
      <span v-if="row.evidence?.location">{{ row.evidence.location }}</span>
    </p>
    <blockquote v-if="row.evidence?.excerpt" dir="auto">{{ t.excerpt(row.evidence.excerpt) }}</blockquote>
    <div>
      <button class="button quiet small" type="button" @click="quote">{{ t.reference }}</button>
    </div>
  </section>
</template>
<style scoped>
header,
.scope-row,
.export {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
header strong {
  flex: 1;
  min-width: 0;
}
.scroll {
  overflow-x: auto;
  max-width: 100%;
}
table {
  border-collapse: collapse;
  font-size: var(--text-s);
}
th,
td {
  padding: 2px 8px;
  border-bottom: 1px solid var(--line);
  text-align: start;
  white-space: nowrap;
}
td.number {
  text-align: end;
  font-variant-numeric: tabular-nums;
}
tr[data-selected] {
  background: var(--selected);
}
.missing,
.state,
.origin,
.scope,
.meta {
  color: var(--muted);
  font-size: var(--text-s);
}
.bars {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.bars button {
  display: grid;
  grid-template-columns: minmax(6ch, 14ch) 1fr auto auto;
  align-items: center;
  gap: 8px;
  width: 100%;
  text-align: start;
}
.track {
  height: 8px;
  border-radius: 2px;
  background: var(--line);
}
.track i {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--accent);
}
.value {
  font-variant-numeric: tabular-nums;
}
.origin {
  margin: 0;
}
.evidence {
  display: grid;
  gap: 4px;
  padding: 8px 10px;
  border-inline-start: 2px solid var(--line);
}
.evidence p {
  margin: 0;
}
.evidence .unchecked {
  color: var(--amber);
}
.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0 10px;
}
blockquote {
  margin: 0;
}
@media (forced-colors: active) {
  .track i {
    background: CanvasText;
  }
}
</style>
