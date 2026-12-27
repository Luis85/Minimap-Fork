<script setup lang="ts">
/** Der Schalter „Fastlane“ eines Pull Requests (workflows/87); scheitert er, steht der Grund daneben. */
import { computed } from 'vue'
import { isFastlane } from '../../../../shared/pr-labels'
import type { PrPlatform } from '../../../../shared/pr-platform'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePrChange } from '../../composables/use-pr-change'
import { usePullRequestsStore } from '../../stores/pull-requests'
import PrProblem from './PrProblem.vue'
import SwitchButton from '../ui/SwitchButton.vue'

const props = defineProps<{ id: string; github: PrPlatform }>()
const store = usePullRequestsStore()
const { problem, change } = usePrChange()
const t = usePrMessages()
const busy = computed(() => store.saving || store.loading)
</script>
<template>
  <div class="pr-row">
    <SwitchButton
      :on="isFastlane(props.github.labels)"
      :label="t.workflow.features.fastlane"
      :name="'#' + props.github.number"
      :disabled="busy"
      @toggle="change({ kind: 'fastlane', id: props.id, on: $event })"
    />
    <PrProblem :reason="problem" />
  </div>
</template>
