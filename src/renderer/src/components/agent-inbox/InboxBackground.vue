<script setup lang="ts">
/**
 * Der Hintergrundbetrieb der Inbox als Zeile der Seite Einstellungen, unter Inbox › Nachrichten (app-rahmen/87, Plan
 * Entscheidungen 6 und 8): „Ordner“ statt „Umgebung“, kein Satz darunter. Fehlt der Systemstatus oder die Freigabe,
 * steht „Nicht verfügbar“ als Wort, und der Haken ist gesperrt; gezeigt wird nur der bestätigte Zustand.
 */
import { computed, onMounted, ref } from 'vue'
import { useInboxStore } from '../../stores/inbox'
import { useMessages } from '../../composables/use-i18n'
import SettingsRow from '../settings/SettingsRow.vue'

const store = useInboxStore()
const messages = useMessages()
const words = computed(() => messages.value.settingsPage)
const status = ref<'on' | 'off' | 'unavailable'>()
const busy = ref(false)
async function update(next?: boolean) {
  if (busy.value) return
  busy.value = true
  const answer = await store.background(next)
  status.value = answer === 'on' || answer === 'unavailable' ? answer : 'off'
  busy.value = false
}
onMounted(() => update())
</script>
<template>
  <SettingsRow :label="words.background" setting="background">
    <span v-if="status === 'unavailable'" class="state" role="status">{{ words.backgroundMissing }}</span>
    <input
      type="checkbox"
      name="background"
      :checked="status === 'on'"
      :disabled="busy || (status !== 'on' && status !== 'off')"
      @change="update(status !== 'on')"
    />
  </SettingsRow>
</template>
