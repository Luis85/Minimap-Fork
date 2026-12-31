<script setup lang="ts">
/** Sucht ein Ticket des Projekts, um es zu verknüpfen (remote-control/530). Was schon verknüpft ist, fehlt. */
import { computed, ref } from 'vue'
import { usePrMessages } from '../../composables/use-pr-messages'
import { currentLocale } from '../../composables/use-i18n'
import { useWorkflowStateStore } from '../../stores/workflow-state'

/** So viele Treffer stehen da; wer mehr hat, tippt weiter. */
const MOST = 8
const props = defineProps<{ linked: readonly string[]; disabled: boolean }>()
defineEmits<{ link: [path: string] }>()
const workflow = useWorkflowStateStore()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.progress)
const query = ref('')
const hits = computed(() => {
  const lower = (text: string) => text.toLocaleLowerCase(currentLocale())
  const asked = lower(query.value).trim().split(/\s+/)
  const found = workflow.tickets.filter(({ path, title }) => {
    const text = lower(`${path} ${title}`)
    return !props.linked.includes(path) && asked.every((word) => text.includes(word))
  })
  return found.slice(0, MOST)
})
/** Bereich und Nummer, wie Tickets überall heißen. */
const nameOf = (path: string) => path.replace(/^.*?([^/]+)\/issues\/([^/-]+)[^/]*\.md$/, '$1/$2')
</script>
<template>
  <div class="search">
    <input v-model="query" type="search" :placeholder="words.search" :aria-label="words.search" />
    <ul v-if="hits.length">
      <li v-for="{ path, title } in hits" :key="path">
        <button type="button" class="pr-entry" :disabled="disabled" @click="$emit('link', path)">
          {{ nameOf(path) }} {{ title }}
        </button>
      </li>
    </ul>
    <p v-else class="pr-muted" role="status">{{ words.noMatch }}</p>
  </div>
</template>
<style scoped>
.search {
  margin-top: 8px;
}
input {
  width: 100%;
}
ul {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
}
.pr-entry {
  width: 100%;
}
</style>
