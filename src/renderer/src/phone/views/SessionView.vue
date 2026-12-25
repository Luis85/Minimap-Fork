<script setup lang="ts">
/**
 * Eine Session auf dem Handy: oben Name und Status, darunter Chat, Bildschirm des Terminals oder Verlauf. Der untere Rand sagt,
 * was hier geht: schreiben, entscheiden, Tasten senden oder nur lesen.
 */
import { computed, nextTick, ref, watch } from 'vue'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { RemoteRow } from '../../../../shared/remote'
import { questionParts } from '../../../../shared/sessions/native-question'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useMessages } from '../../composables/use-i18n'
import { sessionStatusWord } from '../../sessions/status'
import { useConnection } from '../composables/use-connection'
import { useRemoteText } from '../composables/use-remote-text'
import { useAsked } from '../composables/use-asked'
import { useBranches } from '../composables/use-branches'
import { useChatScroll } from '../composables/use-chat-scroll'
import type { HomeProject } from '../composables/use-home'
import { useIdeaDraft } from '../composables/use-idea-draft'
import { useSession } from '../composables/use-session'
import { useSpokenAnswer } from '../composables/use-spoken-answer'
import ContextDock from '../docks/ContextDock.vue'
import HandoverBar from '../docks/HandoverBar.vue'
import PublishBar from '../docks/PublishBar.vue'
import SessionDock from '../docks/SessionDock.vue'
import type { Continuation } from '../route'
import BranchedSessions from './BranchedSessions.vue'
import DraftSwitch from './DraftSwitch.vue'
import DraftView from './DraftView.vue'
import NextSession from './NextSession.vue'
import RequestCard from './RequestCard.vue'
import SessionContent from './SessionContent.vue'
import SessionHeader from './SessionHeader.vue'

const props = defineProps<{
  session: RemoteRow
  /** Der Hauptchat: sein Projekt und die, zu denen man wechselt. */
  home?: { project: string; projects: HomeProject[] } | undefined
  /** Die Sessions der Liste: Hauptchat und Abzweigungen führen zueinander. */
  rows?: readonly RemoteRow[] | undefined
  /** Die nächste Session, die wartet. */
  next?: RemoteRow | undefined
  /** Ein Text kam an. Als Funktion statt als Ereignis: Es gilt auch, wenn diese Ansicht dann schon zu ist. */
  delivered: (id: string, text: string) => void
}>()
const emit = defineEmits<{
  back: []
  gone: []
  device: []
  continue: [from: Continuation]
  project: [id: string]
  pull: [number: number | undefined, known: RemotePull | undefined]
  next: [row: RemoteRow]
  open: [row: RemoteRow]
  cleared: []
}>()
/** Der nicht abgeschickte Text; er überlebt den Wechsel zur Liste. */
const draft = defineModel<string>('draft', { required: true })
/** Die angefangene Antwort auf die offene Frage. */
const reply = defineModel<string>('reply', { required: true })
const t = useRemoteText()
const messages = useMessages()
const { online, device } = useConnection()
const atEnd = ref(true)
const {
  view,
  fresh,
  failed,
  refresh,
  clear,
  history,
  loading,
  loadEarlier,
  busy,
  refused,
  sending,
  carried,
  decided,
  ...orders
} = useSession(
  props.session.id,
  () => emit('gone'),
  () => atEnd.value
)

const { branches, origin, listing, listed } = useBranches(props)
/** Der belegte Kontext steht mit Zahlen da; beim Hauptchat lässt er sich dort leeren. */
const measuring = ref(false)
async function clearChat(): Promise<void> {
  if (await clear()) emit('cleared')
  else measuring.value = false
}
const status = computed(() => view.value?.status ?? props.session.status)
const blank = computed(() => !view.value?.history?.entries.length)
const locked = computed(() => busy.value || !online.value)
/** Anfragen kommen nacheinander: Nach der Antwort steht die nächste da. */
const { request, requestKey, answered } = useAsked(view, decided)
/** Nach der letzten Antwort hier geht es bei der nächsten Session weiter. */
const upcoming = computed(() => (decided.value && !request.value ? props.next : undefined))
/** Die gewählte Antwort auf die offene Anfrage. */
const choice = ref('')
/** Bei einer Idee: der Entwurf statt des Gesprächs. */
const showsDraft = defineModel<boolean>('showsDraft', { default: false })
const { publication, number, complete, publishes, pull, linked, readPulls, unpublishable, shownDraft, handable } =
  useIdeaDraft(() => props.session, { view, shows: showsDraft, locked })
const word = computed(() =>
  complete.value && status.value === 'free' ? t.value.idea.complete : sessionStatusWord(status.value)
)
const heading = computed(() => {
  const left = view.value?.draft?.open.length
  return left ? t.value.idea.left(left) : undefined
})
/** Vorgelesen, sobald sie dasteht, auch wenn der Fokus woanders ist. */
const question = computed(() => {
  const asked = request.value
  if (!asked || answered.value) return undefined
  return asked.kind === 'question' ? questionParts(asked).question : t.value.asks(t.value[asked.kind], asked.subject)
})
/** Steht noch keine Nachricht da, ist der nächste Schritt der Leiste der eigentliche. */
const unwritten = computed(() => !draft.value.trim())
const occupied = computed(() => status.value === 'running' || !!request.value)
const problem = computed(() => {
  if (!refused.value || refused.value === 'offline') return undefined
  return { ...t.value.inputRefused, stale: t.value.stale, unconfirmed: t.value.refused }[refused.value]
})

