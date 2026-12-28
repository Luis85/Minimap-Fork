<script setup lang="ts">
/** Ein Feature im Backlog (remote-control/325): Name, darunter was in Arbeit ist, offene Tickets und die letzte Aktivität. */
import { computed } from 'vue'
import { useRemoteText } from '../../composables/use-remote-text'
import { featureNote } from '../../pulls/feature-note'
import type { FeatureLine } from '../../pulls/feature-tree'
import AgeWord from '../ui/AgeWord.vue'
import RowButton from '../ui/RowButton.vue'
import RowNote from '../ui/RowNote.vue'

const props = defineProps<{ line: FeatureLine }>()
const t = useRemoteText()
const note = computed(() => featureNote(props.line, t.value.pulls))
</script>

<template>
  <!-- Ohne Arbeit gibt es nichts aufzuklappen; blass ist es darum nicht. -->
  <RowButton :title="line.feature.title" single plain class="disabled:opacity-100!" :disabled="!line.pulls.length">
    <span v-if="line.pulls.length" class="flex-none">{{ t.pulls.features.inWork(line.pulls.length) }}</span>
    <span class="flex-none">{{ t.pulls.features.open(line.feature.open) }}</span>
    <AgeWord v-if="line.quietMs !== undefined" class="min-w-0 truncate" :ms="line.quietMs" />
    <template v-if="note" #note><RowNote :note="note" /></template>
  </RowButton>
</template>
