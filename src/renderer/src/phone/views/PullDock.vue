<script setup lang="ts">
/**
 * Der untere Rand eines Pull Requests: Die Nachricht beginnt eine Session in seinem Worktree. Fragt der Autopilot, ist
 * sie die Antwort, gewählt, geschrieben oder beides; der Agent schreibt sie ins Ticket, nur lesen darf er dann nicht.
 */
import { computed, ref } from 'vue'
import type { RemoteStart } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import type { StartProblem } from '../api/starts'
import { useConnection } from '../composables/use-connection'
import { useOffer } from '../composables/use-offer'
import { useRemoteText } from '../composables/use-remote-text'
import StartDock from '../docks/StartDock.vue'
import { chosen, startProblemText, writing, type StartChoice } from '../start-choice'
import OfferState from './OfferState.vue'
import StartOptions from './StartOptions.vue'
import StartPlace from './StartPlace.vue'

const props = defineProps<{
  pull: RemotePull
  /** Die Kennung des Projekts, in dem sein Worktree liegt. */
  project: string
  /** Die gewählte Antwort auf die Frage des Autopiloten. */
  answer: string
  starting: boolean
  problem: StartProblem | undefined
}>()
const emit = defineEmits<{ start: [order: Omit<RemoteStart, 'request'>]; device: [] }>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const { online } = useConnection()
const { allowed, projects, project, closed, offer: listed, failed, hint, load } = useOffer(props.project)

const asked = computed(() => props.pull.handover === 'question')
const wanted = ref<Partial<StartChoice>>({})
const offer = computed(() => listed.value && (asked.value ? writing(listed.value) : listed.value))
const choice = computed(() => offer.value && chosen(offer.value, wanted.value))
const missing = computed(() => hint.value ?? (offer.value?.providers.length ? undefined : t.value.idea.noWriting))
const message = computed(() => [asked.value && props.answer, prompt.value.trim()].filter(Boolean).join('\n\n'))
const ready = computed(() => online.value && !props.starting && !!choice.value && !!message.value)

function pick(part: Partial<StartChoice>): void {
  wanted.value = { ...wanted.value, ...choice.value, ...part }
}
function submit(): void {
  if (!ready.value || !choice.value) return
  const folder = { pull: props.pull.id, ...(asked.value && { question: props.pull.question ?? '' }) }
  emit('start', { ...choice.value, folder, project: project.value, prompt: message.value })
}
</script>

<template>
  <div class="stand">
    <OfferState v-if="allowed" :hint="missing" :offer="offer" :chosen="!!choice" :failed="failed" @retry="load" />
    <p v-if="starting" class="starting" role="status">{{ t.starting }}</p>
  </div>
  <p v-if="problem" class="notice" role="alert">{{ startProblemText(problem, t) }}</p>
  <StartDock
    v-model="prompt"
    :allowed="allowed"
    :ready="ready"
    :starting="starting"
    :label="asked ? t.ownAnswer : t.pulls.start"
    :action="asked ? t.reply : undefined"
    @device="$emit('device')"
    @send="submit"
  >
    <template #before><slot /></template>
    <template #place>
      <StartPlace
        :projects="closed ? [] : (projects ?? [])"
        :project="project"
        fixed
        in-pull
        :worktree="false"
        :folder="undefined"
      />
    </template>
    <template v-if="offer" #options><StartOptions :offer="offer" :choice="choice" @pick="pick" /></template>
  </StartDock>
</template>

<style scoped>
.stand {
  flex: none;
  padding: 0 16px;
}

.starting {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
