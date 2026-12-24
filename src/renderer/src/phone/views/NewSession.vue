<script setup lang="ts">
/** Eine native Session vom Handy starten. Was zur Wahl steht, nennt der Rechner; er prüft es beim Start erneut. */
import { computed, ref } from 'vue'
import type { RemoteStart } from '../../../../shared/remote'
import AppIcon from '../../components/ui/AppIcon.vue'
import type { StartProblem } from '../api/starts'
import { useConnection } from '../composables/use-connection'
import { useOffer } from '../composables/use-offer'
import { useRemoteText } from '../composables/use-remote-text'
import StartDock from '../docks/StartDock.vue'
import { chosen, startProblemText, type StartChoice } from '../start-choice'
import OfferFields from './OfferFields.vue'

const props = defineProps<{ starting: boolean; problem: StartProblem | undefined }>()
const emit = defineEmits<{ start: [order: Omit<RemoteStart, 'request'>]; back: []; device: [] }>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const { online } = useConnection()
const { allowed, projects, project, offer, failed, load, choose } = useOffer()

const wanted = ref<Partial<StartChoice>>({})
const choice = computed(() => offer.value && chosen(offer.value, wanted.value))
const hint = computed(() => {
  if (failed.value) return t.value.unread
  if (projects.value?.length === 0) return t.value.noProject
  if (!offer.value) return t.value.loading
  return offer.value.providers.length ? undefined : t.value.noProvider
})
const ready = computed(() => online.value && !props.starting && !!choice.value && !!prompt.value.trim())

function pick(part: Partial<StartChoice>): void {
  wanted.value = { ...choice.value, ...part }
}
function submit(): void {
  if (!ready.value || !choice.value) return
  emit('start', { ...choice.value, project: project.value, prompt: prompt.value.trim() })
}
const valueOf = (event: Event): string => (event.target instanceof HTMLSelectElement ? event.target.value : '')
</script>

<template>
  <form @submit.prevent="submit">
    <header class="top sub">
      <button type="button" class="icon-button back" :aria-label="t.back" @click="$emit('back')">
        <AppIcon name="back" />
      </button>
      <h1>{{ t.newSession }}</h1>
    </header>
    <div class="scroll">
      <fieldset v-if="allowed" class="fields" :disabled="starting">
        <label class="field"
          ><span>{{ t.prompt }}</span
          ><textarea v-model="prompt" rows="4" maxlength="4000" :placeholder="t.placeholder" />
        </label>
        <label v-if="projects?.length" class="field"
          ><span>{{ t.project }}</span
          ><select :value="project" @change="choose(valueOf($event))">
            <option v-for="item in projects" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </label>
        <OfferFields v-if="offer" :offer="offer" :choice="choice" @pick="pick" />
        <p v-if="hint" class="state" role="status">{{ hint }}</p>
        <button v-if="failed" type="button" class="button" :disabled="!online" @click="load">{{ t.retry }}</button>
      </fieldset>
    </div>
    <p v-if="problem" class="notice" role="alert">{{ startProblemText(problem, t) }}</p>
    <StartDock :allowed="allowed" :ready="ready" :starting="starting" @device="$emit('device')" />
  </form>
</template>

<style scoped>
.fields {
  max-width: 640px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.fields :deep(.field) {
  display: block;
  min-width: 0;
  margin: 18px 0 0;
  padding: 0;
  border: 0;
}

.fields :deep(.field > :is(span, legend)) {
  display: block;
  margin-bottom: 6px;
  padding: 0;
  font-weight: 600;
  font-size: var(--text-m);
}

.fields :deep(.field > :is(select, textarea)) {
  box-sizing: border-box;
  width: 100%;
}

.fields :deep(.segmented > button) {
  flex: 1;
}

.fields :deep(.state) {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
