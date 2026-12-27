<script setup lang="ts">
/**
 * Der untere Rand einer Session: was dieses Handy hier darf (`dockOf`), also schreiben, eine Anfrage beantworten, das
 * Terminal bedienen oder nur lesen. Steht der Entwurf einer Idee da, führt er zur offenen Anfrage.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import {
  MESSAGE_LIMIT,
  type RemoteQueued,
  type RemoteRequest,
  type RemoteRow,
  type RemoteView
} from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import { useMessages } from '../../../composables/use-i18n'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import { useHalt } from '../../composables/use-halt'
import { useAllowAll } from '../../composables/use-allow-all'
import { useImages } from '../../composables/use-images'
import type { ChatPlace } from '../../composables/use-branches'
import { useWork, type LinkedPull } from '../../composables/use-work'
import type { useTreeStart } from '../../composables/use-tree-start'
import { answerKey } from '../../composables/use-drafts'
import type { useSession } from '../../composables/use-session'
import type { Continuation } from '../../route'
import { dockOf, readOnlyReason } from '../../sessions/session-dock'
import ComposeDock from './ComposeDock.vue'
import ConfirmDock from './ConfirmDock.vue'
import DecisionDock from './DecisionDock.vue'
import HaltDock from './HaltDock.vue'
import ReadOnlyDock from './ReadOnlyDock.vue'
import TerminalDock from './TerminalDock.vue'
import WorkBar from './WorkBar.vue'
import ScreenDock from '../frame/ScreenDock.vue'

const props = defineProps<{
  session: RemoteRow
  /** Fehlt, bis der Chat geladen ist. */
  view: RemoteView | undefined
  status: RemoteRow['status']
  /** Die Anfrage, die gerade zu beantworten ist. */
  request: RemoteRequest | undefined
  requestKey: string
  /** Die gewählte Antwort auf sie. */
  choice: string
  /** Eine Nachricht ist unterwegs und steht schon im Verlauf. */
  sending: boolean
  locked: boolean
  /** Der gezeigte Stand kommt vom Rechner, nicht aus dem Gedächtnis der Seite. */
  fresh: boolean
  /** Die Anfrage ist schon beantwortet; sie steht nur da, bis die nächste kommt. */
  settled: boolean
  /** Die Anfrage steht unterhalb des Bildes: Erst ansehen, dann entscheiden. */
  below: boolean
  /** Was sich an die Session schicken lässt. */
  orders: Pick<
    ReturnType<typeof useSession>,
    'prompt' | 'decide' | 'reply' | 'allowAll' | 'interrupt' | 'press' | 'type'
  >
  /** Ein Text kam an. Als Funktion statt als Ereignis: Es gilt auch, wenn diese Ansicht dann schon zu ist. */
  delivered: (id: string, text: string) => void
  tree: ChatPlace
  /** Der offene Pull Request, zu dem der Chat gehört. */
  linked: LinkedPull | undefined
  /** Beginnt einen Chat aus diesem. */
  begin: ReturnType<typeof useTreeStart>
}>()
const emit = defineEmits<{
  device: []
  continue: [from: Continuation]
  look: []
  spot: [spot: undefined]
  pull: [number: number | undefined, known: RemotePull | undefined]
  withdraw: [message: RemoteQueued['messages'][number]]
}>()
/** Der nicht abgeschickte Text. */
const draft = defineModel<string>({ required: true })
/** Die eigene Antwort auf die offene Frage; ein angefangener Auftrag bleibt daneben stehen. */
const reply = defineModel<string>('reply', { required: true })
const showsDraft = defineModel<boolean>('showsDraft', { required: true })
const t = useRemoteText()
const messages = useMessages()
const { online } = useConnection()

const dock = computed(() => {
  if (props.settled) return 'decision'
  return props.view && dockOf(props.session.kind, props.view)
})
/** Antworten gelten nur dem, was gerade wirklich offen ist. */
const held = computed(() => props.locked || !props.fresh || props.settled)
const readOnly = computed(() => readOnlyReason(dock.value))
/** Das Eingabefeld steht schon da, während der Chat noch lädt; sonst spränge er danach nach oben. */
const composes = computed(() => {
  const { kind, closed } = props.session
  return dock.value === 'compose' || (!props.view && kind === 'native' && !closed && props.status !== 'needs-you')
})
const composer = computed(() => ({
  text: props.sending ? '' : draft.value,
  writable: props.fresh && !!(props.view?.writable || props.view?.queues),
  interruptible: !!props.view?.runId,
  allowsAll: props.view?.allowsAll
}))
const images = useImages(
  () => props.session.id,
  () => props.view?.images,
  () => props.sending,
  () => ({ session: props.session.id })
)
const toRequest = computed(() => (props.request?.kind === 'question' ? t.value.reply : t.value.toRequest))
/** Die gewählte Antwort und der eigene Text gehen zusammen ab. */
const answer = computed(() => [props.choice, reply.value.trim()].filter(Boolean).join('\n\n'))
const answered = computed(() => !!answer.value && answer.value.length <= MESSAGE_LIMIT)

