<script setup lang="ts">
/**
 * Die Desktop-Benachrichtigungen der Inbox als Zeilen der Seite Einstellungen, unter Inbox › Nachrichten
 * (app-rahmen/87, Plan Entscheidung 15): ein Haken für alle, darunter die Ereignisse als Unterüberschrift. Geschrieben wird erst, wenn das
 * Gedächtnis der Inbox geladen ist.
 */
import { computed } from 'vue'
import { noticeKinds, type NoticeKind } from '../../../../shared/agent-inbox/view-memory'
import { useMessages } from '../../composables/use-i18n'
import { useInboxViewStore } from '../../stores/inbox-view'
import SettingsRow from '../settings/SettingsRow.vue'

const messages = useMessages()
const labels = computed(() => messages.value.inboxAlerts)
const memory = useInboxViewStore()
const options = computed(() => memory.state.notices ?? { enabled: false, kinds: [...noticeKinds] })

function toggle(kind?: NoticeKind) {
  const { enabled, kinds } = options.value
  if (!kind) {
    memory.update({ kind: 'notices', value: { enabled: !enabled, kinds: [...kinds] } })
    return
  }
  const next = kinds.includes(kind) ? kinds.filter((item) => item !== kind) : [...kinds, kind]
  memory.update({ kind: 'notices', value: { enabled, kinds: next } })
}
</script>
<template>
  <SettingsRow :label="labels.enabled" setting="alerts">
    <input type="checkbox" name="alerts" :checked="options.enabled" :disabled="!memory.ready" @change="toggle()" />
  </SettingsRow>
  <h2>{{ labels.events }}</h2>
  <SettingsRow v-for="kind in noticeKinds" :key="kind" :label="labels.kinds[kind]" :setting="`alerts-${kind}`">
    <input
      type="checkbox"
      :name="`alerts-${kind}`"
      :checked="options.kinds.includes(kind)"
      :disabled="!memory.ready || !options.enabled"
      @change="toggle(kind)"
    />
  </SettingsRow>
  <p v-if="memory.failed" class="state error" role="alert">{{ labels.failed }}</p>
</template>
