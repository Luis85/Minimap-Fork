<script setup lang="ts">
/**
 * Der Reiter „Tickets“ im Dialog „Autopilot“ (always-on-agents/08, Q13, Q33,
 * Q36): was dich braucht, zuerst. Hängengeblieben mit Ursache als Wort, Zeit,
 * Worktree, aufklappbarer Ausgabe und „Erneut starten“ („Startet …“), dazu
 * „Worktree fehlt“ ohne Knopf (aufräumen im Reiter „Worktrees“, Q37); In Arbeit
 * mit *braucht dich* zuerst; Als Nächstes aus der Auslöserspalte in der Folge
 * des Wächters; Blockiert zugeklappt; die letzten abgeschlossenen Läufe, die
 * oben nicht schon stehen. Eine Zeile ist keine Aktion, nur ihr Knopf.
 */
import { computed, ref } from 'vue'
import { worktreeName } from '../../../../shared/git/worktrees'
import type { Session } from '../../../../shared/session'
import { resultTone, ticketSections, columnTitleOf } from '../../autopilot/autopilot-view'
import { useMessages } from '../../composables/use-i18n'
import { statusClass } from '../../sessions/status'
import { useAutopilotStore } from '../../stores/autopilot'
import { useSessionsStore } from '../../stores/sessions'
import { useWorkflowStateStore } from '../../stores/workflow-state'
import { formatTime, formatWhen } from '../../util/format'
import AppIcon from '../ui/AppIcon.vue'
import AutopilotTicketRow from './AutopilotTicketRow.vue'

const emit = defineEmits<{ open: [session: Session] }>()

const autopilot = useAutopilotStore()
const board = useWorkflowStateStore()
const sessions = useSessionsStore()
const t = useMessages()

const sections = computed(() =>
  autopilot.view ? ticketSections(autopilot.view, board.tickets, sessions.sessions ?? []) : undefined
)
const stuckCount = computed(() => (sections.value ? sections.value.stuck.length + sections.value.missing.length : 0))
const column = computed(() => {
  const trigger = autopilot.view?.trigger
  return trigger && trigger.kind !== 'none' ? columnTitleOf(trigger.column, board.config?.columns ?? []) : ''
})

/** Die aufgeklappten Ausgaben, je Ticket. */
const outputs = ref<readonly string[]>([])
const toggleOutput = (path: string): void => {
  outputs.value = outputs.value.includes(path) ? outputs.value.filter((one) => one !== path) : [...outputs.value, path]
}
const outputId = (path: string): string => `autopilot-output-${path.replace(/[^\w-]/g, '-')}`
const iso = (at: number): string => new Date(at).toISOString()
/** Warum das letzte „Erneut starten“ nichts startete, als Wort. */
const refusalText = (path: string): string | undefined => {
  const refusal = autopilot.refusalOf(path)
  return refusal && t.value.autopilot.tickets.refused[refusal]
}
</script>

