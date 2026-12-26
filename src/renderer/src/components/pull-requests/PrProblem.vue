<script setup lang="ts">
/** Warum eine Änderung nicht gespeichert ist, neben dem Knopf, der sie auslöste (`usePrChange`), im sichtbaren Bereich. */
import { computed, useTemplateRef, watch } from 'vue'
import type { PrReason } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'

const props = defineProps<{ reason: PrReason | undefined }>()
const t = usePrMessages()
const text = computed(() => props.reason && t.value.pullRequests.errors[props.reason])
const line = useTemplateRef('line')
watch(line, (shown) => shown?.scrollIntoView?.({ block: 'nearest' }))
</script>
<template>
  <p v-if="text" ref="line" class="pr-warning" role="alert">{{ text }}</p>
</template>
