<script setup lang="ts">
/**
 * Die Aktionen im Plus-Menü des nativen Composers neben Dateien und Skills: „Interaktiv darstellen …“ der
 * Erweiterung, nur wenn der Anbieter den Server annehmen kann (Ticket 41), und „Dev-Browser öffnen“ für den Prototyp
 * der Session (agent-driven-interactions/61). `done` schließt das Menü nach dem Öffnen des Dev-Browsers.
 */
import { computed } from 'vue'
import type { SessionId } from '../../../../shared/brands'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import { offersInteractions } from '../../sessions/native-composer'
import { usePluginSlotsStore } from '../../stores/plugin-slots'
import DevBrowserEntry from '../studio/DevBrowserEntry.vue'

const props = defineProps<{ sessionId: SessionId; capabilities: NativeCapabilities | undefined }>()
const emit = defineEmits<{ done: [] }>()
const slots = usePluginSlotsStore()
const interaction = computed(() => (offersInteractions(props.capabilities) ? slots.nativeChat?.composer : undefined))
</script>

<template>
  <component :is="interaction" v-if="interaction" :session-id="sessionId" />
  <DevBrowserEntry composer :session-id="sessionId" @click="emit('done')" />
</template>
