<script setup lang="ts">
/**
 * Ein neuer Chat, noch leer: der Hauptchat eines Projekts, eine freie Session, eine zu einem Pull Request oder eine, die
 * eine andere fortsetzt. Mit der ersten Nachricht beginnt sie. Was zur Wahl steht, nennt der Rechner; er prüft es beim Start erneut.
 */
import { computed, ref } from 'vue'
import type { RemoteProject, RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { HandoverParts } from '../../../../shared/sessions/session-handover'
import { useMessages } from '../../composables/use-i18n'
import type { StartProblem } from '../api/starts'
import { useConnection } from '../composables/use-connection'
import { useOffer } from '../composables/use-offer'
import { useRemoteText } from '../composables/use-remote-text'
import { useStartChoice } from '../composables/use-start-choice'
import StartDock from '../docks/StartDock.vue'
import type { Continuation } from '../route'
import { draftingWith, startingWith, startProblemText } from '../start-choice'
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
  /** Der Hauptchat: sein Projekt und die zur Wahl. */
  home?: { project: string; projects: RemoteProject[] } | undefined
}>()
const emit = defineEmits<{
  start: [order: Omit<RemoteStart, 'request'>]
  back: []
  device: []
  project: [id: string]
}>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const { online } = useConnection()
const { allowed, projects, project, closed, offer, failed, hint, load, choose } = useOffer({
  fixed: props.source?.projectId ?? props.pull?.projectId ?? props.home?.project,
  named: props.named
})

const { choice, pick } = useStartChoice(offer, startingWith(props.source), !!props.source)
const parts = ref<HandoverParts>({ ask: true, latest: true, files: false })
const title = computed(() => {
  if (props.pull) return props.pull.title
  if (!props.source) return t.value.newSession
  // Aus dem Hauptchat zweigt etwas Neues ab; er selbst geht weiter.
  return props.source.main === undefined ? messages.value.nativeContinuation.title : t.value.branchOff
})
const drafting = computed(() => offer.value && draftingWith(offer.value, props.source?.provider))
const shown = computed(() => (choice.value?.folder === 'idea' ? drafting.value : offer.value))
/** Die Projekte zur Wahl; ist das der fortgesetzten Session geschlossen, keines. */
const choices = computed(() => {
  if (closed.value) return []
  return props.home?.projects ?? projects.value ?? []
})
/** Der Ordner steht beim Hauptchat und in einem Pull Request fest. */
const folder = computed(() => (props.home || props.pull ? undefined : choice.value?.folder))
const ready = computed(() => online.value && !props.starting && !!choice.value && !!prompt.value.trim())

function submit(): void {
  if (!ready.value || !choice.value) return
  const source = props.source && { source: { session: props.source.id, parts: parts.value } }
  const place = props.pull ? { pull: props.pull.id } : props.home ? ('chat' as const) : choice.value.folder
  emit('start', { ...choice.value, folder: place, project: project.value, prompt: prompt.value.trim(), ...source })
}
</script>

<template>
  <article>
    <ViewHeader v-if="!home" :title="title" @back="$emit('back')" />
    <div class="scroll" :class="{ chat: home }">
      <h1 v-if="home && !starting" class="welcome" tabindex="-1">{{ t.welcome }}</h1>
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
          <ChatMessage :text="prompt.trim()" />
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
      :focused="!source && !home"
      @device="$emit('device')"
      @send="submit"
    >
      <template #place>
        <StartPlace
          :projects="choices"
          :project="project"
          :fixed="!!source || !!pull"
          :in-pull="!!pull"
          :worktree="!!offer?.worktree"
          :drafts="!!drafting"
          :shared="!!offer?.shared"
          :folder="folder"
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
  text-align: center;
}

.state {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
</style>
