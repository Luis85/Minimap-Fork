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
import { useArchive } from '../composables/use-archive'
import { useBranches } from '../composables/use-branches'
import { useChatScroll } from '../composables/use-chat-scroll'
import { useIdeaDraft } from '../composables/use-idea-draft'
import { useSession } from '../composables/use-session'
import { useSpokenAnswer } from '../composables/use-spoken-answer'
import type { useTreeStart } from '../composables/use-tree-start'
import ContextDock from '../docks/ContextDock.vue'
import HandoverBar from '../docks/HandoverBar.vue'
import PublishBar from '../docks/PublishBar.vue'
import SessionDock from '../docks/SessionDock.vue'
import type { StartProblem } from '../api/starts'
import type { Continuation } from '../route'
import { startProblemText } from '../start-choice'
import DraftSwitch from './DraftSwitch.vue'
import DraftView from './DraftView.vue'
import NextSession from './NextSession.vue'
import RequestCard from './RequestCard.vue'
import SessionContent from './SessionContent.vue'
import SessionHeader from './SessionHeader.vue'

const props = defineProps<{
  session: RemoteRow
  /** Die Sessions der Liste: Ein Chat und seine Zweige führen zueinander. */
  rows?: readonly RemoteRow[] | undefined
  /** Die nächste Session, die wartet. */
  next?: RemoteRow | undefined
  /** Ein Text kam an. Als Funktion statt als Ereignis: Es gilt auch, wenn diese Ansicht dann schon zu ist. */
  delivered: (id: string, text: string) => void
  /** Beginnt einen Chat aus diesem; `true`, sobald es ihn gibt. */
  begin: ReturnType<typeof useTreeStart>
  /** Er beginnt gerade, oder warum es nicht ging. */
  starting: boolean
  unstarted: StartProblem | undefined
}>()
const emit = defineEmits<{
  back: []
  gone: []
  device: []
  continue: [from: Continuation]
  pull: [number: number | undefined, known: RemotePull | undefined]
  next: [row: RemoteRow]
  open: [row: RemoteRow]
  archived: []
  /** Der Grund, warum kein Chat begann, ist gelesen. */
  understood: []
  map: []
}>()
/** Der nicht abgeschickte Text; er überlebt den Wechsel zur Liste. */
const draft = defineModel<string>('draft', { required: true })
/** Die angefangene Antwort auf die offene Frage. */
const reply = defineModel<string>('reply', { required: true })
const t = useRemoteText()
const messages = useMessages()
const { online } = useConnection()
const atEnd = ref(true)
const {
  view,
  fresh,
  failed,
  refresh,
  archive,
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

const tree = useBranches(props, view)
const { measuring, archives, archiveChat } = useArchive(props, archive, () => emit('archived'))
const status = computed(() => view.value?.status ?? props.session.status)
const locked = computed(() => busy.value || !online.value || props.starting)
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
  if (props.unstarted) return startProblemText(props.unstarted, t.value)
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
const finished = useSpokenAnswer(status, history)
watch(showsDraft, async (shown) => {
  if (shown) return
  await nextTick()
  if (request.value) toRequest()
  else toEnd()
})
</script>

<template>
  <article>
    <SessionHeader
      :session="session"
      :status="status"
      :word="word"
      :question="question"
      :linked="linked"
      :others="tree.others"
      :archives="archives !== undefined"
      @back="$emit('back')"
      @map="$emit('map')"
      :allows-all="!!view?.allowsAll"
      :context="view?.context"
      :measuring="measuring"
      @measure="measuring = !measuring"
      @pull="(number, known) => $emit('pull', number, known)"
    />
    <span class="visually-hidden" role="status">{{ finished }}</span>
    <DraftSwitch v-if="view?.draft" v-model="showsDraft" />
    <DraftView v-if="shownDraft" :draft="shownDraft" />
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
          :tree="tree"
          @earlier="loadEarlier"
          @open="$emit('open', $event)"
          @spot="tree.spot = $event"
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
    <p v-if="starting" class="starting" role="status">{{ t.starting }}</p>
    <div v-if="problem" class="notice problem">
      <span role="alert">{{ problem }}</span>
      <button
        type="button"
        class="icon-button"
        :aria-label="t.close"
        @click="((refused = undefined), $emit('understood'))"
      >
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
      :branches="archives"
      :locked="locked || occupied"
      @close="measuring = false"
      @archive="archiveChat"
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
      :tree="tree"
      :begin="begin"
      @spot="tree.spot = $event"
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

.starting {
  flex: none;
  margin: 0;
  padding: 0 16px 4px;
  color: var(--muted);
  font-size: var(--text-m);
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
