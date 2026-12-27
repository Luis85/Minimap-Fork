<script setup lang="ts">
/** Die nicht gespeicherten Eingaben zu einer Akte, die fehlt oder sich nicht lesen lässt (REL-154), zum Kopieren. */
import { computed } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import type { PrField } from '../../pull-requests/edits'
import { usePrEditsStore } from '../../stores/pr-edits'

const props = defineProps<{ id: string }>()
const store = usePrEditsStore()
const t = usePrMessages()
const words = computed(() => t.value.prEdits)
const labels = computed<Record<PrField, string>>(() => {
  const { pullRequests: m, prDependencies: links } = t.value
  return { title: m.name, description: m.description, tickets: m.tickets, base: links.base, blockers: links.refs }
})
const fields = ['title', 'description', 'tickets', 'base', 'blockers'] as const
const kept = computed(() => {
  const edits = store.editsOf(props.id)
  return fields.flatMap((field) => {
    const edit = edits[field]
    return edit && edit.to !== edit.from ? [{ field, text: edit.to }] : []
  })
})
const discard = () => store.drop(props.id, fields)
</script>
<template>
  <section v-if="kept.length" class="pr-panel" :aria-label="words.kept">
    <h2>{{ words.kept }}</h2>
    <p>{{ words.keptHint }}</p>
    <label v-for="{ field, text } in kept" :key="field">
      {{ labels[field] }}
      <textarea readonly :rows="field === 'description' ? 8 : 2" :value="text" />
    </label>
    <button type="button" class="button" @click="discard">{{ words.discard }}</button>
  </section>
</template>
<style scoped>
label,
textarea {
  display: block;
  width: 100%;
  margin-bottom: 10px;
}
</style>
