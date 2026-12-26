<script setup lang="ts">
/** Warum eine Änderung nicht gespeichert ist, neben dem Knopf, der sie auslöste (`usePrChange`). */
import { computed, useTemplateRef } from 'vue'
import type { PrReason } from '../../../../shared/pull-requests'
import { useProblemLine } from '../../composables/use-pr-change'
import { usePrMessages } from '../../composables/use-pr-messages'

const props = defineProps<{ reason: PrReason | undefined }>()
const t = usePrMessages()
const text = computed(() => props.reason && t.value.pullRequests.errors[props.reason])
useProblemLine(useTemplateRef('line'))
</script>
<template>
  <p v-if="text" ref="line" class="pr-warning" role="alert">{{ text }}</p>
</template>
