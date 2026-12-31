<script setup lang="ts">
/**
 * Die Antwort auf die Frage des Autopiloten am unteren Rand eines Pull Requests. Sie beginnt eine Session in seinem
 * Worktree: gewählt, geschrieben oder beides; der Agent schreibt sie ins Ticket, nur lesen darf er dann nicht.
 */
import { computed } from 'vue'
import type { RemoteStart } from '../../../../../shared/remote'
import type { RemotePull } from '../../../../../shared/remote/pulls'
import type { StartProblem } from '../../api/starts'
import { useConnection } from '../../composables/use-connection'
import { useOffer } from '../../composables/use-offer'
import { useRemoteText } from '../../composables/use-remote-text'
import { useStartChoice } from '../../composables/use-start-choice'
import { useStartImages } from '../../composables/use-start-images'
import ComposerDock from '../composer/ComposerDock.vue'
import { writing } from '../../start/start-choice'
import OfferState from '../start/OfferState.vue'
import StartOptions from '../start/StartOptions.vue'
import StartProgress from '../start/StartProgress.vue'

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
const { allowed, project, offer: listed, failed, hint, load } = useOffer({ fixed: props.project })

const offer = computed(() => listed.value && writing(listed.value))
const { choice, differs, lapsed, pick, accept } = useStartChoice(offer, { at: props.pull.id, settled: true })
const { images, attached } = useStartImages(props.pull.id, offer, choice, project)
const missing = computed(() => hint.value ?? (offer.value?.providers.length ? undefined : t.value.idea.noWriting))
const message = computed(() => [props.answer, prompt.value.trim()].filter(Boolean).join('\n\n'))
const ready = computed(
  () => online.value && !props.starting && !lapsed.value.length && !!choice.value && !!message.value
)

function submit(): void {
  if (!ready.value || !choice.value) return
  const folder = { pull: props.pull.id, question: props.pull.question ?? '' }
  emit('start', { ...choice.value, folder, project: project.value, prompt: message.value, ...attached() })
}
</script>

<template>
  <div class="flex-none px-4">
    <OfferState
      v-if="allowed"
      :hint="missing"
      :offer="offer"
      :chosen="!!choice"
      :failed="failed"
      :lapsed="{ parts: lapsed }"
      @accept="accept"
      @retry="load"
    />
  </div>
  <StartProgress docked :starting="starting" :problem="problem" :text="message" :images="images" @retry="submit" />
  <ComposerDock
    :agent-project="project"
    at="pull-question"
    :model-value="starting ? '' : prompt"
    :allowed="allowed"
    :images="starting ? undefined : images"
    :ready="ready"
    :locked="starting"
    @update:model-value="prompt = $event"
    @device="$emit('device')"
    @send="submit"
  >
    <template v-if="offer" #start
      ><StartOptions :offer="offer" :choice="choice" :differs="differs" @pick="pick"
    /></template>
  </ComposerDock>
</template>
