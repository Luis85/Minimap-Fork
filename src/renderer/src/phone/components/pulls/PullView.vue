<script setup lang="ts">
/**
 * Ein Pull Request zum Lesen: Stand, laufende Sessions, Beschreibung mit Tickets, Änderungen, Prüfungen und Diskussion.
 * In der Übersicht führt ein Knopf in die Session dazu; fragt der Autopilot, antwortet man dort im Eingabefeld.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../../shared/remote'
import { pullWaits, type RemotePull } from '../../../../../shared/remote/pulls'
import { usePrMessages } from '../../../composables/use-pr-messages'
import type { StartProblem } from '../../api/starts'
import { askedQuestion } from '../../pulls/asked-question'
import { useCheckFix } from '../../composables/use-check-fix'
import { useConnection } from '../../composables/use-connection'
import { useHandover } from '../../composables/use-handover'
import { usePull } from '../../composables/use-pull'
import { usePullSessions } from '../../composables/use-pull-sessions'
import { useRemoteText } from '../../composables/use-remote-text'
import { ciOf, failedNames, pullTabWord } from '../../pulls/pull-words'
import { chatOf } from '../../pulls/pull-deeds'
import type { PullTab } from '../../route'
import MapButton from '../sessions/MapButton.vue'
import SessionStart from '../start/SessionStart.vue'
import PullDock from './PullDock.vue'
import PullFamily from './PullFamily.vue'
import PullHead from './PullHead.vue'
import PullNotes from './PullNotes.vue'
import PullNow from './PullNow.vue'
import PullPanel from './PullPanel.vue'
import PullProgress from './PullProgress.vue'
import PullSessions from './PullSessions.vue'
import PullTabs from './PullTabs.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenDock from '../frame/ScreenDock.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import ScreenView from '../frame/ScreenView.vue'

const props = defineProps<{
  /** Die Zeile der Liste; sie steht da, bis die Einzelheiten geladen sind, und auch ohne sie. */
  pull: RemotePull
  /** Die Liste der Sessions; ohne ist die erste noch unterwegs. */
  rows: RemoteRow[] | undefined
  /** Darunter schreibt das Eingabefeld an eine verknüpfte Session (remote-control/269). */
  linked: boolean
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
  map: [at: RemoteRow]
  /** Ein Vorschlag für die Nachricht, mit der hier eine Session beginnt. */
  suggest: [text: string]
  start: [order: Omit<RemoteStart, 'request'>]
  /** Hier antworten statt an die verknüpfte Session schreiben. */
  release: []
  device: []
  /** Eines seiner Tickets zum Lesen; der Pfad im Projekt. */
  ticket: [path: string]
}>()
/** Die Nachricht im Eingabefeld. */
const prompt = defineModel<string>({ required: true })
const tab = defineModel<PullTab>('tab', { required: true })
/** Die Liste der Tickets steht offen da. */
const unfolded = defineModel<boolean>('unfolded', { required: true })
const overview = computed(() => tab.value === 'overview')
const t = useRemoteText()
const messages = usePrMessages()
const { online, cut, device } = useConnection()
const { sessions, noWorktree, startIn } = usePullSessions(props.pull.id, () => props.rows)
const { answer, awaited, failed, load, lookAgain } = usePull(props.pull.id, () => emit('gone'))

const {
  running: handing,
  problem: unhanded,
  hand
} = useHandover(async () => {
  await load()
  emit('handed')
})
/** Solange hier jemand am Pull Request arbeitet, bekommt ihn der Autopilot nicht. */
const working = computed(() => sessions.value.some(({ status }) => status === 'running' || status === 'needs-you'))

