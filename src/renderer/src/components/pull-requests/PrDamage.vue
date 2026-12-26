<script setup lang="ts">
/**
 * Der Hinweis in der Einzelansicht, dass sich am Datensatz nichts speichern lässt, bis seine Datei repariert ist
 * (native-pull-requests/29): Wirkung, Art und Ort des Fehlers.
 */
import { computed } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { damageNote } from '../../pull-requests/list'

const props = defineProps<{ damage: NonNullable<PullRequest['damage']> }>()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.damage)
const note = computed(() => damageNote(props.damage.kind, t.value.pullRequests))
const reason = computed(() => {
  const { kind, line, field } = props.damage
  return [words.value.reasons[kind] + (field ? ` (${field})` : ''), line !== undefined && words.value.line(line)]
    .filter(Boolean)
    .join(', ')
})
</script>
<template>
  <div class="pr-panel" role="note" :aria-label="note.title">
    <strong class="pr-warning">{{ note.title }}</strong>
    <p>{{ note.effect }}</p>
    <p>{{ reason }}: <code>{{ damage.file }}</code><template v-if="damage.folder"> · {{ damage.folder }}</template></p>
    <p v-if="damage.shown">{{ words.shown }}: {{ damage.shown }}</p>
  </div>
</template>
