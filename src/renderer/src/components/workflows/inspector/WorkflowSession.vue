<script setup lang="ts">
import { computed } from 'vue'
import type { Session } from '../../../../../shared/session'
import { promptReaderOf } from '../../../../../shared/rename/prompt-screen'
import { useSessionsStore } from '../../../stores/sessions'
import { useMessages } from '../../../composables/use-i18n'
const props = defineProps<{ session: string; name: string; inherited: boolean }>()
const emit = defineEmits<{ change: [name: string] }>()
const t = useMessages()
const labels = computed(() => t.value.workflows.canvas.fields)
const sessions = useSessionsStore()
const unavailable = computed(() => props.name && !sessions.sessions?.some((item) => item.id === props.name))
/** Wie `sendExisting` im Hauptprozess: In ein Terminal tippt Minimap nur, wenn es die Eingabe des Anbieters erkennt. */
const unsupported = (item: Session) => item.kind !== 'native' && !promptReaderOf(item.account ?? item.providerId)
</script>
<template>
  <label v-if="session === 'selected' || session === 'named'" class="field">
    <span class="caption">{{ labels.sessionName }} · {{ inherited ? labels.inherit : labels.local }}</span>
    <select
      v-if="session === 'selected'"
      name="sessionName"
      :value="name"
      @change="emit('change', ($event.target as HTMLSelectElement).value)"
    >
      <option value="">{{ t.workflows.canvas.none }}</option>
      <option v-if="unavailable" :value="name" disabled>{{ name }} · {{ t.workflows.evidence.unknown }}</option>
      <option v-for="item in sessions.sessions" :key="item.id" :value="item.id" :disabled="unsupported(item)">
        {{ item.title || item.id }}{{ unsupported(item) ? ' · ' + labels.sessionUnsupported : '' }}
      </option>
    </select>
    <input
      v-else
      name="sessionName"
      :value="name"
      @change="emit('change', ($event.target as HTMLInputElement).value.trim())"
    />
  </label>
</template>
