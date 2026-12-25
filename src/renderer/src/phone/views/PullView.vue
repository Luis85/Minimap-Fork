<script setup lang="ts">
/**
 * Ein Pull Request zum Lesen: Stand, laufende Sessions, Beschreibung mit Tickets, Änderungen, Prüfungen und Diskussion.
 * In der Übersicht führt ein Knopf in die Session dazu; fragt der Autopilot, antwortet man dort im Eingabefeld.
 */
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import { usePrMessages } from '../../composables/use-pr-messages'
import type { StartProblem } from '../api/starts'
import { askedQuestion } from '../asked-question'
import { useConnection } from '../composables/use-connection'
import { useHandover } from '../composables/use-handover'
import { usePull } from '../composables/use-pull'
import { usePullSessions } from '../composables/use-pull-sessions'
import { useRemoteText } from '../composables/use-remote-text'
import { ciOf, failedNames, pullNumber, pullTabWord, stateWords } from '../pull-words'
import type { Continuation, PullTab } from '../route'
import FailedChecks from './FailedChecks.vue'
import HandoverState from './HandoverState.vue'
import LoadingState from './LoadingState.vue'
import PullDock from './PullDock.vue'
import PullPanel from './PullPanel.vue'
import PullSessions from './PullSessions.vue'
import PullTabs from './PullTabs.vue'
import RequestCard from './RequestCard.vue'
import ViewHeader from './ViewHeader.vue'

const props = defineProps<{
  /** Die Zeile der Liste; sie steht da, bis die Einzelheiten geladen sind, und auch ohne sie. */
  pull: RemotePull
  /** Die Liste der Sessions; ohne ist die erste noch unterwegs. */
  rows: RemoteRow[] | undefined
  /** Eine Session dazu beginnt gerade, oder warum es nicht ging. */
  starting: boolean
  problem: StartProblem | undefined
}>()
const emit = defineEmits<{
  back: []
  gone: []
  ci: [ci: NonNullable<RemotePull['ci']>]
  /** Übergeben oder zurückgenommen: Im Backlog steht er jetzt woanders. */
  handed: []
  /** `suggested`: ein Vorschlag für die Nachricht. */
  open: [row: RemoteRow, suggested?: string]
  /** Eine neue Session dazu. */
  session: [from: Continuation, suggested?: string]
  start: [order: Omit<RemoteStart, 'request'>]
  device: []
}>()
/** Die Nachricht im Eingabefeld. */
const prompt = defineModel<string>({ required: true })
const tab = defineModel<PullTab>('tab', { required: true })
const t = useRemoteText()
const messages = usePrMessages()
const { online, device } = useConnection()
const { sessions, noWorktree, startIn } = usePullSessions(props.pull.id, () => props.rows)
const { answer, loading, failed, load } = usePull(props.pull.id, () => emit('gone'))

const {
  running: handing,
  problem: unhanded,
  hand
} = useHandover(async () => {
  await load()
  emit('handed')
})
const mayHand = computed(() => device.value.start)
/** Solange hier jemand am Pull Request arbeitet, bekommt ihn der Autopilot nicht. */
const working = computed(() => sessions.value.some(({ status }) => status === 'running' || status === 'needs-you'))

