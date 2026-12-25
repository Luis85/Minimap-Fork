<script setup lang="ts">
/** Anlegen, umbenennen und duplizieren: ein Name, beim Anlegen dazu Beschreibung und Agenten (D5, D7). */
import { computed, ref } from 'vue'
import type { Folder } from './daten'
import { agentWords, foldersOf, textOf, useModel } from './modell'
import Rahmen from './Rahmen.vue'

const props = defineProps<{ mode: 'new' | 'rename' | 'duplicate'; id: string }>()
const emit = defineEmits<{ close: [] }>()
const model = useModel()
const skill = model.skills.find((entry) => entry.id === props.id)
const name = ref(props.mode === 'duplicate' ? `${skill?.name ?? ''}-kopie` : (skill?.name ?? ''))
const description = ref('')
const folders = ref<Folder[]>(['claude'])
const words = {
  new: ['Neuer Skill', 'Anlegen'],
  rename: ['Skill umbenennen', 'Umbenennen'],
  duplicate: ['Skill duplizieren', 'Duplizieren']
} as const
const problem = computed(() => {
  if (!name.value) return ''
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name.value)) return 'Nur Kleinbuchstaben, Ziffern und Bindestriche'
  if (model.skills.some((entry) => entry.name === name.value && entry !== skill)) return 'Name ist vergeben'
  return ''
})
const same = computed(() => props.mode !== 'new' && name.value === skill?.name)
const incomplete = computed(() => props.mode === 'new' && (!description.value.trim() || !folders.value.length))
function confirm() {
  if (props.mode === 'rename' && skill) skill.name = name.value
  else if (props.mode === 'duplicate' && skill) {
    const target = skill.place === 'personal' ? (['claude'] as Folder[]) : foldersOf(skill)
    model.add(name.value, skill.description, target, textOf(skill))
  } else model.add(name.value, description.value, folders.value)
  emit('close')
}
</script>
<template>
  <Rahmen :title="words[mode][0]" :confirm="words[mode][1]" :blocked="!name || !!problem || same || incomplete" @close="emit('close')" @confirm="confirm">
    <label class="field">
      <span class="caption">Name</span>
      <input v-model.trim="name" autofocus spellcheck="false" />
      <span v-if="problem" class="error" role="alert">{{ problem }}</span>
    </label>
    <template v-if="mode === 'new'">
      <label class="field">
        <span class="caption">Beschreibung</span>
        <textarea v-model="description" rows="3"></textarea>
      </label>
      <fieldset>
        <legend class="caption">Agenten</legend>
        <label v-for="(label, folder) in agentWords" :key="folder" class="check-toggle">
          <input v-model="folders" type="checkbox" :value="folder" />{{ label }}
        </label>
      </fieldset>
    </template>
    <div v-if="mode === 'rename' && skill?.usedBy.length" class="field">
      <span class="caption">Wird mitgeändert</span>
      <span v-for="user in skill.usedBy" :key="user">{{ user }}</span>
    </div>
  </Rahmen>
</template>
<style scoped>
fieldset {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  border: 0;
}
legend {
  margin-bottom: 6px;
}
</style>
