<script setup lang="ts">
/**
 * Öffnet eine Aktion der Agenten-Session aus dem ⋯ des Feldes (native-agent-sessions/55):
 * mit Begleitfläche dort, sonst als Dialog. Übergabe und Automatisierungen sind immer
 * Dialoge. Schließt ein Dialog mit Fokus, geht der Fokus an den Entwurf (`focus`).
 */
import { computed, defineAsyncComponent, inject, nextTick, ref } from 'vue'
import type { NativeSnapshot } from '../../../../shared/sessions/native-session'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import type { Draft } from '../../stores/native-chat'
import type { NativeRow } from '../../sessions/native-timeline'
import type { NativeSessionAction } from '../../../../shared/pane-menu-commands'
import { deskKey } from '../../composables/use-native-desk'

const props = defineProps<{
  snapshot: NativeSnapshot
  draft: Draft
  title: string
  rows: NativeRow[]
  texts: Map<string, string>
  cwd?: string | undefined
  disabled: boolean
  capabilities: NativeCapabilities | undefined
}>()
const emit = defineEmits<{ focus: [] }>()
const desk = inject(deskKey, null)
const dialogs = {
  preview: defineAsyncComponent(() => import('./NativePreview.vue')),
  handoff: defineAsyncComponent(() => import('./NativeHandoff.vue')),
  team: defineAsyncComponent(() => import('./NativeTeam.vue')),
  automation: defineAsyncComponent(() => import('./NativeAutomations.vue'))
}
const chosen = ref<keyof typeof dialogs>()
const bindings = computed(() => {
  const { capabilities, rows, texts, cwd, ...base } = props
  if (chosen.value === 'handoff') return { ...base, rows, texts, cwd }
  return chosen.value === 'preview' ? { ...base, capabilities } : { ...base, cwd }
})
function open(id: NativeSessionAction, trigger: HTMLElement | null) {
  if (id !== 'handoff' && id !== 'automation' && desk) return desk.show(id, trigger)
  if (id === 'changes' || id === 'plan' || id === 'terminal') return
  chosen.value = id
}
function close(focus?: boolean) {
  chosen.value = undefined
  if (focus) void nextTick(() => emit('focus'))
}
defineExpose({ open })
</script>
<template>
  <component v-if="chosen" :is="dialogs[chosen]" v-bind="bindings" @close="close" />
</template>
