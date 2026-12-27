<script setup lang="ts">
import { computed } from 'vue'
import type { RunLimits } from '../../../../shared/sessions/harness-rules'
import type { Draft } from '../../composables/use-harness-settings'
import { useMessages } from '../../composables/use-i18n'
import SettingsRow from './SettingsRow.vue'

defineProps<{ scope: 'all' | 'folder'; busy: boolean; effective: RunLimits }>()
const draft = defineModel<Draft>({ required: true })
const t = useMessages()
const page = computed(() => t.value.settingsPage)
const fields = [
  { key: 'steps', min: 1, step: 1 },
  { key: 'timeMs', min: 1, step: 1 },
  { key: 'costUSD', min: Number.MIN_VALUE, step: 'any' }
] as const
</script>

<template>
  <SettingsRow
    v-for="{ key, min, step } in fields"
    :key="key"
    :label="page.harness[key]"
    :setting="`harness-${scope}-${key}`"
    :scope="scope"
  >
    <span v-if="effective[key] !== undefined" class="state">{{ page.harness.effective }} {{ effective[key] }}</span>
    <input
      v-model="draft[key]"
      type="number"
      :name="key"
      :disabled="busy"
      :placeholder="page.noLimit"
      :min="min"
      :step="step"
    />
  </SettingsRow>
</template>
