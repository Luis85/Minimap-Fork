<script setup lang="ts">
/**
 * Die Seite „Kosten“ (kosten/06, Variante A des Klick-Dummys): Kopf, ruhige Hinweise, die Summe
 * des Ordners mit ihrer Einordnung, der Verlauf je Tag, die Features, „Ohne Ticket“, die
 * teuersten Sessions und die Aufschlüsselungen. Beim Erscheinen meldet sie sich beim Store an,
 * beim Verlassen ab; ein neuer Stand behält Fokus und Scrollstand, denn Knöpfe und Zeilen
 * bleiben dieselben. Die Seiten für Epic, Feature, Ticket und Session (`scope`) baut kosten/07.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { costsBackLink } from '../../costs/back-link'
import { breakdownsOf, overlaps } from '../../costs/breakdowns'
import { costsCsv, exportNoticeText } from '../../costs/csv'
import { toolRows } from '../../costs/figures'
import { costsOverview } from '../../costs/overview'
import { basisFlags, costNotices, sumFigures } from '../../costs/summary'
import { useCostsStore } from '../../stores/costs'
import { useDialogsStore } from '../../stores/dialogs'
import { useSessionsStore } from '../../stores/sessions'
import { useTerminalsStore } from '../../stores/terminals'
import { useViewHistoryStore } from '../../stores/view-history'
import LoadingNotice from '../ui/LoadingNotice.vue'
import CostBasis from './CostBasis.vue'
import CostBreakdowns from './CostBreakdowns.vue'
import CostDayHistory from './CostDayHistory.vue'
import CostEmptyRange from './CostEmptyRange.vue'
import CostFeatureList from './CostFeatureList.vue'
import CostSumLine from './CostSumLine.vue'
import CostTopSessions from './CostTopSessions.vue'
import CostsHead from './CostsHead.vue'

const emit = defineEmits<{ back: [] }>()

const store = useCostsStore()
const sessions = useSessionsStore()
const terminals = useTerminalsStore()
const dialogs = useDialogsStore()
const viewHistory = useViewHistoryStore()
const t = useMessages()

onMounted(() => store.open())
onBeforeUnmount(() => store.close())

/** Der gewählte Tag im Verlauf. */
const selectedDay = ref<string | null>(null)

const overview = computed(() => store.data && costsOverview(store.data, store.range))
const figures = computed(() => (overview.value ? sumFigures(overview.value.total) : []))
const basis = computed(() => (overview.value ? basisFlags(overview.value.total, overview.value.context.data) : {}))
const breakdowns = computed(() => (overview.value ? breakdownsOf(overview.value.context, overview.value.total) : []))
const typesOverlap = computed(() => {
  const types = breakdowns.value.find((breakdown) => breakdown.kind === 'ticketType')
  return !!(types && overview.value && overlaps(types, overview.value.total.money))
})
const tools = computed(() => (overview.value ? toolRows(overview.value.total.sum.metrics) : []))
const notices = computed(() => (store.data ? costNotices(store.data) : []))
const exportText = computed(() => store.exportNotice && exportNoticeText(store.exportNotice))
const backLink = computed(() => costsBackLink(viewHistory.previous))
const openable = computed(() => new Set<string>((sessions.sessions ?? []).map(({ id }) => id)))
const customPrices = computed(() => !!store.data?.prices.own.length)

function back(): void {
  if (backLink.value.history) void viewHistory.back()
  else emit('back')
}

/** „Preise konfigurieren“ und „Preis eintragen“ öffnen den Dialog aus kosten/08. */
function prices(model?: string): void {
  dialogs.show(model === undefined ? { kind: 'cost-prices' } : { kind: 'cost-prices', model })
}

function exportCsv(): void {
  const shown = overview.value
  if (!shown) return
  const name = t.value.costs.page.export.fileName(shown.context.data.today)
  void store.exportCsv(name, costsCsv(shown.context, shown.total.ids))
}

function openSession(id: string): void {
  const session = sessions.sessions?.find((one) => one.id === id)
  if (session) void terminals.openSession(session)
}
</script>

<template>
  <section class="page has-back costs-page">
    <CostsHead
      v-model:range="store.range"
      :title="t.costs.title"
      :back="backLink.label"
      :root="store.data?.root"
      :custom-prices="customPrices"
      :csv="overview && !overview.empty ? t.costs.actions.csv : undefined"
      :prices="true"
      :exporting="store.exporting"
      @back="back"
      @prices="prices()"
      @csv="exportCsv"
    />
    <div class="body">
      <p v-for="notice in notices" :key="notice.key" class="notice" :data-cost-notice="notice.key">
        {{ notice.text }}
      </p>
      <p v-if="exportText" class="notice" role="status" data-cost-export>{{ exportText }}</p>
      <div v-if="store.failed && !store.data" class="notice" role="alert">
        {{ t.costs.page.loadFailed }}
        <button type="button" class="button" @click="store.retry()">{{ t.costs.page.retry }}</button>
      </div>
      <LoadingNotice v-else-if="!overview" :label="t.costs.page.loading" />
      <CostEmptyRange
        v-else-if="overview.empty"
        :range="store.range"
        :last-active-day="overview.lastActiveDay"
        @show-all="store.range = 'all'"
      />
      <template v-else>
        <CostSumLine :figures="figures"><CostBasis :flags="basis" @enter-price="prices" /></CostSumLine>
        <section class="cost-history-section" :aria-label="t.costs.history.title">
          <CostDayHistory v-model:selected="selectedDay" :days="overview.days" :range="store.range" />
        </section>
        <CostFeatureList
          v-model:grouped="store.groupByEpic"
          :features="overview.features"
          :epics="overview.epics"
          :without-ticket="overview.withoutTicket"
        />
        <CostTopSessions :rows="overview.topSessions" :range="store.range" :openable="openable" @open="openSession" />
        <CostBreakdowns :breakdowns="breakdowns" :tools="tools" :types-overlap="typesOverlap" />
      </template>
    </div>
  </section>
</template>

<style scoped>
.cost-history-section {
  margin-bottom: 28px;
}
</style>