const work = useWork(props, (...pull) => emit('pull', ...pull))
defineExpose({ work, regain })

const { confirming, choose: setAllowAll, allow: allowAll } = useAllowAll((on) => props.orders.allowAll(on))

/** Beginnt im selben Projekt einen neuen Chat, der weiterführt, was man hier nur liest. */
function continueChat(): void {
  const projectId = props.view?.continueIn
  if (projectId) emit('continue', { projectId })
}
const { halting, halt, confirm, cancel } = useHalt(() => props.view, props.orders.interrupt)
const sendMessage = (): Promise<void> =>
  sendDraft((text) => images.handOver((attached, lost) => props.orders.prompt(text, attached, lost)))
/** Die Nachricht beginnt einen eigenen Chat ab der gewählten Antwort; dieser bleibt, wie er ist. */
async function branchOff(): Promise<void> {
  const { id } = props.session
  const text = draft.value
  const turn = props.tree.spot?.turn
  const branches = [{ session: id, ...(turn !== undefined && { turn }) }]
  const order = { branches, prompt: text.trim() }
  if (await images.handOver((attached) => props.begin(props.session, { ...order, ...attached })))
    props.delivered(id, text)
}
/** Eine zurückgenommene Nachricht steht wieder im Feld, vor dem, was dort schon steht. */
function regain({ text, mentions = [] }: RemoteQueued['messages'][number]): void {
  images.mentions.add(mentions)
  draft.value = [text, draft.value].filter((part) => part.trim()).join('\n\n')
}
async function sendReply(): Promise<void> {
  const text = reply.value
  if (props.request && (await props.orders.reply(props.request, answer.value))) {
    props.delivered(answerKey(props.session.id), text)
  }
}
async function sendDraft(send: (text: string) => Promise<boolean>): Promise<void> {
  const text = draft.value
  if (!(await send(text))) return
  props.delivered(props.session.id, text)
  showsDraft.value = false
}
</script>

<template>
  <HaltDock
    v-if="halting"
    :message="halting"
    :locked="locked"
    @confirm="confirm"
    @cancel="cancel"
    @withdraw="$emit('withdraw', halting)"
  />
  <ScreenDock v-else-if="showsDraft && request" choice>
    <UButton @click="showsDraft = false">{{ toRequest }}</UButton>
  </ScreenDock>
  <ScreenDock v-else-if="dock === 'decision' && request && below" choice>
    <UButton @click="$emit('look')">{{ t.toRequest }}</UButton>
  </ScreenDock>
  <DecisionDock
    v-else-if="dock === 'decision' && request"
    :key="requestKey"
    :request="request"
    v-model:answer="reply"
    :answered="answered"
    :allowable="view?.allowsAll === false"
    :interruptible="!!view?.runId"
    @interrupt="halt"
    :locked="held"
    @decide="orders.decide(request, $event)"
    @allow-all="orders.allowAll(true)"
    @reply="sendReply"
  />
  <TerminalDock
    v-else-if="dock === 'terminal' && view"
    v-model="draft"
    :view="view"
    :locked="held"
    @press="orders.press"
    @type="sendDraft(orders.type)"
    @send="sendDraft((text) => orders.prompt(text))"
  />
  <ConfirmDock
    v-else-if="composes && confirming"
    :question="t.confirmAll"
    :action="messages.nativeDecision.all"
    :locked="locked"
    @confirm="allowAll"
    @cancel="confirming = false"
  />
  <template v-else-if="composes">
    <WorkBar v-if="work.open && work.offered" :work="work" :locked="locked" />
    <ComposeDock
      :model-value="composer.text"
      :writable="composer.writable"
      :running="status === 'running'"
      :queues="!!view?.queues"
      :interruptible="composer.interruptible"
      :allows-all="composer.allowsAll"
      :images="images"
      :locked="locked"
      :pull="work.offered ? { exists: work.exists, number: work.number, blocked: !!work.refusal } : undefined"
      :spot="tree.spot?.text"
      @send="tree.spot ? branchOff() : sendMessage()"
      @pull="work.tap"
      @end="$emit('spot', undefined)"
      @update:model-value="draft = $event"
      @interrupt="halt"
      @allow-all="setAllowAll"
    />
  </template>
  <ReadOnlyDock
    v-else-if="readOnly"
    :reason="readOnly"
    :project="session.project"
    :place="view?.place ?? session.place"
    :continuable="!!view?.continueIn"
    :locked="!online"
    @device="$emit('device')"
    @continue="continueChat"
  />
</template>
