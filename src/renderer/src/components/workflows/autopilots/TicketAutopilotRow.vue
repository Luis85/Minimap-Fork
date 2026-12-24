<script setup lang="ts">
import { computed } from 'vue'
import { autopilotSummary } from '../../../autopilot/autopilot-view'
import { useMessages } from '../../../composables/use-i18n'
import { useSidebarActions } from '../../../composables/use-sidebar-actions'
import { useAutopilotStore } from '../../../stores/autopilot'
import { useWorkflowStateStore } from '../../../stores/workflow-state'
import { texts } from '../../../workflows/autopilots/texts'
import AutopilotRow from './AutopilotRow.vue'

// Der Autopilot der Tickets als erste Zeile (Entscheidung 13): Sein Schalter wirkt wie im Dialog sofort, die Zeile öffnet
// seine Einstellungen.
const emit = defineEmits<{ problem: [text: string | undefined] }>()
const autopilot = useAutopilotStore()
const board = useWorkflowStateStore()
const sidebar = useSidebarActions()
const t = useMessages()
const summary = computed(() => autopilotSummary(autopilot.view, board.config?.columns ?? []))
const state = computed(() => {
  const { tone, running } = summary.value ?? {}
  if (tone !== 'on') return tone ?? 'off'
  return running ? 'running' : 'waiting'
})
const details = computed(() => [summary.value?.reason ?? summary.value?.running].filter((text) => text !== undefined))
async function toggle(on: boolean) {
  const result = await autopilot.switchTo(on)
  emit('problem', result.ok ? undefined : t.value.autopilot.failed(result.failure.text))
}
</script>
<template>
  <AutopilotRow
    v-if="summary"
    data-autopilot="tickets"
    :name="texts().tickets"
    :trigger="summary.queue ?? ''"
    :state="state"
    :details="details"
    :busy="autopilot.view?.runningHeadless"
    @open="sidebar.settings('autopilot')"
    @toggle="toggle"
  />
</template>
