<script setup lang="ts">
/**
 * Der Reiter „Reviews“ eines Arbeitsstands (M15, Ticket 76; D49, Clickdummy `reviewOverview`): die
 * zugeordneten Tickets aus derselben Prüfliste wie im Feature Backlog, mit deren Zeilen. Offene
 * Prüftickets, entschiedene, nicht zugeordnete und ein fehlender Prüfstand stehen getrennt. Hier
 * fällt kein Urteil: Eine Zeile öffnet die vorhandene Prüfseite mit Rückweg hierher.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { Ticket } from '../../../../shared/workflow/model'
import { useMessages } from '../../composables/use-i18n'
import { useWorkContextReviews } from '../../composables/use-work-context-reviews'
import { useReviewReturnStore } from '../../stores/work-context-review-return'
import { useWorkContextLifecycleStore } from '../../stores/work-context-lifecycle'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { useReviewSeriesStore } from '../../stores/review-series'
import ReviewRow from '../workflow/ReviewRow.vue'
import WorkContextSeriesSetup from './WorkContextSeriesSetup.vue'

const props = defineProps<{ id: string }>()

const t = useMessages()
const words = computed(() => t.value.workContextReviews)
const model = useWorkContextReviews(() => props.id)
const board = useWorkflowStateStore()
const lifecycle = useWorkContextLifecycleStore()
const returning = useReviewReturnStore()
const root = useTemplateRef<HTMLElement>('root')
const titles = computed(() => new Map(board.features.map((item) => [item.id, item.title])))
const scroller = () => root.value?.closest<HTMLElement>('.body')

function open(path: string): void {
  returning.open(props.id, path, scroller()?.scrollTop ?? 0)
}
// Eine Serie beginnt nur über die ausdrückliche Auswahl; eine laufende wird fortgesetzt, nie ersetzt (Ticket 77).
const series = useReviewSeriesStore()
const selecting = ref(false)
function startSeries(tickets: Ticket[]): void {
  selecting.value = false
  const first = tickets[0]
  if (first && returning.arm(props.id, first.path, scroller()?.scrollTop ?? 0)) series.start(tickets)
}
function resumeSeries(): void {
  const head = series.current
  if (head && returning.arm(props.id, head.path, scroller()?.scrollTop ?? 0)) series.resume()
}
const assign = (path: string) => void lifecycle.link(props.id, { kind: 'ticket', ref: path })

// Zurück von der Prüfseite: dieselbe Zeile mit sichtbarem Fokus und dieselbe Scrollposition.
watch(
  [() => model.value.open.length + model.value.decided.length, () => returning.restore] as const,
  async ([rows, wanted]) => {
    if (!rows || wanted?.contextId !== props.id) return
    const restore = returning.take(props.id)
    await nextTick()
    const box = scroller()
    if (box && restore) box.scrollTop = restore.scroll
    const rowsShown = root.value?.querySelectorAll<HTMLElement>('[data-review-path]') ?? []
    const target = [...rowsShown].find((row) => row.dataset['reviewPath'] === restore?.focus)
    target
      ?.querySelector<HTMLElement>('button')
      ?.focus({ preventScroll: true, focusVisible: true } as Parameters<HTMLElement['focus']>[0])
  },
  { immediate: true, flush: 'post' }
)
</script>

<template>
  <section ref="root" class="work-context-reviews" :aria-label="words.tab">
    <header>
      <h3>{{ words.heading }} <span class="count">{{ model.open.length }}</span></h3>
      <button v-if="series.current" type="button" class="button small series-resume" @click="resumeSeries()">
        {{ t.workflow.reviewSeries.resume }}
      </button>
      <button v-else-if="model.open.length" type="button" class="button small series-start" @click="selecting = true">
        {{ t.workflow.reviewSeries.start }}
      </button>
    </header>
    <WorkContextSeriesSetup v-if="selecting" :tickets="model.open" @close="selecting = false" @start="startSeries" />
    <p v-if="model.state === 'unavailable'" class="none" role="status">{{ words.unavailable }}</p>
    <p v-else-if="model.state === 'unlinked'" class="none" role="status">{{ words.unlinked }}</p>
    <p v-else-if="!model.open.length" class="none" role="status">{{ words.nothing }}</p>
    <ul v-if="model.open.length" class="review-list">
      <li v-for="ticket in model.open" :key="ticket.path" :data-review-path="ticket.path">
        <ReviewRow
          :ticket="ticket"
          :feature="titles.get(ticket.feature) || ticket.feature"
          :since="board.snapshot?.reviewSince?.[ticket.path]"
          @open="open(ticket.path)"
        />
      </li>
    </ul>
    <template v-if="model.decided.length">
      <h4>{{ words.decided }}</h4>
      <ul>
        <li v-for="item in model.decided" :key="item.ticket.path" :data-review-path="item.ticket.path">
          <button type="button" class="row" @click="open(item.ticket.path)">
            <span class="text">
              <b class="truncate"><span class="number">#{{ item.ticket.number }}</span> {{ item.ticket.title }}</b>
              <small class="truncate"
                >{{ titles.get(item.ticket.feature) || item.ticket.feature }} ·
                {{ words.outcomes[item.outcome] }}</small
              >
            </span>
          </button>
        </li>
      </ul>
    </template>
    <ul v-if="model.other.length || model.missing.length || model.unclear.length" class="quiet-list">
      <li v-for="ticket in model.other" :key="ticket.path">
        <span class="text">
          <span class="truncate"><span class="number">#{{ ticket.number }}</span> {{ ticket.title }}</span>
          <small>{{ words.other }}</small>
        </span>
      </li>
      <li v-for="ref in model.missing" :key="'missing:' + ref">
        <span class="text"><span class="truncate mono">{{ ref }}</span><small>{{ words.missing }}</small></span>
      </li>
      <li v-for="ref in model.unclear" :key="'unclear:' + ref">
        <span class="text"><span class="truncate mono">{{ ref }}</span><small>{{ words.unclear }}</small></span>
      </li>
    </ul>
    <template v-if="model.candidates.length">
      <h4>{{ words.candidates }}</h4>
      <ul class="quiet-list">
        <li v-for="ticket in model.candidates" :key="ticket.path">
          <span class="text truncate"><span class="number">#{{ ticket.number }}</span> {{ ticket.title }}</span>
          <button
            type="button"
            class="button small"
            :aria-label="words.assignTicket(ticket.title)"
            @click="assign(ticket.path)"
          >
            {{ words.assign }}
          </button>
        </li>
      </ul>
    </template>
    <div>
      <button type="button" class="button small quiet" @click="returning.backlog()">{{ words.backlog }}</button>
    </div>
  </section>
</template>

<style scoped>
.work-context-reviews {
  display: grid;
  gap: 8px;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

h3,
h4 {
  margin: 0;
  font-size: var(--text-base);
}

h4 {
  margin-top: 8px;
  font-weight: 600;
}

.count,
.number,
small,
.none {
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 400;
}

.none {
  margin: 0;
}

ul {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.review-list {
  gap: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow: hidden;
}

.review-list li + li {
  border-top: 1px solid var(--line);
}

li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.quiet-list li {
  padding: 4px 8px;
}

.row {
  display: flex;
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.row:hover,
.row:focus-visible {
  background: var(--hover);
}

.text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.mono {
  font-family: var(--font-mono);
  font-size: var(--text-s);
}
</style>
