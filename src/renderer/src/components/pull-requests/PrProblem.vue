<script setup lang="ts">
/** Warum eine Änderung nicht gespeichert ist, neben dem Knopf, der sie auslöste (`usePrChange`), im sichtbaren Bereich. */
import { computed, useTemplateRef, watch } from 'vue'
import type { PrReason } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePullRequestsStore } from '../../stores/pull-requests'

const props = defineProps<{ reason: PrReason | undefined }>()
const store = usePullRequestsStore()
const t = usePrMessages()
/** Zu einer Datei in einem anderen Ordner gehört er dazu; wer hier handelt, hat den Pull Request geöffnet. */
const folder = computed(() =>
  props.reason === 'damaged' || props.reason === 'copies' ? store.selected?.damage?.folder : undefined
)
const text = computed(
  () => props.reason && [t.value.pullRequests.errors[props.reason], folder.value].filter(Boolean).join(' · ')
)
const line = useTemplateRef('line')
watch(line, (shown) => shown?.scrollIntoView?.({ block: 'nearest' }))
</script>
<template>
  <p v-if="text" ref="line" class="pr-warning" role="alert">{{ text }}</p>
</template>
