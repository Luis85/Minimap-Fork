<script setup lang="ts">
/** Notiz aus der Session: der zuletzt aufgerufene Skill ist gewählt, der Fokus steht im Text (D12, D13). */
import { onMounted, ref, useTemplateRef } from 'vue'
import { useModel } from './modell'
import Rahmen from './Rahmen.vue'

const emit = defineEmits<{ close: [] }>()
const model = useModel()
const target = ref('release-notes')
const text = ref('')
const field = useTemplateRef<HTMLTextAreaElement>('field')
onMounted(() => field.value?.focus())
function confirm() {
  model.skills
    .find((skill) => skill.id === target.value)
    ?.notes.unshift({ id: Date.now(), text: text.value.trim(), date: 'heute', session: 'Release 1.9', done: false })
  emit('close')
}
function onKey(event: KeyboardEvent) {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && text.value.trim()) confirm()
}
</script>
<template>
  <Rahmen title="Notiz zum Skill" subtitle="Release 1.9" confirm="Speichern" :blocked="!text.trim()" @close="emit('close')" @confirm="confirm">
    <label class="field">
      <span class="caption">Skill</span>
      <select v-model="target">
        <option v-for="skill in model.skills" :key="skill.id" :value="skill.id">{{ skill.name }}</option>
      </select>
    </label>
    <label class="field">
      <span class="caption">Was ist aufgefallen?</span>
      <textarea ref="field" v-model="text" rows="4" @keydown="onKey"></textarea>
    </label>
  </Rahmen>
</template>
