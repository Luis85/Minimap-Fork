<script setup lang="ts">
/** Neben „Speichern“: Die Akte ist außen anders geändert als hier, zuerst ist eine Fassung zu wählen (REL-154). */
import { computed } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { conflictOf, type PrField } from '../../pull-requests/edits'
import { usePrEditsStore } from '../../stores/pr-edits'

const props = defineProps<{ pr: PullRequest; fields: readonly PrField[] }>()
const store = usePrEditsStore()
const t = usePrMessages()
const open = computed(() => props.fields.some((field) => conflictOf(store.editsOf(props.pr.id), field, props.pr)))
</script>
<template>
  <p v-if="open" class="pr-warning" role="alert">{{ t.prEdits.changed }}</p>
</template>
