<script setup lang="ts">
/** Eine Gruppe des Backlogs: was mit ihren Pull Requests geschieht, wie viele es sind und ihre Zeilen. */
import { computed } from 'vue'
import type { RemotePull } from '../../../../shared/remote/pulls'
import { useRemoteText } from '../composables/use-remote-text'
import type { Lane } from '../pull-list'
import PullRow from './PullRow.vue'

const props = defineProps<{
  lane: Lane
  rows: RemotePull[]
  /** Die Kennung des geöffneten Pull Requests. */
  selected: string | undefined
}>()
defineEmits<{ open: [pull: RemotePull] }>()
const t = useRemoteText()
const tones: Partial<Record<Lane, string>> = { question: 'status-needs-you', running: 'status-running' }
const tone = computed(() => tones[props.lane])
</script>

<template>
  <section :class="tone">
    <h2 class="status-label">
      <span v-if="tone" class="status-dot" /><span :class="{ 'status-word': tone }"
        >{{ t.pulls.lanes[lane] }} · {{ rows.length }}</span
      >
    </h2>
    <ul class="rows">
      <li v-for="pull in rows" :key="pull.id">
        <PullRow :pull="pull" :aria-current="selected === pull.id || undefined" @click="$emit('open', pull)" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
h2 {
  display: flex;
}
</style>
