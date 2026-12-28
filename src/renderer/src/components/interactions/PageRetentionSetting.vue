<script setup lang="ts">
/**
 * Wie lange Minimap die Berichte und Seiten der Agenten aufbewahrt (remote-control/256), für alle Ordner. Löschte eine
 * kürzere Frist sofort etwas, fragt die Zeile darunter mit der Anzahl nach; „Abbrechen“ stellt die alte wieder ein.
 */
import { computed, ref } from 'vue'
import { PAGE_RETENTIONS, type PageRetention } from '../../../../shared/interactions/retention'
import { useMessages } from '../../composables/use-i18n'
import { useInteractionAccessStore } from '../../stores/interaction-access'
import { useSettingsStore } from '../../stores/settings'
import SettingsQuestion from '../settings/SettingsQuestion.vue'
import SettingsRow from '../settings/SettingsRow.vue'

const messages = useMessages()
const t = computed(() => messages.value.interactionAccess.retention)
const settings = useSettingsStore()
const access = useInteractionAccessStore()
/** Gewählt, aber noch nicht gültig: `count` Seiten gingen sofort verloren. */
const wanted = ref<{ value: PageRetention; count?: number }>()
const saving = ref(false)
const failed = ref(false)
const shown = computed(() => wanted.value?.value ?? settings.values.interactionsRetention)

async function choose(value: PageRetention, confirmed?: number): Promise<void> {
  wanted.value = { value, ...(confirmed !== undefined && { count: confirmed }) }
  saving.value = true
  failed.value = false
  const answer = await access.keepPages(value, confirmed)
  saving.value = false
  const asks = !!answer && 'reason' in answer && answer.reason === 'confirm'
  wanted.value = asks ? { value, count: answer.count } : undefined
  failed.value = !answer || ('reason' in answer && !asks)
}
</script>

<template>
  <SettingsRow :label="t.label" setting="interactions-retention" scope="all">
    <select
      name="interactions-retention"
      :value="shown"
      :disabled="saving"
      @change="choose(($event.target as HTMLSelectElement).value as PageRetention)"
    >
      <option v-for="choice in PAGE_RETENTIONS" :key="choice" :value="choice">{{ t.choice[choice] }}</option>
    </select>
    <span v-if="failed" role="status">{{ messages.interactionAccess.state.unsaved }}</span>
  </SettingsRow>
  <SettingsQuestion
    v-if="wanted?.count !== undefined"
    :question="t.question(wanted.count)"
    :action="t.confirm(wanted.count)"
    :saving="saving"
    @cancel="wanted = undefined"
    @confirm="choose(wanted.value, wanted.count)"
  />
</template>
