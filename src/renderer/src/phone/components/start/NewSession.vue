<script setup lang="ts">
/**
 * Ein neuer Chat, noch leer: eine Idee oder eine Session, die eine andere fortsetzt. Mit der ersten Nachricht beginnt sie. Was zur Wahl steht, nennt der Rechner; er prüft es beim Start erneut.
 */
import { computed } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../../shared/remote'
import type { HandoverParts } from '../../../../../shared/sessions/session-handover'
import { useMessages } from '../../../composables/use-i18n'
import type { StartProblem } from '../../api/starts'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { useStartForm } from '../../composables/use-start-form'
import ComposerDock from '../composer/ComposerDock.vue'
import type { Continuation } from '../../route'
import HandoverFields from './HandoverFields.vue'
import OfferState from './OfferState.vue'
import StartOptions from './StartOptions.vue'
import StartPlace from './StartPlace.vue'
import StartProgress from './StartProgress.vue'
import ScreenContent from '../frame/ScreenContent.vue'
import ScreenTop from '../frame/ScreenTop.vue'
import ScreenView from '../frame/ScreenView.vue'

const props = defineProps<{
  starting: boolean
  problem: StartProblem | undefined
  /** Die Session, die der neue Chat fortsetzt. */
  source?: (RemoteRow & Continuation) | undefined
  /** Der Name des gewählten Projekts. */
  named?: string | undefined
  /** Er beginnt als Idee, wo eine entstehen kann. */
  idea?: boolean | undefined
}>()
const emit = defineEmits<{
  start: [order: Omit<RemoteStart, 'request'>]
  back: []
  device: []
}>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const messages = useMessages()
const {
  allowed,
  offer,
  failed,
  hint,
  load,
  choose,
  choice,
  differs,
  lapsed,
  pick,
  accept,
  shown,
  place,
  crowded,
  ready,
  order,
  images
} = useStartForm({
  form: props.source?.id ?? '',
  fixed: props.source?.projectId,
  named: props.named,
  source: props.source,
  idea: props.idea,
  starting: () => props.starting,
  prompt
})
const { choices } = usePhone().starts
const FORM = props.source?.id ?? ''
const parts = computed({
  get: (): HandoverParts => choices.get(FORM)?.parts ?? { ask: true, latest: true, files: false },
  set: (value) => choices.set(FORM, { ...choices.get(FORM), parts: value })
})
const ideal = computed(() => !props.source && choice.value?.folder === 'idea')
const greeting = computed(() => (ideal.value && !props.starting ? t.value.idea.welcome : undefined))
const title = computed(() => {
  if (props.source) return messages.value.nativeContinuation.title
  return ideal.value ? t.value.newIdea : t.value.newSession
})

function submit(): void {
  const wanted = order()
  if (!wanted) return
  const source = props.source && { source: { session: props.source.id, parts: parts.value } }
  emit('start', { ...wanted, ...source })
}
</script>

<template>
  <ScreenView>
    <template #header><ScreenTop :title="title" @back="$emit('back')" /></template>
    <ScreenContent :class="{ greets: greeting }" :chat="!!greeting">
      <p v-if="greeting" class="welcome">{{ greeting }}</p>
      <template v-if="allowed">
        <HandoverFields v-if="source" v-model="parts" :title="source.title" :disabled="starting" />
        <OfferState
          :hint="hint"
          :offer="offer"
          :chosen="!!choice"
          :failed="failed"
          :crowded="crowded && !idea"
          :lapsed="lapsed"
          @accept="accept"
          @retry="load"
        />
        <StartProgress :starting="starting" :problem="problem" :text="prompt.trim()" :images="images" @retry="submit" />
      </template>
    </ScreenContent>
    <template #footer>
      <ComposerDock
        :agent-project="place.project"
        at="form"
        :model-value="starting ? '' : prompt"
        :allowed="allowed"
        :ready="ready"
        :locked="starting"
        :images="starting ? undefined : images"
        :free-start="!source"
        :focused="!source"
        @update:model-value="prompt = $event"
        @device="$emit('device')"
        @send="submit"
      >
        <template v-if="idea" #folder><StartPlace v-bind="place" @choose="choose" @pick="pick" /></template>
        <template v-if="shown" #start
          ><StartOptions :offer="shown" :choice="choice" :differs="differs" :disabled="place.unsettled" @pick="pick"
        /></template>
      </ComposerDock>
    </template>
  </ScreenView>
</template>

<style scoped>
.greets {
  display: flex;
  flex-direction: column;
}

.welcome {
  margin: auto 0;
  font-size: var(--text-page);
  font-weight: 650;
  text-align: center;
}
</style>
