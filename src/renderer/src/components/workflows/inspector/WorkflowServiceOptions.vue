<script setup lang="ts">
import { computed } from 'vue'
import { EXIT_CODE_FIELD } from '../../../../../shared/workflows/service'
import { taskSettingsSchema } from '../../../../../shared/workflows/settings'
import * as v from 'valibot'
import { useWorkflowServiceFields, type ServiceFieldProps } from '../../../composables/use-workflow-service-fields'
import { setting } from '../../../workflows/forms'

const props = defineProps<ServiceFieldProps>()
const emit = defineEmits<{ patch: [settings: Record<string, unknown>] }>()
const { labels, raw, previous } = useWorkflowServiceFields(props)
const external = computed(() => raw.value['kind'] === 'http')
const shell = computed(() => ['command', 'script'].includes(setting(raw.value, 'kind')))
const timeout = computed(() => setting(raw.value, 'timeoutMs') || (external.value ? 30000 : 60000))

function update(key: 'timeoutMs' | 'compensates', event: Event) {
  const value = (event.target as HTMLInputElement | HTMLSelectElement).value
  const next = { ...raw.value }
  if (key === 'timeoutMs') next['timeoutMs'] = Number(value)
  else if (value) next['compensates'] = value
  else delete next['compensates']
  emit('patch', { action: next })
}
/** Der Exit-Code braucht seine Ausgabe; ohne sie bliebe ein Fehlschlag unbemerkt. */
function returnExitCode(on: boolean) {
  const { exitCode: _, ...action } = raw.value
  const read = v.safeParse(taskSettingsSchema.entries.outputs, props.node.settings?.['outputs'])
  const others = (read.success ? read.output : []).filter(({ name }) => name !== EXIT_CODE_FIELD.name)
  emit('patch', {
    action: on ? { ...action, exitCode: 'output' } : action,
    outputs: on ? [...others, EXIT_CODE_FIELD] : others
  })
}
</script>
<template>
  <label class="field"
    ><span class="caption">{{ labels.timeout }}</span>
    <input
      name="service-timeout"
      type="number"
      min="1"
      :max="external ? 120000 : undefined"
      :value="timeout"
      @change="update('timeoutMs', $event)"
    />
  </label>
  <label v-if="shell" class="check-toggle">
    <input
      name="exit-code"
      type="checkbox"
      :checked="raw['exitCode'] === 'output'"
      @change="returnExitCode(($event.target as HTMLInputElement).checked)"
    />
    {{ labels.exitCode }}
  </label>
  <p v-if="shell && raw['exitCode']" class="hint">{{ labels.exitCodeHint }}</p>
  <label class="field"
    ><span class="caption">{{ labels.compensates }}</span>
    <select name="compensates" :value="setting(raw, 'compensates')" @change="update('compensates', $event)">
      <option value="">{{ labels.none }}</option>
      <option v-for="item in previous" :key="item.id" :value="item.id">{{ item.title }}</option>
    </select>
  </label>
  <p v-if="raw['compensates'] && !external" class="hint">{{ labels.confirm }}</p>
</template>
