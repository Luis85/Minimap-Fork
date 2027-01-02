<script setup lang="ts">
/** Womit eine neue Session arbeitet: Berechtigungen, Modell samt Anbieter und Aufwand, unter dem Eingabefeld. */
import { computed } from 'vue'
import type { RemoteOffer } from '../../../../../shared/remote'
import type { Deviations, StartChoice } from '../../start/start-choice'
import AccessOption from './AccessOption.vue'
import EffortOption from './EffortOption.vue'
import ModelOption from './ModelOption.vue'

const props = defineProps<{
  offer: RemoteOffer
  choice: StartChoice | undefined
  differs: Deviations | undefined
  /** Erst steht etwas anderes zur Entscheidung. */
  disabled?: boolean
}>()
defineEmits<{ pick: [part: Partial<StartChoice>] }>()
const provider = computed(() => props.offer.providers.find(({ id }) => id === props.choice?.provider))
</script>

<template>
  <AccessOption
    v-if="choice && provider"
    :provider="provider"
    :choice="choice"
    :differs="differs?.profile"
    :disabled="disabled"
    @pick="$emit('pick', { profile: $event })"
  />
  <ModelOption
    :providers="offer.providers"
    :choice="choice"
    :differs="differs?.model"
    :disabled="disabled"
    @pick="$emit('pick', $event)"
  />
  <EffortOption
    v-if="choice && provider"
    :provider="provider"
    :choice="choice"
    :differs="differs?.effort"
    :disabled="disabled"
    @pick="$emit('pick', { effort: $event })"
  />
</template>
