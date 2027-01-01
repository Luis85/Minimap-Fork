<script setup lang="ts">
/**
 * Das Eingabefeld unter jeder Liste und an einem Pull Request (remote-control/49, 52): Die erste Nachricht beginnt eine
 * neue Session, im gewählten Projekt und im Ordner aus den Einstellungen (remote-control/284). Rechte und Modell stehen
 * erst da, wenn man schreibt. Ohne das Recht zu starten fehlt es.
 */
import { computed } from 'vue'
import type { RemoteStart } from '../../../../../shared/remote'
import type { StartProblem } from '../../api/starts'
import { useRemoteText } from '../../composables/use-remote-text'
import { useStartForm } from '../../composables/use-start-form'
import { usePhone } from '../../composables/use-phone'
import OfferState from './OfferState.vue'
import StartOptions from './StartOptions.vue'
import StartProgress from './StartProgress.vue'
import ComposerDock from '../composer/ComposerDock.vue'
import ScreenNote from '../frame/ScreenNote.vue'

const props = defineProps<{
  starting: boolean
  problem: StartProblem | undefined
  /** Der Name des gewählten Projekts. */
  named?: string | undefined
  /** Der Pull Request, zu dem sie gehört, mit der Kennung seines Projekts. */
  pull?: { id: string; project: string } | undefined
}>()
const emit = defineEmits<{ start: [order: Omit<RemoteStart, 'request'>] }>()
const prompt = defineModel<string>({ required: true })
const t = useRemoteText()
const { navigation } = usePhone()
const {
  allowed,
  offer,
  failed,
  hint,
  load,
  choice,
  differs,
  lapsed,
  pick,
  accept,
  shown,
  crowded,
  among,
  place,
  homeless,
  ready,
  order,
  images
} = useStartForm({
  form: props.pull?.id ?? '',
  fixed: props.pull?.project,
  named: props.named,
  starting: () => props.starting,
  prompt
})
const words = computed(() => (!props.pull && among.value ? { empty: t.value.newChatIn(among.value) } : undefined))
function submit(): void {
  const wanted = order()
  if (wanted) emit('start', props.pull ? { ...wanted, folder: { pull: props.pull.id } } : wanted)
}
</script>

<template>
  <template v-if="allowed">
    <ScreenNote v-if="prompt || failed || (offer && !choice)">
      <OfferState
        :hint="hint"
        :offer="offer"
        :chosen="!!choice"
        :failed="failed"
        :crowded="crowded && !pull"
        :homeless="homeless"
        :lapsed="lapsed"
        @accept="accept"
        @retry="load"
        @projects="navigation.toTab('home')"
      />
    </ScreenNote>
    <StartProgress
      docked
      :starting="starting"
      :problem="problem"
      :text="prompt.trim()"
      :images="images"
      @retry="submit"
    />
    <ComposerDock
      :model-value="starting ? '' : prompt"
      :agent-project="place.project"
      :free-start="!pull"
      :at="pull ? 'pull' : 'list'"
      :words="words"
      :images="starting ? undefined : images"
      :ready="ready"
      :locked="starting"
      @update:model-value="prompt = $event"
      @send="submit"
    >
      <template v-if="shown" #start
        ><StartOptions :offer="shown" :choice="choice" :differs="differs" @pick="pick"
      /></template>
    </ComposerDock>
  </template>
</template>