const panel = useId()
const shown = useTemplateRef<{ $el: HTMLElement }>('shown')
/** Wechselt den Reiter von einem Knopf aus, der dabei verschwindet: Der Fokus geht auf den neuen Inhalt. */
async function reveal(part: PullTab): Promise<void> {
  tab.value = part
  await nextTick()
  shown.value?.$el.focus()
}
function answerHere(): void {
  if (props.linked) emit('release')
  void reveal('overview')
}
// Bis zum vollen Stand gilt die Zeile der Liste: Sie kann jünger sein als der gemerkte.
const row = computed(() => (answer.value && !answer.value.pending ? answer.value.row : props.pull))
const view = computed(() => answer.value?.view)
/** Der Stand aus eben gelesenen Prüfungen; gemerkte gehen der Liste nicht vor. */
const checked = computed(() => (answer.value?.agoMs === undefined ? ciOf(view.value?.checks) : undefined))
/** Die Zeile mit dem jüngsten Stand der Prüfungen. */
const now = computed((): RemotePull => ({ ...row.value, ...(checked.value && { ci: checked.value }) }))
// Die Liste zeigt danach dasselbe Wort.
watch(answer, () => {
  if (checked.value) emit('ci', checked.value)
})
/** An einem erledigten gibt es nichts mehr zu tun; er steht nur zum Lesen da. */
const done = computed(() => !!row.value.done)
const failedChecks = computed(() => (done.value ? [] : failedNames(view.value?.checks)))
/** Rot ist die CI schon nach der Liste: Ihr Platz steht dann fest, bevor die Namen da sind und auch, wenn sie ausbleiben. */
const failing = computed(() => {
  if (failedChecks.value.length) return failedChecks.value
  return row.value.ci === 'failed' && !checked.value && !done.value ? [] : undefined
})
const waits = computed(() => {
  const reason = pullWaits(now.value)
  // Rote Prüfungen und die Frage des Autopiloten haben ihre eigene Zeile.
  return reason === 'ci' || (reason === 'answer' && now.value.handover) ? undefined : reason
})
/** Der Chat, der auf dich wartet. */
const asking = computed(() => sessions.value.find(({ status }) => status === 'needs-you'))
const more = useTemplateRef('more')
/** Von einer kurzen Zeile oben zum Ausführlichen. */
function toMore(): void {
  more.value?.focus({ preventScroll: true })
  more.value?.scrollIntoView({ block: 'start' })
}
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
const beginIn = computed(() => (row.value.handover || done.value ? undefined : startIn.value))
const chat = computed(() => chatOf(sessions.value))
const giving = computed(() => !!row.value.ready && device.value.start && overview.value)
/** Die Antwort auf die Frage steht hinter einem Knopf: in einem anderen Reiter oder statt der verknüpften Session. */
const asks = computed(() => !!answerIn.value && (props.linked || !overview.value))
const { fix, solve, suggestFix, suggestSolution } = useCheckFix({
  failed: () => failedChecks.value,
  chat: () => chat.value,
  begins: () => !!beginIn.value,
  locked: () => !online.value || handing.value || props.starting || !!prompt.value.trim(),
  toChat: (at, text) => emit('open', at, text),
  toPull: (text) => emit('suggest', text)
})
const locked = computed(() => handing.value || !online.value || working.value || props.starting)
</script>

<template>
  <ScreenView>
    <template #header>
      <ScreenTop :title="row.title" whole @back="$emit('back')">
        <PullHead :pull="row" :ci="done ? undefined : now.ci" />
        <template #end
          ><MapButton :chats="sessions.map(({ id }) => id)" :rows="rows" @open="$emit('map', $event)"
        /></template>
      </ScreenTop>
      <PullTabs v-model="tab" :panel="panel" />
      <ScreenNotice alert :text="unhanded && t.autopilot.problem[unhanded]" />
    </template>
    <ScreenContent
      :id="panel"
      ref="shown"
      :steady="answer"
      :key="tab"
      role="tabpanel"
      tabindex="0"
      :aria-label="pullTabWord(tab, messages.pullRequests)"
    >
      <PullPanel
        :tab="tab"
        :answer="answer"
        :row="now"
        :no-worktree="noWorktree"
        :loading="awaited"
        :failed="failed && !cut"
        :fix="fix"
        @retry="load"
        @fix="suggestFix"
      >
        <template #notes>
          <PullNotes
            :handover="now.handover"
            :question="question?.subject"
            :failed="failing"
            :loading="awaited"
            :waits="waits"
            @more="toMore"
            @checks="reveal('checks')"
            @answer="asking && $emit('open', asking)"
          />
        </template>
        <template #sessions>
          <PullSessions v-if="sessions.length" :sessions="sessions" @open="$emit('open', $event)" />
        </template>
        <template #progress>
          <PullProgress
            v-model:unfolded="unfolded"
            :pull="row.id"
            :progress="(answer?.row ?? pull).progress"
            :tickets="view?.tickets"
            :linkable="device.control && online && !done"
            :project="device.start ? answer?.projectId : undefined"
            @ticket="$emit('ticket', $event)"
            @changed="lookAgain"
          />
        </template>
        <template #more>
          <div ref="more" tabindex="-1" class="scroll-mt-4 outline-none">
            <PullNow
              v-model:picked="picked"
              :pull="now"
              :allowed="device.start"
              :locked="locked"
              :question="question"
              :solve="solve"
              :waits="waits"
              @hand="hand(row.id, $event)"
              @solve="suggestSolution(row.base)"
            />
          </div>
          <PullFamily :pull="row" />
        </template>
      </PullPanel>
    </ScreenContent>
    <template #footer>
      <ScreenDock v-if="asks" choice>
        <UButton class="flex-1" @click="answerHere">{{ t.reply }}</UButton>
      </ScreenDock>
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
      <template v-else>
        <ScreenDock v-if="giving" choice>
          <UButton class="flex-1" color="neutral" variant="outline" :disabled="locked" @click="hand(row.id, 'give')">{{
            t.autopilot.give
          }}</UButton>
        </ScreenDock>
        <SessionStart
          v-if="beginIn && !linked"
          v-model="prompt"
          :pull="{ id: pull.id, project: beginIn }"
          :starting="starting"
          :problem="problem"
          @start="$emit('start', $event)"
        />
      </template>
    </template>
  </ScreenView>
</template>