const panel = useId()
const shown = useTemplateRef('shown')
/** Wechselt den Reiter von einem Knopf aus, der dabei verschwindet: Der Fokus geht auf den neuen Inhalt. */
async function reveal(part: PullTab): Promise<void> {
  tab.value = part
  await nextTick()
  shown.value?.focus()
}
const row = computed(() => answer.value?.row ?? props.pull)
const view = computed(() => answer.value?.view)
const checked = computed(() => ciOf(view.value?.checks))
// Die Liste zeigt danach dasselbe Wort.
watch(answer, () => {
  if (checked.value) emit('ci', checked.value)
})
const failedChecks = computed(() => failedNames(view.value?.checks))
/** Wer von den Prüfungen aus beginnt, will meist, dass sie bestehen. */
const suggested = computed(() =>
  tab.value === 'checks' && failedChecks.value.length
    ? t.value.pulls.fixChecks(failedChecks.value.join(', '))
    : undefined
)
/** Arbeitet hier schon eine Session daran, steht die Frage nur noch zum Lesen da. */
const question = computed(() => {
  if (!row.value.question) return undefined
  const asked = askedQuestion(row.value.question)
  return working.value ? { ...asked, choices: [] } : asked
})
/** Die gewählte Antwort; sie gilt nur für diese Frage. */
const picked = ref('')
watch(
  () => row.value.question,
  () => (picked.value = '')
)
/** Das Projekt, in dem die Antwort auf die Frage des Autopiloten eine Session beginnt. */
const answerIn = computed(() => (row.value.handover === 'question' && !working.value ? startIn.value : undefined))
/** Solange der Autopilot ihn hat, beginnt hier sonst nichts. */
const beginIn = computed(() => (row.value.handover ? undefined : startIn.value))
/** Der Chat zu diesem Pull Request, in dem man weiterschreibt; was dich braucht, zuerst, wie in der Liste. */
const chat = computed(() => sessions.value.find(({ kind, closed }) => kind === 'native' && !closed))
const giving = computed(() => !!row.value.ready && mayHand.value)
const locked = computed(() => handing.value || !online.value || working.value || props.starting)
const states = computed(() => {
  const ci = checked.value ?? row.value.ci
  return stateWords({ ...row.value, ...(ci && { ci }) }, messages.value.pullRequests, t.value.pulls)
})
const unread = computed(() => {
  if (failed.value) return t.value.pulls.oneUnread
  return view.value?.problem && t.value.pulls.problem[view.value.problem]
})
</script>

<template>
  <article>
    <ViewHeader :title="row.title" @back="$emit('back')" />
    <p class="state">
      <span v-if="row.number !== undefined">{{ pullNumber(row) }}</span>
      <span v-for="word in states" :key="word.text" :class="{ bad: word.bad }">{{ word.text }}</span>
    </p>
    <PullTabs v-model="tab" :panel="panel" />
    <div v-if="unread" class="notice problem" role="status">
      <span>{{ unread }}</span>
      <button type="button" class="button" :disabled="loading" @click="load">{{ t.retry }}</button>
    </div>
    <p v-if="unhanded" class="notice" role="alert">{{ t.autopilot.problem[unhanded] }}</p>
    <div
      :id="panel"
      ref="shown"
      :key="tab"
      class="scroll"
      role="tabpanel"
      tabindex="0"
      :aria-label="pullTabWord(tab, messages.pullRequests)"
    >
      <div v-if="tab === 'overview' && row.handover" class="autopilot">
        <HandoverState
          :state="row.handover"
          :allowed="mayHand"
          :locked="locked"
          @back="hand(row.id, 'take-back')"
          @resume="hand(row.id, 'resume')"
        />
      </div>
      <RequestCard v-if="tab === 'overview' && question" v-model="picked" :request="question" />
      <FailedChecks v-if="tab === 'overview' && failedChecks.length" :names="failedChecks" @open="reveal('checks')" />
      <PullSessions v-if="tab === 'overview' && sessions.length" :sessions="sessions" @open="$emit('open', $event)" />
      <PullPanel v-if="view" :tab="tab" :view="view" :row="row" :no-worktree="noWorktree" />
      <LoadingState v-else-if="loading" />
    </div>
    <div v-if="answerIn && tab !== 'overview'" class="dock choice">
      <button type="button" class="button primary" @click="reveal('overview')">{{ t.reply }}</button>
    </div>
    <PullDock
      v-else-if="answerIn"
      v-model="prompt"
      :pull="row"
      :project="answerIn"
      :answer="picked"
      :starting="starting"
      :problem="problem"
      @start="$emit('start', $event)"
      @device="$emit('device')"
    />
    <div v-else-if="(tab === 'overview' || suggested) && (giving || chat || beginIn)" class="dock choice">
      <button
        v-if="giving && tab === 'overview'"
        type="button"
        class="button"
        :disabled="locked"
        @click="hand(row.id, 'give')"
      >
        {{ t.autopilot.give }}
      </button>
      <button v-if="chat" type="button" class="button primary" @click="$emit('open', chat, suggested)">
        {{ t.pulls.enter }}
      </button>
      <button
        v-else-if="beginIn"
        type="button"
        class="button primary"
        :disabled="!online || handing"
        @click="$emit('session', { projectId: beginIn }, suggested)"
      >
        {{ t.pulls.start }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.state {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 2px 14px;
  margin: 0;
  padding: 10px 16px 6px;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}

@media (max-height: 420px) {
  .state {
    display: none;
  }
}

.autopilot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  margin-top: 8px;
}

.problem {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
</style>
