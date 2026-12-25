<script setup lang="ts">
/**
 * Die Gruppe „Immer an“ unter den schaltbaren Zeilen des Abschnitts „Eingebaut“ (oberflaechen-architektur/26): die
 * festen Kern-Erweiterungen, eingeklappt, mit ihrer Zahl (Entscheidung 32). Schlägt eine fehl, klappt die Gruppe auf,
 * und ihre Überschrift nennt die Zahl; die Zeile bleibt an ihrem Platz, mit Wort und Grund (Entscheidung 47).
 */
import { computed, ref, watch } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { failedCount, type ExtensionEntry } from '../../extensions/extension-view'
import ExtensionRow from './ExtensionRow.vue'

const props = defineProps<{
  /** Die festen, in der Folge der Liste. */
  entries: readonly ExtensionEntry[]
  /** Deren Einstellungen aufgeklappt sind. */
  opened: ReadonlySet<string>
  /** Eine Anfrage, diese Zeile zu zeigen (`SettingsExtensions.vue`): Steht sie hier, klappt die Gruppe auf. */
  expand?: { readonly id: string } | undefined
}>()
const emit = defineEmits<{
  'update:opened': [id: string, open: boolean]
  setting: [id: string, key: string, value: boolean | string | number]
}>()

const messages = useMessages()
const t = computed(() => messages.value.extensions)
const failed = computed(() => failedCount(props.entries))
const open = ref(false)
// Nur ein neuer Fehlschlag klappt auf: Wer die Gruppe danach schließt, behält sie zu.
watch(
  failed,
  (count, before = 0) => {
    if (count > before) open.value = true
  },
  { immediate: true }
)
watch(
  () => props.expand,
  (wanted) => {
    if (props.entries.some((entry) => entry.id === wanted?.id)) open.value = true
  },
  { immediate: true }
)
</script>

<template>
  <details class="fixed" :open="open" @toggle="open = ($event.target as HTMLDetailsElement).open">
    <summary>
      <h4>{{ t.fixed }}</h4>
      <span class="count">{{ entries.length }}</span>
      <span v-if="failed" class="count" role="status">· {{ t.failedCount(failed) }}</span>
    </summary>
    <ul class="switch-list">
      <ExtensionRow
        v-for="entry in entries"
        :key="entry.id"
        :entry="entry"
        :open="opened.has(entry.id)"
        @update:open="(shown) => emit('update:opened', entry.id, shown)"
        @setting="(key, value) => emit('setting', entry.id, key, value)"
      />
    </ul>
  </details>
</template>

<style scoped>
/* Wie die Überschriften der Abschnitte (`h3` in settings-page.css), eine Ebene tiefer. */
summary {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 16px 0 4px;
  cursor: pointer;
}

h4 {
  margin: 0;
  font-size: var(--text-base);
  font-weight: 600;
}

.count {
  color: var(--muted);
}
</style>
