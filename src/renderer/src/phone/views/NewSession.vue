<script setup lang="ts">
/** Eine native Session vom Handy starten: frei, zu einem Pull Request oder als Fortsetzung einer Session, die man nur liest. Was zur Wahl steht, nennt der Rechner; er prüft es beim Start erneut. */
import { computed, ref } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote-pulls'
import type { HandoverParts } from '../../../../shared/sessions/session-handover'
import AppIcon from '../../components/ui/AppIcon.vue'
import { useMessages } from '../../composables/use-i18n'
import type { StartProblem } from '../api/starts'
import { useConnection } from '../composables/use-connection'
import { useOffer } from '../composables/use-offer'
import { useRemoteText } from '../composables/use-remote-text'
import StartDock from '../docks/StartDock.vue'
import type { Continuation } from '../route'
import { chosen, startingWith, startProblemText, type StartChoice } from '../start-choice'
import HandoverFields from './HandoverFields.vue'
import OfferFields from './OfferFields.vue'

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
const { allowed, projects, project, closed, offer, failed, load, choose } = useOffer(
  props.source?.projectId ?? props.pull?.projectId
)

const wanted = ref(startingWith(props.source))
const parts = ref<HandoverParts>({ ask: true, latest: true, files: false })
const choice = computed(() => offer.value && chosen(offer.value, wanted.value))
const title = computed(() => (props.source ? messages.value.nativeContinuation.title : t.value.newSession))
/** Die Projekte zur Wahl; ist das der fortgesetzten Session geschlossen, keines. */
const choices = computed(() => (closed.value ? [] : (projects.value ?? [])))
const hint = computed(() => {
  if (failed.value) return t.value.unread
  if (closed.value) return t.value.closedProject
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
  const source = props.source && { source: { session: props.source.id, parts: parts.value } }
  const folder = props.pull ? { pull: props.pull.id } : choice.value.folder
  emit('start', { ...choice.value, folder, project: project.value, prompt: prompt.value.trim(), ...source })
}
const valueOf = (event: Event): string => (event.target instanceof HTMLSelectElement ? event.target.value : '')
</script>

<template>
  <form @submit.prevent="submit">
    <header class="top sub">
      <button type="button" class="icon-button back" :aria-label="t.back" @click="$emit('back')">
        <AppIcon name="back" />
      </button>
      <h1>{{ title }}</h1>
    </header>
    <div class="scroll">
      <fieldset v-if="allowed" class="fields" :disabled="starting">
        <HandoverFields v-if="source" v-model="parts" :title="source.title" />
        <div v-if="pull" class="field">
          <span>{{ t.pulls.one }}</span>
          <p class="pull">{{ pull.number === undefined ? pull.title : `#${pull.number} ${pull.title}` }}</p>
        </div>
        <label class="field"
          ><span>{{ t.prompt }}</span
          ><textarea v-model="prompt" rows="4" maxlength="4000" :placeholder="t.placeholder" />
        </label>
        <label v-if="choices.length" class="field"
          ><span>{{ t.project }}</span
          ><select :value="project" :disabled="!!source || !!pull" @change="choose(valueOf($event))">
            <option v-for="item in choices" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
        </label>
        <OfferFields v-if="offer" :offer="offer" :choice="choice" :in-pull="!!pull" @pick="pick" />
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

.pull {
  margin: 0;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.fields :deep(.state) {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
