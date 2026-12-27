<script setup lang="ts">
/**
 * Eine Session auf dem Handy: oben Name und Status, darunter Chat, Bildschirm des Terminals oder Verlauf. Der untere Rand sagt,
 * was hier geht: schreiben, entscheiden, Tasten senden oder nur lesen.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { RemoteRow, RemoteQueued } from '../../../../../shared/remote'
import { X } from '@lucide/vue'
import { useConnection } from '../../composables/use-connection'
import { useRemoteText } from '../../composables/use-remote-text'
import { useAsked } from '../../composables/use-asked'
import { useChatMenu } from '../../composables/use-chat-menu'
import { useBranches } from '../../composables/use-branches'
import { useChatScroll } from '../../composables/use-chat-scroll'
import { useIdeaDraft } from '../../composables/use-idea-draft'
import { useRefusal } from '../../composables/use-refusal'
import { useSession } from '../../composables/use-session'
import { useSpokenAnswer } from '../../composables/use-spoken-answer'
import { useSessionWords } from '../../composables/use-session-words'
import type { useTreeStart } from '../../composables/use-tree-start'
import ChatMenu from './ChatMenu.vue'
import ChatSheet from './ChatSheet.vue'
import HandoverBar from './HandoverBar.vue'
import PublishBar from './PublishBar.vue'
import SessionDock from './SessionDock.vue'
import type { StartProblem } from '../../api/starts'
import type { Continuation, MenuStep } from '../../route'
import { takesVerdict } from '../../sessions/session-dock'
import DraftSwitch from './DraftSwitch.vue'
import DraftView from './DraftView.vue'
import NextSession from './NextSession.vue'
import PausedBar from './PausedBar.vue'
import RequestCard from '../chat/RequestCard.vue'
import SessionContent from './SessionContent.vue'
import SessionHeader from './SessionHeader.vue'
import ToEnd from './ToEnd.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenOver from '../frame/ScreenOver.vue'
import StartProgress from '../start/StartProgress.vue'
import ScreenView from '../frame/ScreenView.vue'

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
  /** Den gescheiterten Start wiederholen. */
  retry: []
  map: []
}>()
/** Der nicht abgeschickte Text; er überlebt den Wechsel zur Liste. */
const draft = defineModel<string>('draft', { required: true })
/** Mehr zu diesem Chat steht als Blatt darüber. */
const about = defineModel<boolean>('about', { default: false })
/** Das Menü dieses Chats steht darüber. */
const menu = defineModel<MenuStep | undefined>('menu')
/** Die angefangene Antwort auf die offene Frage. */
const reply = defineModel<string>('reply', { required: true })
const t = useRemoteText()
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
  awaited,
  handing,
  decided,
  ...orders
} = useSession(
  props.session.id,
  () => emit('gone'),
  () => atEnd.value
)

const tree = useBranches(props, view)
const status = computed(() => view.value?.status ?? props.session.status)
const locked = computed(() => busy.value || !online.value || props.starting)
/** Anfragen kommen nacheinander: Nach der Antwort steht die nächste da. */
const { request, requestKey, answered } = useAsked(view, decided)
/** Nach der letzten Antwort hier geht es bei der nächsten Session weiter. */
const upcoming = computed(() => (decided.value && !request.value ? props.next : undefined))
/** Die gewählte Antwort auf die offene Anfrage. */
const choice = ref('')
const dock = useTemplateRef<InstanceType<typeof SessionDock>>('dock')
/** Bei einer Idee: der Entwurf statt des Gesprächs. */
const showsDraft = defineModel<boolean>('showsDraft', { default: false })
const { publication, number, complete, publishes, pull, linked, readPulls, unpublishable, shownDraft, handable } =
  useIdeaDraft(() => props.session, { view, shows: showsDraft, locked })
/** Auch einer, den die Zeile des Chats noch nicht nennt. */
const known = computed(() => linked.value ?? dock.value?.work.found)
const { archives, archiveChat, menuShown } = useChatMenu(props, menu, {
  archive,
  archived: () => emit('archived'),
  leads: () => !!known.value || tree.others !== undefined
})
const { word, heading, question } = useSessionWords({ view, status, complete, request, answered })
/** Steht noch keine Nachricht da, ist der nächste Schritt der Leiste der eigentliche. */
const unwritten = computed(() => !draft.value.trim())
const occupied = computed(() => status.value === 'running' || !!request.value)
const problem = useRefusal(refused)

const { unseen, requestBelow, onScroll, toEnd, toRequest } = useChatScroll({
  atEnd,
  view,
  history,
  requestKey,
  sending
})
/** Liegt die offene Anfrage im Bild, ist sie das Ziel, nicht das Ende darunter. */
const offersEnd = computed(() => !atEnd.value && (requestBelow.value || !request.value))
watch(requestKey, (_now, before) => {
  choice.value = ''
  // Was für die vorige Frage gedacht war, passt nicht zur nächsten.
  if (before) reply.value = ''
})
async function withdraw(message: RemoteQueued['messages'][number]): Promise<void> {
  if (await orders.withdraw(message.id)) dock.value?.regain(message)
}
const finished = useSpokenAnswer(status, history)
watch(showsDraft, async (shown) => {
  await nextTick()
  if (!shown) (request.value ? toRequest : toEnd)()
})
</script>

