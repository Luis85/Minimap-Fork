<script setup lang="ts">
/**
 * Die Gruppe „Immer an“ unter den schaltbaren Zeilen des Abschnitts „Eingebaut“ (oberflaechen-architektur/26): die
 * festen Kern-Erweiterungen, eingeklappt, mit ihrer Zahl (Entscheidung 32). Schlägt eine fehl, klappt die Gruppe auf,
 * und ihre Überschrift nennt die Zahl; die Zeile bleibt an ihrem Platz, mit Wort und Grund (Entscheidung 47). Ob sie
 * offen oder zu ist, zeigt das Dreieck, das der Browser vor ein `summary` setzt (Entscheidung 136).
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
      <span class="gap">{{ ' ' }}</span>
      <span class="count">{{ entries.length }}</span>
      <!-- `aria-live` statt `role="status"`: Ein `status` zählte nicht zum Namen des Umschalters (Entscheidung 137). -->
      <span v-if="failed" class="count" aria-live="polite"
        ><span class="gap">{{ ' ' }}</span>· {{ t.failedCount(failed) }}</span
      >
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
/* Wie die Überschriften der Abschnitte (`h3` in settings-page.css), eine Ebene tiefer. Kein Flex: Als `list-item` behält
   `summary` sein Dreieck, wie in den übrigen Einstellungen; es hängt links im Rand, so bleibt die Schrift in der Flucht. */
summary {
  display: list-item;
  list-style-position: outside;
  margin: 16px 0 4px;
  cursor: pointer;
}

/* Dieselben Zeichen wie sonst; der leere Ersatztext nimmt sie aus dem Vorgelesenen, den Zustand nennt `details`. */
summary::marker {
  content: counter(list-item, disclosure-closed) '\2002' / '';
}

details[open] > summary::marker {
  content: counter(list-item, disclosure-open) '\2002' / '';
}

h4 {
  display: inline;
  margin: 0;
  font-size: var(--text-base);
  font-weight: 600;
}

/* Der Abstand ist ein echtes Leerzeichen, damit „Immer an 16“ auch so vorgelesen wird (Entscheidung 137). */
.gap {
  display: inline-block;
  width: 8px;
  white-space: pre;
}

.count {
  color: var(--muted);
}
</style>
