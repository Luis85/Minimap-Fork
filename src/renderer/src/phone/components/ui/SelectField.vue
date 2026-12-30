<script setup lang="ts" generic="Value extends string">
/** Eine Angabe zur Wahl; das Feld öffnet die Liste des Handys. */
import ComposerChoice from '../composer/ComposerChoice.vue'
import FormField from './FormField.vue'
import { computed } from 'vue'

const props = defineProps<{
  label: string
  value: Value
  options: { value: Value; name: string }[]
  locked?: boolean
}>()
const emit = defineEmits<{ pick: [value: Value] }>()
const shown = computed(() => props.options.find(({ value }) => value === props.value)?.name ?? props.value)
function pick(value: string): void {
  const found = props.options.find((item) => item.value === value)
  if (found) emit('pick', found.value)
}
</script>

<template>
  <FormField :label="label">
    <ComposerChoice :label="label" :value="value" :shown="shown" :disabled="locked" field @pick="pick">
      <option v-for="item in options" :key="item.value" :value="item.value">{{ item.name }}</option>
    </ComposerChoice>
  </FormField>
</template>
