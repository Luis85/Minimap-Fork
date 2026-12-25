<script setup lang="ts">
/**
 * Eine Session auf dem Handy: oben Name und Status, darunter Chat, Bildschirm des Terminals oder Verlauf. Der untere Rand sagt,
 * was hier geht: schreiben, entscheiden, Tasten senden oder nur lesen.
 */
import { computed, nextTick, ref, watch } from 'vue'
import type { RemotePull } from '../../../../shared/remote/pulls'
import { MESSAGE_LIMIT, type RemoteRow } from '../../../../shared/remote'
import { questionParts } from '../../../../shared/sessions/native-question'
import AppIcon from '../../components/ui/AppIcon.vue'
import NativeProviderMark from '../../components/sessions/NativeProviderMark.vue'
import { useMessages } from '../../composables/use-i18n'
import { sessionStatusWord, statusClass } from '../../sessions/status'
import { useConnection } from '../composables/use-connection'
import { useRemoteText } from '../composables/use-remote-text'
import { useChatScroll } from '../composables/use-chat-scroll'
import type { HomeProject } from '../composables/use-home'
import { useIdeaDraft } from '../composables/use-idea-draft'
import { useSession } from '../composables/use-session'
import { useSpokenAnswer } from '../composables/use-spoken-answer'
import ComposeDock from '../docks/ComposeDock.vue'
import DecisionDock from '../docks/DecisionDock.vue'
import HandoverBar from '../docks/HandoverBar.vue'
import PublishBar from '../docks/PublishBar.vue'
import ReadOnlyDock from '../docks/ReadOnlyDock.vue'
import TerminalDock from '../docks/TerminalDock.vue'
import type { Continuation } from '../route'
import { selectValue } from '../select-value'
import { dockOf, readOnlyReason } from '../session-dock'
import ChatHistory from './ChatHistory.vue'
import DraftSwitch from './DraftSwitch.vue'
import DraftView from './DraftView.vue'
import LoadingState from './LoadingState.vue'
import NextSession from './NextSession.vue'
import RequestCard from './RequestCard.vue'
import TerminalScreen from './TerminalScreen.vue'
import ViewHeader from './ViewHeader.vue'

const props = defineProps<{
  session: RemoteRow
  /** Der Hauptchat: sein Projekt und die, zu denen man wechselt. */
  home?: { project: string; projects: HomeProject[] } | undefined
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
}>()
/** Der nicht abgeschickte Text; er überlebt den Wechsel zur Liste. */
const draft = defineModel<string>('draft', { required: true })
const t = useRemoteText()
const messages = useMessages()
const { online, device } = useConnection()
const atEnd = ref(true)
const {
  view,
  history,
  loading,
  loadEarlier,
  busy,
  refused,
  sending,
  decided,
  prompt,
  decide,
  reply,
  allowAll,
  interrupt,
  press,
  type
} = useSession(
  props.session.id,
  () => emit('gone'),
  () => atEnd.value
)

const status = computed(() => view.value?.status ?? props.session.status)
const dock = computed(() => view.value && dockOf(props.session.kind, view.value))
const readOnly = computed(() => readOnlyReason(dock.value))
const place = computed(() => view.value?.place ?? props.session.place)
/** Das Eingabefeld steht schon da, während der Chat noch lädt; sonst spränge er danach nach oben. */
const composes = computed(() => {
  const { kind, closed } = props.session
  return dock.value === 'compose' || (!view.value && kind === 'native' && !closed && status.value !== 'needs-you')
})
const locked = computed(() => busy.value || !online.value)
/** Anfragen kommen nacheinander: Nach der Antwort steht die nächste da. */
const request = computed(() => (view.value?.control ? view.value.requests?.[0] : undefined))
const requestKey = computed(() => (request.value ? request.value.requestId + ' ' + request.value.actionId : ''))
/** Die gewählte Antwort und der eigene Text gehen zusammen ab. */
const choice = ref('')
const answer = computed(() => [choice.value, draft.value.trim()].filter(Boolean).join('\n\n'))
const answered = computed(() => !!answer.value && answer.value.length <= MESSAGE_LIMIT)
/** Bei einer Idee: der Entwurf statt des Gesprächs. */
const showsDraft = defineModel<boolean>('showsDraft', { default: false })
const { publication, number, complete, publishes, pull, linked, readPulls, unpublishable, handable } = useIdeaDraft(
  () => props.session,
  { view, shows: showsDraft, locked }
)
const word = computed(() =>
  complete.value && status.value === 'free' ? t.value.idea.complete : sessionStatusWord(status.value)
)
const heading = computed(() => {
  const left = view.value?.draft?.open.length
  return left ? t.value.idea.left(left) : undefined
})
/** Vorgelesen, sobald sie dasteht, auch wenn der Fokus woanders ist. */
const question = computed(() =>
  request.value?.kind === 'question' ? questionParts(request.value).question : undefined
)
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
watch(requestKey, () => (choice.value = ''))
const finished = useSpokenAnswer(status, history)
watch(showsDraft, async (shown) => {
  if (shown) return
  await nextTick()
  if (request.value) toRequest()
  else toEnd()
})

