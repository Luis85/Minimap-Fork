<script setup lang="ts">
/** Ein Unterschied mit Entscheidung: geänderte Freigaben vor dem Schreiben oder zwei Fassungen (D4, D6, D9). */
import { computed, ref } from 'vue'
import DiffBody from '@src/renderer/src/components/ui/DiffBody.vue'
import { lineDiff } from '@src/shared/util/line-diff'
import { agentWords, foldersOf, folderPaths, textOf, useModel } from './modell'
import Rahmen from './Rahmen.vue'

const props = defineProps<{ mode: 'compare' | 'preview' }>()
const emit = defineEmits<{ close: [] }>()
const model = useModel()
const skill = computed(() => model.skill.value!)
const words = { binary: 'Binärdatei', empty: 'Keine Unterschiede', truncated: 'Gekürzt' }
const merging = ref(false)
const merged = ref('')
const head = (description: string, grants: string[]) =>
  `---\nname: ${skill.value.name}\ndescription: ${description}\n${grants.length ? `allowed-tools: ${grants.join(', ')}\n` : ''}---\n`
const view = computed(() =>
  props.mode === 'preview'
    ? lineDiff(head(skill.value.description, skill.value.grants) + textOf(skill.value), head(model.draft.description, model.draft.grants) + model.draft.text)
    : lineDiff(skill.value.text.claude ?? '', skill.value.text.agents ?? '')
)
const paths = computed(() => foldersOf(skill.value).map((folder) => `${folderPaths[folder]}/${skill.value.name}/SKILL.md`))
function take(text: string) {
  model.draft.text = text
  model.write()
}
function merge() {
  merged.value = skill.value.text.agents ?? ''
  merging.value = true
}
</script>
<template>
  <Rahmen v-if="mode === 'preview'" title="Freigaben ändern" :subtitle="paths[0] ?? ''" confirm="Speichern" wide @close="emit('close')" @confirm="model.write()">
    <div class="diff"><DiffBody :label="paths[0] ?? ''" :view="view" :truncated="false" :failure="undefined" :words="words" wrap fold /></div>
  </Rahmen>
  <Rahmen
    v-else
    :title="merging ? 'Fassungen zusammenführen' : 'Fassungen vergleichen'"
    :subtitle="skill.name"
    :confirm="merging ? 'Für beide speichern' : ''"
    wide
    @close="emit('close')"
    @confirm="take(merged)"
  >
    <p class="legend"><span>− {{ agentWords.claude }}</span><span>＋ {{ agentWords.agents }}</span></p>
    <div class="diff"><DiffBody :label="skill.name" :view="view" :truncated="false" :failure="undefined" :words="words" wrap fold /></div>
    <label v-if="merging" class="field"><span class="caption">Ergebnis</span><textarea v-model="merged" rows="7"></textarea></label>
    <template v-if="!merging" #actions>
      <button type="button" class="button" @click="merge">Zusammenführen …</button>
      <button type="button" class="button" @click="take(skill.text.claude ?? '')">{{ agentWords.claude }} übernehmen</button>
      <button type="button" class="button" @click="take(skill.text.agents ?? '')">{{ agentWords.agents }} übernehmen</button>
    </template>
  </Rahmen>
</template>
<style scoped>
.diff {
  display: flex;
  max-height: 320px;
  background: var(--inset);
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
  overflow: hidden;
}
.legend {
  display: flex;
  gap: 20px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-m);
}
textarea {
  font-family: var(--mono);
  font-size: var(--text-m);
}
</style>
