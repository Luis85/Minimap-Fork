<script setup lang="ts">
/**
 * Der untere Rand einer Session: was dieses Handy hier darf (`dockOf`), also schreiben, eine Anfrage beantworten, das
 * Terminal bedienen oder nur lesen. Steht der Entwurf einer Idee da, führt er zur offenen Anfrage.
 */
import { computed } from 'vue'
import { MESSAGE_LIMIT, type RemoteRequest, type RemoteRow, type RemoteView } from '../../../../shared/remote'
import { useConnection } from '../composables/use-connection'
import { useRemoteText } from '../composables/use-remote-text'
import { useImages } from '../composables/use-images'
import type { useSession } from '../composables/use-session'
import type { Continuation } from '../route'
import { dockOf, readOnlyReason } from '../session-dock'
import ComposeDock from './ComposeDock.vue'
import DecisionDock from './DecisionDock.vue'
import ReadOnlyDock from './ReadOnlyDock.vue'
import TerminalDock from './TerminalDock.vue'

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
  /** Was sich an die Session schicken lässt. */
  orders: Pick<
    ReturnType<typeof useSession>,
    'prompt' | 'decide' | 'reply' | 'allowAll' | 'interrupt' | 'press' | 'type'
  >
  /** Ein Text kam an. Als Funktion statt als Ereignis: Es gilt auch, wenn diese Ansicht dann schon zu ist. */
  delivered: (id: string, text: string) => void
}>()
const emit = defineEmits<{ device: []; continue: [from: Continuation] }>()
/** Der nicht abgeschickte Text. */
const draft = defineModel<string>({ required: true })
const showsDraft = defineModel<boolean>('showsDraft', { required: true })
const t = useRemoteText()
const { online } = useConnection()

const dock = computed(() => {
  if (props.settled) return 'decision'
  return props.view && dockOf(props.session.kind, props.view)
})
/** Antworten gelten nur dem, was gerade wirklich offen ist. */
const held = computed(() => props.locked || !props.fresh || props.settled)
const readOnly = computed(() => readOnlyReason(dock.value))
const place = computed(() => props.view?.place ?? props.session.place)
/** Das Eingabefeld steht schon da, während der Chat noch lädt; sonst spränge er danach nach oben. */
const composes = computed(() => {
  const { kind, closed } = props.session
  return dock.value === 'compose' || (!props.view && kind === 'native' && !closed && props.status !== 'needs-you')
})
const composer = computed(() => ({
  text: props.sending ? '' : draft.value,
  writable: props.fresh && !!props.view?.writable,
  interruptible: !!props.view?.runId,
  allowsAll: props.view?.allowsAll
}))
const images = useImages(
  () => props.session.id,
  () => props.view?.images
)
const toRequest = computed(() => (props.request?.kind === 'question' ? t.value.reply : t.value.toRequest))
/** Die gewählte Antwort und der eigene Text gehen zusammen ab. */
const answer = computed(() => [props.choice, draft.value.trim()].filter(Boolean).join('\n\n'))
const answered = computed(() => !!answer.value && answer.value.length <= MESSAGE_LIMIT)
/** Das Projekt, in dem ein neuer Chat weiterführt, was man hier nur liest. */
const continueIn = computed(() => props.view?.continueIn)

function continueChat(): void {
  if (continueIn.value) emit('continue', { projectId: continueIn.value })
}
function interrupt(): void {
  if (props.view?.runId) void props.orders.interrupt(props.view.runId)
}
function sendMessage(): Promise<void> {
  const { id } = props.session
  const { list, files, clear } = images
  return sendDraft(async (text) => {
    const sent = await props.orders.prompt(text, { images: list, files })
    if (sent) clear(id)
    return sent
  })
}
async function sendDraft(send: (text: string) => Promise<boolean>): Promise<void> {
  const text = draft.value
  if (!(await send(text))) return
  props.delivered(props.session.id, text)
  showsDraft.value = false
}
</script>

<template>
  <div v-if="showsDraft && request" class="dock choice">
    <button type="button" class="button primary" @click="showsDraft = false">{{ toRequest }}</button>
  </div>
  <DecisionDock
    v-else-if="dock === 'decision' && request"
    :key="requestKey"
    :request="request"
    v-model:answer="draft"
    :answered="answered"
    :allowable="view?.allowsAll === false"
    :locked="held"
    @decide="orders.decide(request, $event)"
    @allow-all="orders.allowAll(true)"
    @reply="sendDraft(() => orders.reply(request!, answer))"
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
  <ComposeDock
    v-else-if="composes"
    :model-value="composer.text"
    :writable="composer.writable"
    :running="status === 'running'"
    :interruptible="composer.interruptible"
    :allows-all="composer.allowsAll"
    :images="images"
    :locked="locked"
    @send="sendMessage"
    @update:model-value="draft = $event"
    @interrupt="interrupt"
    @allow-all="orders.allowAll"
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
</template>