/** Das Projekt, in dem ein neuer Chat weiterführt, was man hier nur liest. */
const continueIn = computed(() => view.value?.continueIn)
function continueChat(): void {
  if (continueIn.value) emit('continue', { projectId: continueIn.value })
}

async function sendDraft(send: (text: string) => Promise<boolean>): Promise<void> {
  const text = draft.value
  if (!(await send(text))) return
  props.delivered(props.session.id, text)
  showsDraft.value = false
}
</script>

<template>
  <article>
    <ViewHeader :title="home ? session.project : session.title" :root="!!home" @back="$emit('back')">
      <span class="status-label" :class="statusClass(status)" role="status"
        ><span class="status-dot" /><span class="status-word">{{ word }}</span
        ><span v-if="question" class="visually-hidden">: {{ question }}</span></span
      >
      <span v-if="!home" class="project"><NativeProviderMark :provider="session.provider" />{{ session.project }}</span>
      <template v-if="home && home.projects.length > 1" #pick>
        <select :aria-label="t.project" :value="home.project" @change="$emit('project', selectValue($event))">
          <option v-for="item in home.projects" :key="item.id" :value="item.id">
            {{ item.waits ? `${item.name} · ${sessionStatusWord('needs-you')}` : item.name }}
          </option>
        </select>
      </template>
      <template v-if="(linked && !home) || (home && device.start)" #end>
        <button
          v-if="home"
          type="button"
          class="button quiet"
          :disabled="!online || !view?.history?.entries.length"
          @click="$emit('continue', { projectId: home.project })"
        >
          {{ t.branchOff }}
        </button>
        <button
          v-else-if="linked"
          type="button"
          class="button quiet pull"
          :aria-label="linked.number === undefined ? t.pulls.one : `${t.pulls.one} #${linked.number}`"
          @click="$emit('pull', linked.number, linked.known)"
        >
          <AppIcon name="branch" /><template v-if="linked.number !== undefined">#{{ linked.number }}</template>
        </button>
      </template>
    </ViewHeader>
    <span class="visually-hidden" role="status">{{ finished }}</span>
    <DraftSwitch v-if="view?.draft" v-model="showsDraft" />
    <DraftView v-if="view?.draft && showsDraft" :draft="view.draft" />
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
        <LoadingState v-if="!view" class="loading" />
        <TerminalScreen v-else-if="view.terminal" :frame="view.terminal" />
        <ChatHistory
          v-else
          :view="view"
          :history="history"
          :loading="loading"
          :provider="session.provider"
          :asked="!!request"
          :sending="sending"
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
        v-if="!atEnd && (requestBelow || !request)"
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
      :main="!draft.trim()"
      @publish="publication.publish"
      @load="publication.load"
      @device="$emit('device')"
    />
    <HandoverBar
      v-if="handable && view?.draft"
      :draft="view.draft"
      :pull="pull"
      :busy="status === 'running' || !!request"
      :main="!draft.trim()"
      :changed="readPulls"
      @device="$emit('device')"
    />
    <NextSession v-if="decided && !request && next" :row="next" @open="$emit('next', next)" />
    <div v-if="showsDraft && request" class="dock choice">
      <button type="button" class="button primary" @click="showsDraft = false">
        {{ request.kind === 'question' ? t.reply : t.toRequest }}
      </button>
    </div>
    <DecisionDock
      v-else-if="dock === 'decision' && request"
      :key="requestKey"
      :request="request"
      v-model:answer="draft"
      :answered="answered"
      :allowable="view?.allowsAll === false"
      :locked="locked"
      @decide="decide(request, $event)"
      @allow-all="allowAll(true)"
      @reply="sendDraft(() => reply(request!, answer))"
    />
    <TerminalDock
      v-else-if="dock === 'terminal' && view"
      v-model="draft"
      :view="view"
      :locked="locked"
      @press="press"
      @type="sendDraft(type)"
      @send="sendDraft(prompt)"
    />
    <ComposeDock
      v-else-if="composes"
      :model-value="sending === undefined ? draft : ''"
      :writable="!!view?.writable"
      :running="status === 'running'"
      :interruptible="!!view?.runId"
      :allows-all="view?.allowsAll"
      :locked="locked"
      @send="sendDraft(prompt)"
      @update:model-value="draft = $event"
      @interrupt="view?.runId && interrupt(view.runId)"
      @allow-all="allowAll"
    />
    <ReadOnlyDock
      v-else-if="readOnly"
      :reason="readOnly"
      :place="place"
      :continuable="!!continueIn"
      :locked="!online"
      @device="$emit('device')"
      @continue="continueChat"
    />
  </article>
</template>

<style scoped>
.project {
  display: flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
}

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

/* Meist ist der Verlauf vorher da; das Wort blitzt dann nicht auf. */
.loading {
  animation: appear 0s 300ms both;
}

@keyframes appear {
  from {
    visibility: hidden;
  }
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
