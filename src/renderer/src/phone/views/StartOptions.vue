<script setup lang="ts">
/** Womit eine neue Session arbeitet: Berechtigungen, Modell samt Anbieter und Aufwand, unter dem Eingabefeld. */
import { computed } from 'vue'
import { ShieldCheck } from '@lucide/vue'
import type { RemoteOffer } from '../../../../shared/remote'
import { useMessages } from '../../composables/use-i18n'
import ComposerChoice from '../docks/ComposerChoice.vue'
import type { StartChoice } from '../start-choice'
import EffortOption from './EffortOption.vue'
import ModelOption from './ModelOption.vue'

const props = defineProps<{ offer: RemoteOffer; choice: StartChoice | undefined }>()
const emit = defineEmits<{ pick: [part: Partial<StartChoice>] }>()
const messages = useMessages()
const words = computed(() => messages.value.nativeOptions)
const profileWords = computed(() => ({
  'read-only': words.value.profiles['read-only'],
  approval: words.value.fileApproval,
  'ask-first': words.value.askFirst,
  'allow-all': messages.value.nativeDecision.all
}))
const provider = computed(() => props.offer.providers.find(({ id }) => id === props.choice?.provider))

function pickProfile(value: string): void {
  const profile = provider.value?.profiles.find((item) => item === value)
  if (profile) emit('pick', { profile })
}
</script>

<template>
  <ComposerChoice
    v-if="choice && provider"
    :label="words.access"
    :value="choice.profile"
    :shown="profileWords[choice.profile]"
    compact
    class="access"
    @pick="pickProfile"
  >
    <template #icon><ShieldCheck aria-hidden="true" /></template>
    <option v-for="profile in provider.profiles" :key="profile" :value="profile">{{ profileWords[profile] }}</option>
  </ComposerChoice>
  <ModelOption :providers="offer.providers" :choice="choice" @pick="$emit('pick', $event)" />
  <EffortOption
    v-if="choice && provider"
    :provider="provider"
    :choice="choice"
    @pick="$emit('pick', { effort: $event })"
  />
</template>

<style scoped>
.access {
  margin-right: auto;
}
</style>
