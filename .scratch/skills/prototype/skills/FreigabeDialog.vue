<script setup lang="ts">
/** Eine Freigabe, eng vorbelegt; die breite verlangt ein zusätzliches Häkchen (D4, ADR 0056). */
import { computed, ref } from 'vue'
import { useModel, isBroad } from './modell'
import Rahmen from './Rahmen.vue'

const emit = defineEmits<{ close: [] }>()
const model = useModel()
const suggestions = ['Bash(git tag:*)', 'Bash(npm test:*)', 'Edit(CHANGELOG.md)', 'Bash']
const grant = ref(suggestions[0] ?? '')
const accepted = ref(false)
const broad = computed(() => isBroad(grant.value.trim()))
const known = computed(() => model.draft.grants.includes(grant.value.trim()))
function confirm() {
  model.draft.grants.push(grant.value.trim())
  emit('close')
}
</script>
<template>
  <Rahmen title="Freigabe hinzufügen" subtitle="Claude Code" confirm="Hinzufügen" :blocked="!grant.trim() || known || (broad && !accepted)" @close="emit('close')" @confirm="confirm">
    <fieldset>
      <legend class="caption">Vorschläge</legend>
      <button v-for="entry in suggestions" :key="entry" type="button" class="chip-button" :aria-pressed="grant === entry" @click="grant = entry">
        {{ entry }}
      </button>
    </fieldset>
    <label class="field">
      <span class="caption">Freigabe</span>
      <input v-model="grant" class="mono" spellcheck="false" @input="accepted = false" />
      <span v-if="known" class="error" role="alert">Schon freigegeben</span>
    </label>
    <label v-if="broad" class="check-toggle broad">
      <input v-model="accepted" type="checkbox" />Jeden Befehl ohne Rückfrage erlauben
    </label>
  </Rahmen>
</template>
<style scoped>
fieldset {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
}
legend {
  margin-bottom: 6px;
}
.chip-button {
  min-height: 26px;
  font-family: var(--mono);
}
.chip-button[aria-pressed='true'] {
  color: var(--text);
  background: var(--selected);
  border-color: var(--line-accent);
}
.mono {
  font-family: var(--mono);
}
.broad {
  padding: 10px 12px;
  background: var(--red-bg);
  border: 1px solid var(--red-line);
  border-radius: var(--radius-m);
}
</style>
