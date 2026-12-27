<script setup lang="ts">
/** Warum eine Änderung nicht gespeichert ist, neben dem Knopf, der sie auslöste (`usePrChange`). */
import { computed, useTemplateRef } from 'vue'
import type { PrChangeDamage, PrReason } from '../../../../shared/pull-requests'
import { useProblemLine } from '../../composables/use-pr-change'
import { usePrMessages } from '../../composables/use-pr-messages'
import { usePullRequestsStore } from '../../stores/pull-requests'
import { damageReason } from '../../pull-requests/damage'

const props = defineProps<{ reason: PrReason | undefined; damage?: PrChangeDamage }>()
const store = usePullRequestsStore()
const t = usePrMessages()
/** Zu einer Datei in einem anderen Ordner gehört er dazu; wer hier handelt, hat den Pull Request geöffnet. */
const folder = computed(() =>
  props.reason === 'damaged' || props.reason === 'copies' ? store.selected?.damage?.folder : undefined
)
const localDamage = useProblemLine(useTemplateRef('line'))
const text = computed(() => {
  if (!props.reason) return undefined
  const messages = t.value.pullRequests
  const damage = props.damage ?? localDamage?.value
  const detail = damage ? `${damageReason(damage, messages.damage)}: ${damage.file}` : folder.value
  return [messages.errors[props.reason], detail].filter(Boolean).join(' · ')
})
</script>
<template>
  <p v-if="text" ref="line" class="pr-warning" role="alert">{{ text }}</p>
</template>
