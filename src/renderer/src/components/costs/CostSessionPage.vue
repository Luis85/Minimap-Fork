<script setup lang="ts">
/**
 * Die Kostenseite einer Session (kosten/07): im Kopf Kennung, Status und wo sie zählt (Tickets,
 * Feature, Epic, je ein Verweis) mit „Session öffnen“ (Vollbild wie ein Klick auf die Kachel);
 * die Summenzeile mit gemeldetem und geschätztem Betrag, Beginn, Ende, Laufzeit und Modellzeit;
 * die Tabellen nach Modell, Art der Tokens, Provider und Effort; alle Kennzahlen aus kosten/12;
 * der Verlauf über ihre Tage und darunter die Sessions, die sie gestartet hat, mit eigener Summe.
 */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { lastActiveDayOf } from '../../costs/cost-totals'
import { sessionFigures, sessionPage } from '../../costs/session-page'
import { useCostsStore } from '../../stores/costs'
import { useSessionsStore } from '../../stores/sessions'
import { useTerminalsStore } from '../../stores/terminals'
import AppIcon from '../ui/AppIcon.vue'
import CostDayHistory from './CostDayHistory.vue'
import CostPageFrame from './CostPageFrame.vue'
import CostScopeLink from './CostScopeLink.vue'
import CostSessionMetrics from './CostSessionMetrics.vue'
import CostSessionStatus from './CostSessionStatus.vue'
import CostSessionTable from './CostSessionTable.vue'
import CostSessionTables from './CostSessionTables.vue'
import CostSum from './CostSum.vue'
import './cost-page.css'

const props = defineProps<{ scope: { kind: 'session'; id: string } }>()
const emit = defineEmits<{ back: [] }>()
const store = useCostsStore()
const sessions = useSessionsStore()
const terminals = useTerminalsStore()
const t = useMessages()

const selectedDay = ref<string | null>(null)
const page = computed(() => store.context && sessionPage(store.context, props.scope.id))
const figures = computed(() => (page.value ? sessionFigures(page.value) : []))
const lastActive = computed(() => page.value && store.data && lastActiveDayOf(store.data, page.value.sessions))
/** Nur eine Session, die die Session-Liste kennt, lässt sich öffnen. */
const listed = computed(() => sessions.sessions?.find(({ id }) => id === props.scope.id))
</script>

<template>
  <CostPageFrame
    :scope="scope"
    :title="page?.title ?? ''"
    :csv="t.costs.actions.csvSession"
    :ids="page?.total.ids"
    :found="!!page"
    :empty="!page?.total.sum.sessions"
    :last-active-day="lastActive"
    @back="emit('back')"
  >
    <template #meta>
      <code class="mono" data-cost-session-id>{{ scope.id }}</code>
      <span aria-hidden="true">·</span>
      <template v-if="page?.status">
        <CostSessionStatus :status="page.status" />
        <span aria-hidden="true">·</span>
      </template>
      <template v-for="place in page?.tickets ?? []" :key="place.id">
        <CostScopeLink :scope="{ kind: 'ticket', id: place.id }">{{ place.title }}</CostScopeLink>
        <span aria-hidden="true">·</span>
      </template>
      <template v-for="place in page?.features ?? []" :key="place.id">
        <CostScopeLink :scope="{ kind: 'feature', id: place.id }">{{ place.title }}</CostScopeLink>
        <span aria-hidden="true">·</span>
      </template>
      <template v-for="place in page?.epics ?? []" :key="place.id">
        <CostScopeLink :scope="{ kind: 'epic', id: place.id }">{{ place.title }}</CostScopeLink>
        <span aria-hidden="true">·</span>
      </template>
      <template v-if="page && !page.tickets.length && !page.features.length && !page.epics.length">
        <CostScopeLink :scope="{ kind: 'without-ticket' }">{{ t.costs.groups.noTicket }}</CostScopeLink>
        <span aria-hidden="true">·</span>
      </template>
    </template>
    <template #actions>
      <button
        v-if="listed"
        type="button"
        class="button quiet"
        data-cost-open-session
        @click="listed && terminals.openSession(listed)"
      >
        <AppIcon name="expand" /> {{ t.costs.actions.openSession }}
      </button>
    </template>
    <template v-if="page">
      <CostSum :total="page.total" :figures="figures" />
      <p v-if="page.notes.length" class="cost-notes session-notes">
        <span v-for="note in page.notes" :key="note.key" class="cost-note" :data-cost-note="note.key">
          {{ note.text }}
        </span>
      </p>
      <CostSessionTables :tables="page.tables" />
      <CostSessionMetrics :metrics="page.total.sum.metrics" />
      <section class="cost-section" :aria-label="t.costs.history.title">
        <div class="cost-section-head"><h2>{{ t.costs.history.title }}</h2></div>
        <CostDayHistory v-model:selected="selectedDay" :days="page.days" :range="store.range" />
      </section>
      <section v-if="page.startedTotal" class="cost-section" aria-labelledby="cost-started-title">
        <div class="cost-section-head">
          <h2 id="cost-started-title">{{ t.costs.sections.started }}</h2>
          <span class="muted">{{ t.costs.sections.startedNote }}</span>
        </div>
        <CostSessionTable :lines="page.started" :total="page.startedTotal" :foot-label="t.costs.columns.startedSum" />
      </section>
    </template>
  </CostPageFrame>
</template>

<style scoped>
.session-notes {
  margin: -8px 0 20px;
}
</style>