<template>
  <ScreenView>
    <template #header>
      <SessionHeader
        :session="session"
        :status="status"
        :word="word"
        :question="question"
        :menu="menuShown"
        :allows-all="!!view?.allowsAll"
        :wakes="[view?.wake, view?.daily, view?.events]"
        :context="view?.context"
        :rows="rows"
        :about="about"
        @back="$emit('back')"
        @map="$emit('map')"
        @about="about = true"
        @menu="menu = 'list'"
      />
      <span class="visually-hidden" role="status">{{ finished }}</span>
      <DraftSwitch v-if="view?.draft" v-model="showsDraft" />
    </template>
    <DraftView v-if="shownDraft" :draft="shownDraft" />
    <template v-else>
      <ScreenContent
        ref="scroller"
        class="log"
        :chat="!view?.terminal"
        role="log"
        aria-live="off"
        tabindex="0"
        :aria-label="session.title"
        @scroll.passive="onScroll"
      >
        <SessionContent
          :view="view"
          :session="session.id"
          :history="history"
          :loading="loading"
          :provider="session.provider"
          :asked="request"
          :sending="sending"
          :awaited="awaited"
          :failed="failed"
          @retry="refresh"
          :tree="tree"
          :locked="locked"
          :judges="fresh && !request && !!view && takesVerdict(session.kind, view)"
          @judge="orders.judge"
          @withdraw="withdraw"
          @resend="orders.resend"
          @earlier="loadEarlier"
          @open="$emit('open', $event)"
          @spot="tree.spot = $event"
        />
        <RequestCard
          v-if="request?.kind === 'question'"
          ref="card"
          :key="requestKey"
          v-model="choice"
          :request="request"
          :heading="heading"
        />
        <UButton v-else-if="complete && !request" class="mt-4" block variant="soft" @click="showsDraft = true">
          {{ t.idea.show }}
        </UButton>
      </ScreenContent>
      <ToEnd v-if="offersEnd" :waits="requestBelow" :unseen="unseen" @click="requestBelow ? toRequest() : toEnd()" />
    </template>
    <ScreenOver :problem="about || menu ? undefined : problem">
      <template v-if="starting || (unstarted && !about && !menu)" #start>
        <StartProgress docked :starting="starting" :problem="unstarted" @retry="$emit('retry')">
          <UButton
            square
            :icon="X"
            color="neutral"
            variant="ghost"
            :aria-label="t.close"
            @click="$emit('understood')"
          />
        </StartProgress>
      </template>
      <UButton square :icon="X" color="neutral" variant="ghost" :aria-label="t.close" @click="refused = undefined" />
    </ScreenOver>
    <template #footer>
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
      <PausedBar
        v-if="view?.waiting?.paused"
        :waiting="view.waiting"
        :running="status === 'running'"
        :locked="locked"
        @withdraw="withdraw"
        @go-on="orders.goOn"
      />
      <NextSession v-if="upcoming" :row="upcoming" @open="$emit('next', upcoming)" />
      <ChatSheet
        v-if="about"
        :session="session"
        :status="status"
        :word="word"
        :view="view"
        :pull="known?.reference"
        :problem="problem"
        :unlink="orders.unlink"
        :locked="locked"
        :creatable="!!dock?.work.creatable"
        :mapped="tree.others !== undefined"
        @open="$emit('pull', $event.number, $event)"
        @create="((about = false), dock?.work.toggle(true))"
        @map="$emit('map')"
        @events="menu = 'events'"
        @close="about = false"
      />
      <ChatMenu
        v-model="menu"
        :session="session"
        :status="status"
        :view="view"
        :pull="known && (known.reference ?? '')"
        :branches="archives"
        :others="tree.others"
        :problem="problem"
        :rename="orders.rename"
        :set-wake="orders.wake"
        :set-daily="orders.daily"
        :set-events="orders.events"
        :locked="locked"
        @pull="known && $emit('pull', known.number, known.known)"
        @map="$emit('map')"
        @archive="archiveChat"
      />
      <slot />
      <SessionDock
        ref="dock"
        v-model="draft"
        v-model:reply="reply"
        v-model:shows-draft="showsDraft"
        :session="session"
        :view="view"
        :status="status"
        :request="request"
        :request-key="requestKey"
        :choice="choice"
        :sending="handing"
        :locked="locked"
        :fresh="fresh"
        :settled="answered"
        :below="requestBelow"
        @look="toRequest"
        :orders="orders"
        :delivered="delivered"
        :tree="tree"
        :linked="linked"
        :begin="begin"
        @spot="tree.spot = $event"
        @withdraw="withdraw"
        @device="$emit('device')"
        @continue="$emit('continue', $event)"
      />
    </template>
  </ScreenView>
</template>

<style scoped>
.log {
  overflow-anchor: none;
}
</style>
