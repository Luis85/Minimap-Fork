<script setup lang="ts">
/**
 * Ein neuer Chat, noch leer: der Hauptchat eines Projekts, eine freie Session, eine zu einem Pull Request oder eine, die
 * eine andere fortsetzt. Mit der ersten Nachricht beginnt sie. Was zur Wahl steht, nennt der Rechner; er prüft es beim Start erneut.
 */
import { computed, ref } from 'vue'
import type { RemoteProject, RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { HandoverParts } from '../../../../shared/sessions/session-handover'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useMessages } from '../../composables/use-i18n'
import type { StartProblem } from '../api/starts'
import { mainForm } from '../composables/use-new-session'
import { useRemoteText } from '../composables/use-remote-text'
import { useStartForm } from '../composables/use-start-form'
import StartDock from '../docks/StartDock.vue'
import type { Continuation } from '../route'
import { startProblemText } from '../start-choice'
import ChatMessage from './ChatMessage.vue'
import HandoverFields from './HandoverFields.vue'
import OfferState from './OfferState.vue'
import StartOptions from './StartOptions.vue'
import StartPlace from './StartPlace.vue'
import ViewHeader from './ViewHeader.vue'

const props = defineProps<{
  starting: boolean
  problem: StartProblem | undefined
  /** Die Session, die der neue Chat fortsetzt. */
  source?: (RemoteRow & Continuation) | undefined
  /** Der Pull Request, zu dem sie gehört. */
  pull?: (RemotePull & Continuation) | undefined
  /** Der Name des Projekts, das die Liste gerade zeigt; leer: alle. */
  named?: string | undefined
  /** Er beginnt als Idee, wo eine entstehen kann. */
  idea?: boolean | undefined
  /** Der Hauptchat: sein Projekt und die zur Wahl. */
  home?: { project: string; projects: RemoteProject[] } | undefined
}>()
const emit = defineEmits<{
  start: [order: Omit<RemoteStart, 'request'>]
  back: []
  device: []
  project: [id: string]
  idea: []
}>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const { online, allowed, offer, failed, hint, load, choose, choice, pick, shown, place, ready, order, images } =
  useStartForm({
    form: props.source?.id ?? props.pull?.id ?? (props.home ? mainForm : ''),
    fixed: props.source?.projectId ?? props.pull?.projectId ?? props.home?.project,
    named: props.named,
    source: props.source,
    idea: props.idea,
    starting: () => props.starting,
    prompt
  })
const parts = ref<HandoverParts>({ ask: true, latest: true, files: false })
const ideal = computed(() => !props.home && !props.pull && !props.source && choice.value?.folder === 'idea')
/** Der Name des Projekts, dessen Hauptchat hier beginnt. */
const chatOf = computed(
  () => props.home && (props.home.projects.find(({ id }) => id === props.home?.project)?.name ?? t.value.tabs.chat)
)
const greeting = computed(() => {
  if (props.starting) return undefined
  return props.home ? t.value.welcome : ideal.value ? t.value.idea.welcome : undefined
})
const title = computed(() => {
  if (props.pull) return props.pull.title
  if (chatOf.value) return chatOf.value
  if (!props.source) return ideal.value ? t.value.newIdea : t.value.newSession
  // Aus dem Hauptchat zweigt etwas Neues ab; er selbst geht weiter.
  return props.source.main === undefined ? messages.value.nativeContinuation.title : t.value.branchOff
})
/** Beim Hauptchat stehen seine Projekte zur Wahl; der Ordner steht dort und in einem Pull Request fest. */
const where = computed(() => ({
  ...place.value,
  ...(props.home && { projects: props.home.projects }),
  ...((props.home || props.pull) && { folder: undefined })
}))

function submit(): void {
  const wanted = order()
  if (!wanted) return
  const source = props.source && { source: { session: props.source.id, parts: parts.value } }
  const folder = props.pull ? { pull: props.pull.id } : props.home ? ('chat' as const) : wanted.folder
  emit('start', { ...wanted, folder, ...source })
}
</script>

<template>
  <article>
    <ViewHeader :title="title" :root="!!home" @back="$emit('back')">
      <template v-if="home" #end>
        <button type="button" class="icon-button" :aria-label="t.newIdea" :disabled="!online" @click="$emit('idea')">
          <AppIcon name="plus" />
        </button>
      </template>
    </ViewHeader>
    <div class="scroll" :class="{ chat: greeting }">
      <p v-if="greeting" class="welcome">{{ greeting }}</p>
      <template v-if="allowed">
        <HandoverFields
          v-if="source"
          v-model="parts"
          :title="source.title"
          :spoken="source.main !== undefined"
          :disabled="starting"
        />
        <OfferState :hint="hint" :offer="offer" :chosen="!!choice" :failed="failed" @retry="load" />
        <template v-if="starting">
          <ChatMessage :text="prompt.trim()" :images="images.list.length" />
          <p class="state" role="status">{{ t.starting }}</p>
        </template>
      </template>
    </div>
    <p v-if="problem" class="notice" role="alert">{{ startProblemText(problem, t) }}</p>
    <StartDock
      v-model="prompt"
      :allowed="allowed"
      :ready="ready"
      :starting="starting"
      :images="images"
      :focused="!source && !home"
      @device="$emit('device')"
      @send="submit"
    >
      <template #place>
        <StartPlace
          v-bind="where"
          :fixed="!!source || !!pull"
          :in-pull="!!pull"
          @choose="home ? $emit('project', $event) : choose($event)"
          @pick="pick"
        />
      </template>
      <template v-if="shown" #options><StartOptions :offer="shown" :choice="choice" @pick="pick" /></template>
    </StartDock>
  </article>
</template>

<style scoped>
.scroll.chat {
  display: flex;
  flex-direction: column;
}

.welcome {
  margin: auto 0;
  font-size: var(--text-page);
  font-weight: 650;
  text-align: center;
}

.state {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
</style>