const { unseen, requestBelow, onScroll, toEnd, toRequest } = useChatScroll({
  atEnd,
  view,
  history,
  requestKey,
  sending
})
/** Was unten wartet, wenn man weiter oben liest. */
const below = computed(() => {
  if (requestBelow.value) return sessionStatusWord('needs-you')
  return unseen.value ? t.value.newBelow : messages.value.files.reading.toEnd
})
/** Liegt die offene Anfrage im Bild, ist sie das Ziel, nicht das Ende darunter. */
const offersEnd = computed(() => !atEnd.value && (requestBelow.value || !request.value))
watch(requestKey, (_now, before) => {
  choice.value = ''
  // Was für die vorige Frage gedacht war, passt nicht zur nächsten.
  if (before) reply.value = ''
})
// Wer von hier aus schreibt, will die Antwort sehen.
watch(sending, (text) => text !== undefined && (listing.value = false))
const finished = useSpokenAnswer(status, history)
watch([showsDraft, listed], async ([shown, open]) => {
  if (shown || open) return
  await nextTick()
  if (request.value) toRequest()
  else toEnd()
})
</script>

<template>
  <article>
    <SessionHeader
      :session="session"
      :home="home"
      :status="status"
      :word="word"
      :question="question"
      :linked="linked"
      :blank="blank"
      :branches="branches.length"
      :listed="listed"
      :branched="!!origin"
      @back="$emit('back')"
      @project="$emit('project', $event)"
      :allows-all="!!view?.allowsAll"
      :context="view?.context"
      :measuring="measuring"
      @measure="measuring = !measuring"
      @list="listing = !listing"
      @origin="origin && $emit('next', origin)"
      @branch-off="$emit('continue', $event)"
      @pull="(number, known) => $emit('pull', number, known)"
    />
    <span class="visually-hidden" role="status">{{ finished }}</span>
    <DraftSwitch v-if="view?.draft" v-model="showsDraft" />
    <DraftView v-if="shownDraft" :draft="shownDraft" />
    <BranchedSessions v-else-if="listed" :rows="branches" @open="$emit('open', $event)" />
    <div v-else class="body">
      <div
        ref="scroller"
        class="scroll"
        :class="{ chat: !view?.terminal }"
        role="log"
        aria-live="off"
        tabindex="0"
        :aria-label="session.title"
        @scroll.passive="onScroll"
      >
        <SessionContent
          :view="view"
          :history="history"
          :loading="loading"
          :provider="session.provider"
          :asked="!!request"
          :sending="sending"
          :failed="failed"
          @retry="refresh"
          :carried="carried"
          @earlier="loadEarlier"
        />
        <RequestCard
          v-if="request"
          ref="card"
          :key="requestKey"
          v-model="choice"
          :request="request"
          :heading="heading"
        />
        <button v-else-if="complete" type="button" class="button show" @click="showsDraft = true">
          {{ t.idea.show }}
        </button>
      </div>
      <button
        v-if="offersEnd"
        type="button"
        class="button to-end"
        :class="{ waits: requestBelow }"
        @click="requestBelow ? toRequest() : toEnd()"
      >
        <AppIcon name="down" />{{ below }}
      </button>
    </div>
    <div v-if="problem" class="notice problem">
      <span role="alert">{{ problem }}</span>
      <button type="button" class="icon-button" :aria-label="t.close" @click="refused = undefined">
        <AppIcon name="close" />
      </button>
    </div>
    <PublishBar
      v-if="publishes"
      :allowed="publication.allowed.value"
      :place="publication.place.value"
      :exists="!!number"
      :running="publication.running.value"
      :problem="publication.problem.value"
      :locked="unpublishable"
      :main="unwritten"
      @publish="publication.publish"
      @load="publication.load"
      @device="$emit('device')"
    />
    <HandoverBar
      v-if="handable"
      :draft="handable"
      :pull="pull"
      :busy="occupied"
      :main="unwritten"
      :changed="readPulls"
      @device="$emit('device')"
    />
    <NextSession v-if="upcoming" :row="upcoming" @open="$emit('next', upcoming)" />
    <ContextDock
      v-if="measuring"
      :context="view?.context"
      :clears="!!home && device.start"
      :locked="locked || occupied"
      @close="measuring = false"
      @clear="clearChat"
    />
    <SessionDock
      v-else
      v-model="draft"
      v-model:reply="reply"
      v-model:shows-draft="showsDraft"
      :session="session"
      :view="view"
      :status="status"
      :request="request"
      :request-key="requestKey"
      :choice="choice"
      :sending="sending !== undefined"
      :locked="locked"
      :fresh="fresh"
      :settled="answered"
      :below="requestBelow"
      @look="toRequest"
      :orders="orders"
      :delivered="delivered"
      @device="$emit('device')"
      @continue="$emit('continue', $event)"
    />
  </article>
</template>

<style scoped>
.body {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.scroll {
  overflow-anchor: none;
}

.show {
  margin-top: 16px;
}

.problem {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-block: 0;
  padding-right: 6px;
}

.to-end.waits {
  color: var(--amber);
  background: var(--amber-bg);
  border-color: var(--amber-line);
}

.to-end {
  position: absolute;
  right: 16px;
  bottom: 12px;
}
</style>
