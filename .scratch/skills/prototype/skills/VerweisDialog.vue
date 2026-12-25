<script setup lang="ts">
/** Verweis einfügen: suchen, wählen, der Text bekommt einen gewöhnlichen Link oder Namen (D3). */
import { computed, ref } from 'vue'
import { projectFiles, tools, workflows } from './daten'
import { kindWords, useModel, type Reference } from './modell'
import Rahmen from './Rahmen.vue'

const emit = defineEmits<{ close: [] }>()
const model = useModel()
const query = ref('')
const chosen = ref('')
const groups = computed(() => {
  const all: { kind: Reference['kind']; targets: string[] }[] = [
    { kind: 'file', targets: projectFiles },
    { kind: 'tool', targets: tools },
    { kind: 'workflow', targets: workflows }
  ]
  const words = query.value.trim().toLowerCase()
  return all
    .map((group) => ({ ...group, targets: group.targets.filter((target) => target.toLowerCase().includes(words)) }))
    .filter((group) => group.targets.length)
})
function confirm() {
  const [kind = '', target = ''] = chosen.value.split('|')
  if (kind === 'tool') model.insert('`' + target + '`')
  else model.insert(kind === 'file' ? `[${target}](${target})` : `[${target}](.minimap/workflows/${target}.json)`)
  emit('close')
}
</script>
<template>
  <Rahmen title="Verweis einfügen" confirm="Einfügen" :blocked="!chosen" @close="emit('close')" @confirm="confirm">
    <input v-model="query" type="search" autofocus placeholder="Dateien, Werkzeuge, Workflows" aria-label="Verweis suchen" />
    <div class="list">
      <p v-if="!groups.length">Keine Treffer</p>
      <fieldset v-for="group in groups" :key="group.kind">
        <legend>{{ kindWords[group.kind] }}</legend>
        <label v-for="target in group.targets" :key="target">
          <input v-model="chosen" type="radio" name="reference" :value="group.kind + '|' + target" />{{ target }}
        </label>
      </fieldset>
    </div>
  </Rahmen>
</template>
<style scoped>
.list {
  height: 320px;
  overflow: auto;
}
fieldset {
  margin: 0 0 12px;
  padding: 0;
  border: 0;
}
legend {
  padding: 4px 0;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  padding: 0 6px;
  border-radius: var(--radius-s);
  overflow-wrap: anywhere;
}
label:hover,
label:has(:checked) {
  background: var(--hover);
}
</style>
