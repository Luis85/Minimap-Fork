<script setup lang="ts">
/**
 * Eine Idee beschreiben, mit Projekt und Modell; sie bekommt immer einen eigenen Worktree. Auf dem Handy steht das
 * Eingabefeld unter der Liste der Ideen, auf breitem Bildschirm daneben.
 */
import { computed, ref } from 'vue'
import type { RemoteStart } from '../../../../shared/remote'
import type { StartProblem } from '../api/starts'
import { useConnection } from '../composables/use-connection'
import { useOffer } from '../composables/use-offer'
import { useRemoteText } from '../composables/use-remote-text'
import StartDock from '../docks/StartDock.vue'
import { chosen, startProblemText, writing, type StartChoice } from '../start-choice'
import EffortOption from './EffortOption.vue'
import ModelOption from './ModelOption.vue'
import OfferState from './OfferState.vue'
import StartPlace from './StartPlace.vue'

const props = defineProps<{
  starting: boolean
  problem: StartProblem | undefined
}>()
const emit = defineEmits<{
  start: [order: Omit<RemoteStart, 'request'>]
  device: []
}>()
const idea = defineModel<string>({ required: true })
const t = useRemoteText()
const { online } = useConnection()
const { allowed, projects, project, offer: listed, failed, hint, load, choose } = useOffer()

const wanted = ref<Partial<StartChoice>>({})
const offer = computed(() => listed.value && writing(listed.value))
const choice = computed(() => offer.value && chosen(offer.value, wanted.value))
const provider = computed(() => offer.value?.providers.find(({ id }) => id === choice.value?.provider))
const missing = computed(() => hint.value ?? (offer.value?.providers.length ? undefined : t.value.idea.noWriting))
const ready = computed(() => online.value && !props.starting && !!choice.value && !!idea.value.trim())

function pick(part: Partial<StartChoice>): void {
  wanted.value = { ...wanted.value, ...choice.value, ...part }
}
function submit(): void {
  if (!ready.value || !choice.value) return
  emit('start', { ...choice.value, folder: 'idea', project: project.value, prompt: idea.value.trim() })
}
</script>

<template>
  <div>
    <div class="stand">
      <OfferState v-if="allowed" :hint="missing" :offer="offer" :chosen="!!choice" :failed="failed" @retry="load" />
      <p v-if="starting" class="starting" role="status">{{ t.starting }}</p>
    </div>
    <p v-if="problem" class="notice" role="alert">{{ startProblemText(problem, t) }}</p>
    <StartDock
      v-model="idea"
      :allowed="allowed"
      :ready="ready"
      :starting="starting"
      :label="t.idea.placeholder"
      :action="t.idea.begin"
      @device="$emit('device')"
      @send="submit"
    >
      <template #place>
        <StartPlace
          :projects="projects ?? []"
          :project="project"
          :fixed="false"
          :in-pull="false"
          :worktree="false"
          :folder="undefined"
          @choose="choose"
        />
      </template>
      <template v-if="offer" #options>
        <ModelOption class="model" :providers="offer.providers" :choice="choice" @pick="pick" />
        <EffortOption
          v-if="choice && provider"
          :provider="provider"
          :choice="choice"
          @pick="pick({ effort: $event })"
        />
      </template>
    </StartDock>
  </div>
</template>

<style scoped>
.stand {
  padding: 0 16px;
}

.view .stand {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.starting {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}

.model {
  margin-right: auto;
}
</style>
