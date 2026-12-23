<script setup lang="ts">
import { computed } from 'vue'
import * as v from 'valibot'
import { useMessages } from '../../../composables/use-i18n'
import { definitionSettingsSchema } from '../../../../../shared/workflows/settings'
import { fittingPayload } from '../../../../../shared/workflows/trigger-inputs'
import { asObject } from '../../../../../shared/util/as-object'

// Je Startfeld ein passendes Feld der Nutzlast (workflows/72). Eine Zuordnung, die nicht mehr passt, bleibt sichtbar,
// auch wenn ihr Startfeld fehlt: Nur so lässt sie sich lösen.
const props = defineProps<{ raw: Record<string, unknown>; settings: unknown }>()
const emit = defineEmits<{ patch: [settings: Record<string, unknown>] }>()
const t = useMessages()
const l = computed(() => t.value.workflows.monitor.triggers)
const inputs = computed(() => asObject(props.raw['inputs']))
const rows = computed(() => {
  const parsed = v.safeParse(definitionSettingsSchema, props.settings ?? {})
  const fields = parsed.success ? parsed.output.startFields : []
  const names = new Set([...fields.map((field) => field.name), ...Object.keys(inputs.value)])
  return [...names].map((name) => {
    const field = fields.find((item) => item.name === name)
    const value = String(inputs.value[name] ?? '')
    const fitting = field ? fittingPayload(String(props.raw['event'] ?? ''), field) : []
    return { name, value, options: value && !fitting.includes(value) ? [...fitting, value] : fitting }
  })
})
function assign(name: string, source: string) {
  const next: Record<string, unknown> = { ...inputs.value, [name]: source }
  if (!source) delete next[name]
  emit('patch', { inputs: Object.keys(next).length ? next : undefined })
}
</script>
<template>
  <label v-for="row in rows" :key="row.name" class="field"
    ><span class="caption">{{ l.input }} · {{ row.name }}</span>
    <select
      :value="row.value"
      :data-input="row.name"
      @change="assign(row.name, ($event.target as HTMLSelectElement).value)"
    >
      <option value="">{{ l.unmapped }}</option>
      <option v-for="option in row.options" :key="option" :value="option">{{ option }}</option>
    </select></label
  >
</template>
