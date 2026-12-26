<script setup lang="ts">
/**
 * Das Eingabefeld unter jeder Liste und an einem Pull Request (remote-control/49, 52): Die erste Nachricht beginnt eine
 * neue Session. Ort, Rechte und Modell stehen erst da, wenn man schreibt. Ohne das Recht zu starten fehlt es.
 */
import { computed } from 'vue'
import type { RemoteStart } from '../../../../shared/remote'
import type { StartProblem } from '../api/starts'
import { useRemoteText } from '../composables/use-remote-text'
import { useStartForm } from '../composables/use-start-form'
import { startProblemText } from '../start-choice'
import OfferState from '../views/OfferState.vue'
import StartOptions from '../views/StartOptions.vue'
import StartPlace from '../views/StartPlace.vue'
import StartDock from './StartDock.vue'

const props = defineProps<{
  starting: boolean
  problem: StartProblem | undefined
  /** Der Name des Projekts, das anfangs dasteht. */
  named?: string | undefined
  /** Der Pull Request, zu dem sie gehört, mit der Kennung seines Projekts. */
  pull?: { id: string; project: string } | undefined
  /** Was im leeren Feld steht, wenn hier nicht nur eine Session beginnt. */
  placeholder?: string | undefined
}>()
const emit = defineEmits<{ start: [order: Omit<RemoteStart, 'request'>] }>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const { allowed, offer, failed, hint, load, choose, choice, pick, shown, place, ready, order, images } = useStartForm({
  form: props.pull?.id ?? '',
  fixed: props.pull?.project,
  named: props.named,
  starting: () => props.starting,
  prompt
})
/** Bei einem Pull Request stehen Projekt und Ordner fest. */
const where = computed(() => ({ ...place.value, ...(props.pull && { fixed: true, inPull: true, folder: undefined }) }))
function submit(): void {
  const wanted = order()
  if (wanted) emit('start', props.pull ? { ...wanted, folder: { pull: props.pull.id } } : wanted)
}
</script>

<template>
  <template v-if="allowed">
    <div v-if="prompt || failed || (offer && !choice)" class="stand">
      <OfferState :hint="hint" :offer="offer" :chosen="!!choice" :failed="failed" @retry="load" />
    </div>
    <p v-if="problem" class="notice" role="alert">{{ startProblemText(problem, t) }}</p>
    <p v-if="starting" class="stand" role="status">{{ t.starting }}</p>
    <StartDock
      v-model="prompt"
      :images="images"
      allowed
      rests
      :ready="ready"
      :starting="starting"
      :hint="placeholder ?? t.newSession"
      @send="submit"
    >
      <template #place><StartPlace v-bind="where" @choose="choose" @pick="pick" /></template>
      <template v-if="shown" #options><StartOptions :offer="shown" :choice="choice" @pick="pick" /></template>
    </StartDock>
  </template>
</template>

<style scoped>
.stand {
  flex: none;
  margin: 0;
  padding: 0 16px 4px;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
