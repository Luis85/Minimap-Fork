<script setup lang="ts">
/** Die Fähigkeiten als Wörter mit Komma. Was gerade getippt wird, bleibt stehen, auch wenn daraus noch kein Wort wurde. */
import { ref, watch } from 'vue'
import { listed } from '../../agents/agent-fields'
import FormField from '../ui/FormField.vue'

const props = defineProps<{ label: string; abilities: string[] }>()
const emit = defineEmits<{ write: [abilities: string[]] }>()
const text = ref(props.abilities.join(', '))
watch(
  () => props.abilities,
  (next) => {
    if (next.join() !== listed(text.value).join()) text.value = next.join(', ')
  }
)
</script>

<template>
  <FormField :label="label">
    <input v-model="text" type="text" autocapitalize="off" autocomplete="off" @input="emit('write', listed(text))" />
  </FormField>
</template>