<template>
  <template v-if="sections">
    <section v-if="stuckCount" class="group" aria-labelledby="autopilot-stuck">
      <h2 id="autopilot-stuck">{{ t.autopilot.tickets.stuck }} <span class="count">({{ stuckCount }})</span></h2>
      <ul class="ticket-list">
        <AutopilotTicketRow v-for="row in sections.stuck" :key="row.label.path" :label="row.label" stacked>
          <span class="status" :class="resultTone(row.result)"
            ><span class="status-dot" aria-hidden="true"></span
            ><span class="status-word">{{ t.status.autopilotRun[row.result] }}</span></span
          >
          <time v-if="row.at !== undefined" :datetime="iso(row.at)" :title="formatTime(row.at)">{{
            formatWhen(row.at)
          }}</time>
          <span v-if="row.worktree" class="worktree"
            ><AppIcon name="branch" /><span class="worktree-name">{{ worktreeName(row.worktree) }}</span></span
          >
          <span class="push">
            <span v-if="refusalText(row.label.path)" class="refused">{{ refusalText(row.label.path) }}</span>
            <button
              v-if="row.output"
              type="button"
              class="button quiet output-toggle"
              :aria-expanded="outputs.includes(row.label.path)"
              :aria-controls="outputId(row.label.path)"
              @click="toggleOutput(row.label.path)"
            >
              {{ t.autopilot.tickets.output }}<AppIcon name="right" />
            </button>
            <button
              type="button"
              class="button retry"
              :disabled="autopilot.isRetrying(row.label.path)"
              @click="autopilot.retry(row.label.path)"
            >
              {{ autopilot.isRetrying(row.label.path) ? t.autopilot.tickets.retrying : t.autopilot.tickets.retry }}
            </button>
          </span>
          <template v-if="row.output && outputs.includes(row.label.path)" #after>
            <pre :id="outputId(row.label.path)" class="output output-block">{{ row.output }}</pre>
          </template>
        </AutopilotTicketRow>
        <AutopilotTicketRow v-for="label in sections.missing" :key="label.path" :label="label" stacked>
          <span class="status status-failed"
            ><span class="status-dot" aria-hidden="true"></span
            ><span class="status-word">{{ t.autopilot.tickets.worktreeMissing }}</span></span
          >
        </AutopilotTicketRow>
      </ul>
    </section>

    <section class="group working" aria-labelledby="autopilot-working">
      <h2 id="autopilot-working">
        {{ t.autopilot.tickets.working }} <span class="count">({{ sections.working.length }})</span>
      </h2>
      <ul v-if="sections.working.length" class="ticket-list">
        <AutopilotTicketRow v-for="row in sections.working" :key="row.label.path" :label="row.label">
          <span class="status" :class="statusClass(row.status === 'starting' ? undefined : row.status)"
            ><span class="status-dot" aria-hidden="true"></span
            ><span class="status-word">{{
              row.status === 'starting' ? t.autopilot.tickets.starting : t.status.session[row.status]
            }}</span></span
          >
          <time v-if="row.since !== undefined" :datetime="iso(row.since)" :title="formatTime(row.since)">{{
            formatWhen(row.since)
          }}</time>
          <span v-if="row.worktree" class="worktree"
            ><AppIcon name="branch" /><span class="worktree-name">{{ worktreeName(row.worktree) }}</span></span
          >
          <button v-if="row.session" type="button" class="button open" @click="emit('open', row.session)">
            {{ t.autopilot.tickets.open }}
          </button>
        </AutopilotTicketRow>
      </ul>
      <p v-else class="empty">{{ t.autopilot.tickets.none }}</p>
    </section>

    <section v-if="column" class="group" aria-labelledby="autopilot-next">
      <h2 id="autopilot-next">
        {{ t.autopilot.tickets.next(column) }} <span class="count">({{ sections.next.length }})</span>
      </h2>
      <ul v-if="sections.next.length" class="ticket-list scroll">
        <AutopilotTicketRow v-for="label in sections.next" :key="label.path" :label="label" />
      </ul>
      <p v-else class="empty">{{ t.autopilot.columnEmpty(column) }}</p>
    </section>

    <details v-if="sections.blocked.length" class="group blocked">
      <summary>
        <h2>{{ t.autopilot.tickets.blocked }} <span class="count">({{ sections.blocked.length }})</span></h2>
        <AppIcon name="right" />
      </summary>
      <ul class="ticket-list">
        <AutopilotTicketRow v-for="row in sections.blocked" :key="row.label.path" :label="row.label">
          <template v-if="row.blockers">{{ t.autopilot.tickets.blockedBy(row.blockers) }}</template>
        </AutopilotTicketRow>
      </ul>
    </details>

    <section class="group" aria-labelledby="autopilot-recent">
      <h2 id="autopilot-recent">{{ t.autopilot.tickets.recent }}</h2>
      <ul v-if="sections.recent.length" class="ticket-list">
        <AutopilotTicketRow v-for="row in sections.recent" :key="`${row.label.path}-${row.start}`" :label="row.label">
          <span class="status" :class="resultTone(row.result)"
            ><span v-if="resultTone(row.result)" class="status-dot" aria-hidden="true"></span
            ><span :class="{ 'status-word': resultTone(row.result) }">{{
              t.status.autopilotRun[row.result]
            }}</span></span
          >
          <time :datetime="iso(row.end)" :title="`${formatTime(row.start)} – ${formatTime(row.end)}`">{{
            formatWhen(row.end)
          }}</time>
        </AutopilotTicketRow>
      </ul>
      <p v-else class="empty">{{ t.autopilot.tickets.none }}</p>
    </section>
  </template>
</template>

<style scoped>
/* Ausgabe eines gescheiterten Schritts: `.output-block` (styles/components.css), wie im Aufbau (StartSteps.vue). */
.output {
  box-sizing: border-box;
  margin: 0 8px 6px;
  max-height: 160px;
  background: var(--base);
  line-height: 1.45;
}

.ticket-list {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* „Als Nächstes“ scrollt ab sechs Zeilen. */
.ticket-list.scroll {
  max-height: calc(6 * 36px);
  overflow-y: auto;
}

.output-toggle .ui-icon {
  width: 12px;
  height: 12px;
  margin: 0 0 0 3px;
  transform: rotate(90deg);
  transition: transform 0.12s ease-out;
}

.output-toggle[aria-expanded='true'] .ui-icon {
  transform: rotate(-90deg);
}

.push {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-inline-start: auto;
}

/* „Blockiert“ zugeklappt, Pfeil nach rechts, aufgeklappt nach unten. */
details.group {
  display: block;
}

details > summary {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  list-style: none;
  border-radius: var(--radius-s);
}

details > summary::-webkit-details-marker {
  display: none;
}

details > summary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

details > summary .ui-icon {
  width: 13px;
  height: 13px;
  color: var(--muted);
  transition: transform 0.12s ease-out;
}

details[open] > summary .ui-icon {
  transform: rotate(90deg);
}

details[open] > summary {
  margin-bottom: 10px;
}

@media (prefers-reduced-motion: reduce) {
  .output-toggle .ui-icon,
  details > summary .ui-icon {
    transition: none;
  }
}
</style>
