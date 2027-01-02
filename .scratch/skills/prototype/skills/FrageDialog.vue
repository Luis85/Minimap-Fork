<script setup lang="ts">
/** Rückfragen: löschen mit Folgen, vom Workflow lösen, Editor mit ungespeichertem Text verlassen. */
import { computed } from 'vue'
import { foldersOf, folderPaths, useModel } from './modell'
import Rahmen from './Rahmen.vue'

const props = defineProps<{ mode: 'delete' | 'detach' | 'leave'; id: string }>()
const emit = defineEmits<{ close: [] }>()
const model = useModel()
const skill = computed(() => model.skills.find((entry) => entry.id === props.id))
const words = {
  delete: ['Skill löschen?', 'Löschen'],
  detach: ['Vom Workflow lösen?', 'Lösen'],
  leave: ['Änderungen speichern?', 'Speichern']
} as const
const paths = computed(() => (skill.value ? foldersOf(skill.value).map((folder) => `${folderPaths[folder]}/${skill.value?.name}/`) : []))
function confirm() {
  emit('close')
  if (props.mode === 'delete') model.remove(props.id)
  else if (props.mode === 'detach' && skill.value) skill.value.place = 'project'
  else if (props.mode === 'leave') {
    // Verlangt das Speichern eine Vorschau, bleibt der Editor offen.
    model.save()
    if (!model.dirty.value) model.leave(props.id || undefined)
  }
}
function discard() {
  emit('close')
  model.leave(props.id || undefined)
}
</script>
<template>
  <Rahmen :title="words[mode][0]" :subtitle="(mode === 'leave' ? model.skill.value?.name : skill?.name) ?? ''" :confirm="words[mode][1]" :danger="mode === 'delete'" @close="emit('close')" @confirm="confirm">
    <dl v-if="mode === 'delete' && skill">
      <dt>Ordner</dt>
      <dd v-for="path in paths" :key="path" class="mono">{{ path }}</dd>
      <template v-if="skill.usedBy.length">
        <dt>Benutzt von</dt>
        <dd v-for="user in skill.usedBy" :key="user">{{ user }}</dd>
      </template>
      <template v-if="skill.uncommitted">
        <dt>Geht verloren</dt>
        <dd class="lost">Änderungen, die nicht in Git stehen</dd>
      </template>
    </dl>
    <p v-else-if="mode === 'detach'">Neue Fassungen des Workflows ändern diesen Skill dann nicht mehr.</p>
    <p v-else>Der Skill hat ungespeicherte Änderungen.</p>
    <template v-if="mode === 'leave'" #actions>
      <button type="button" class="button" @click="discard">Verwerfen</button>
    </template>
  </Rahmen>
</template>
<style scoped>
dl {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 6px 16px;
  margin: 0;
}
dt {
  grid-column: 1;
  color: var(--muted);
}
dd {
  grid-column: 2;
  margin: 0;
  overflow-wrap: anywhere;
}
p {
  margin: 0;
}
.mono {
  font-family: var(--mono);
  font-size: var(--text-m);
}
.lost {
  color: var(--red);
}
</style>
