<script setup lang="ts">
/** C3. Die Person sieht die tatsächlich ausgewählten Angaben und gelangt von dort zur jeweiligen Quelle. */
import { computed } from 'vue'
import type { Message, ProjectFact } from '../data'
import { contextFor } from '../first-project'
import { go, pullOf, s } from '../store'
import RowButton from './RowButton.vue'

const props = defineProps<{ place: string; title: string; transfer: NonNullable<Message['transfer']> }>()
const open = computed({
  get: () => !!s.receipts[props.place],
  set: (value: boolean) => {
    s.receipts[props.place] = value
  }
})
const available = computed(() => {
  const pull = pullOf(props.transfer.pull)
  const current = pull && contextFor(pull)
  return (
    current &&
    props.transfer.entries.every((entry) =>
      current.some(
        (row) => row.key === entry.key && row.source === entry.source && row.revision === entry.revision && row.text === entry.text
      )
    )
  )
})
function source(entry: ProjectFact) {
  if (available.value) go(entry.source === props.transfer.pull ? 'B2' : 'C3', entry.source)
}
</script>

<template>
  <UCollapsible v-if="available" v-model:open="open">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      icon="i-lucide-workflow"
      :trailing-icon="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
      class="-ml-2 max-w-full"
    >
      <span class="min-w-0 text-left">{{ title }}</span>
    </UButton>
    <template #content>
      <section aria-label="Übernommene Angaben" class="divide-y divide-default border-y border-default">
        <RowButton v-for="entry in transfer.entries" :key="entry.key" :title="entry.label" @click="source(entry)">
          <span class="basis-full wrap-anywhere">{{ entry.text }}</span>
          <span class="mt-1 text-primary">{{
            entry.revision ? 'Prüfchat · Stand ' + entry.revision : entry.key === 'idea' ? 'Erstes Gespräch' : 'Zum Pull Request'
          }}</span>
        </RowButton>
      </section>
    </template>
  </UCollapsible>
  <p v-else role="status" class="text-sm text-muted">Quelle nicht verfügbar. Prüfe den Projektzugriff.</p>
</template>
