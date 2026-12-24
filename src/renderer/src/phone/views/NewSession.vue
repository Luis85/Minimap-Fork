<script setup lang="ts">
/**
 * Ein neuer Chat, noch leer: frei, zu einem Pull Request oder als Fortsetzung einer Session, die man nur liest. Mit der
 * ersten Nachricht beginnt die Session. Was zur Wahl steht, nennt der Rechner; er prüft es beim Start erneut.
 */
import { computed, ref } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { HandoverParts } from '../../../../shared/sessions/session-handover'
import { useMessages } from '../../composables/use-i18n'
import type { StartProblem } from '../api/starts'
import { useConnection } from '../composables/use-connection'
import { useOffer } from '../composables/use-offer'
import { useRemoteText } from '../composables/use-remote-text'
import StartDock from '../docks/StartDock.vue'
import type { Continuation } from '../route'
import { chosen, startingWith, startProblemText, type StartChoice } from '../start-choice'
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
  /** Der Pull Request, in dessen Worktree sie beginnt. */
  pull?: (Pick<RemotePull, 'id' | 'number' | 'title'> & { projectId: string }) | undefined
}>()
const emit = defineEmits<{ start: [order: Omit<RemoteStart, 'request'>]; back: []; device: [] }>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const { online } = useConnection()
const { allowed, projects, project, closed, offer, failed, hint, load, choose } = useOffer(
  props.source?.projectId ?? props.pull?.projectId
)

const wanted = ref(startingWith(props.source))
const parts = ref<HandoverParts>({ ask: true, latest: true, files: false })
const choice = computed(() => offer.value && chosen(offer.value, wanted.value, !!props.source))
const title = computed(() => (props.source ? messages.value.nativeContinuation.title : t.value.newSession))
/** Die Projekte zur Wahl; ist das der fortgesetzten Session geschlossen, keines. */
const choices = computed(() => (closed.value ? [] : (projects.value ?? [])))
const pullName = computed(() => {
  const { number, title: name } = props.pull ?? {}
  return number === undefined ? name : `#${number} ${name}`
})
const ready = computed(() => online.value && !props.starting && !!choice.value && !!prompt.value.trim())

function pick(part: Partial<StartChoice>): void {
  wanted.value = { ...wanted.value, ...choice.value, ...part }
}
function submit(): void {
  if (!ready.value || !choice.value) return
  const source = props.source && { source: { session: props.source.id, parts: parts.value } }
  const folder = props.pull ? { pull: props.pull.id } : choice.value.folder
  emit('start', { ...choice.value, folder, project: project.value, prompt: prompt.value.trim(), ...source })
}
</script>

<template>
  <article>
    <ViewHeader :title="title" @back="$emit('back')" />
    <div class="scroll">
      <template v-if="allowed">
        <p v-if="pull" class="state">{{ t.pulls.one }} {{ pullName }}</p>
        <HandoverFields v-if="source" v-model="parts" :title="source.title" :disabled="starting" />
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
      :focused="!source"
      @device="$emit('device')"
      @send="submit"
    >
      <template #place>
        <StartPlace
          :projects="choices"
          :project="project"
          :fixed="!!(source || pull)"
          :in-pull="!!pull"
          :worktree="!!offer?.worktree"
          :folder="choice?.folder"
          @choose="choose"
          @pick="pick"
        />
      </template>
      <template v-if="offer" #options><StartOptions :offer="offer" :choice="choice" @pick="pick" /></template>
    </StartDock>
  </article>
</template>

<style scoped>
.state {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
  overflow-wrap: anywhere;
}
</style>
