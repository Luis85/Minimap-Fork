<script setup lang="ts">
/**
 * Der Hinweis in der Einzelansicht, dass sich am Datensatz nichts speichern lässt, bis seine Datei repariert ist
 * (native-pull-requests/29): Wirkung, Art und Ort des Fehlers.
 */
import { computed } from 'vue'
import type { PullRequest } from '../../../../shared/pull-requests'
import { usePrMessages } from '../../composables/use-pr-messages'
import { damageReason } from '../../pull-requests/damage'

const props = defineProps<{ damage: NonNullable<PullRequest['damage']> }>()
const t = usePrMessages()
const words = computed(() => t.value.pullRequests.damage)
/** Eine zu neue Fassung ist kein Schaden: Zu reparieren gibt es nichts. */
const note = computed(() => (props.damage.kind === 'newer-version' ? words.value.newer : words.value))
const reason = computed(() => damageReason(props.damage, words.value))
</script>
<template>
  <div class="pr-panel" role="note" :aria-label="note.title">
    <strong class="pr-warning">{{ note.title }}</strong>
    <p>{{ note.effect }}</p>
    <p>{{ reason }}: <code>{{ damage.file }}</code><template v-if="damage.folder"> · {{ damage.folder }}</template></p>
  </div>
</template>
