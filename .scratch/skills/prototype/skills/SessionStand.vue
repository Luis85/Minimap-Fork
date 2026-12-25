<script setup lang="ts">
/** Eine Session, nur angedeutet: Es geht um den Weg zur Notiz über das Menü ⋯ (Frage 3). */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ContextMenu from '@src/renderer/src/components/ui/ContextMenu.vue'
import type { MenuItem } from '@src/renderer/src/menus/menu-items'
import { openNotes, useModel } from './modell'

const model = useModel()
const menu = ref<{ x: number; y: number }>()
const last = computed(() => model.skills.find((skill) => skill.id === 'release-notes'))
const items: MenuItem[] = [
  { id: 'session-rename', label: 'Umbenennen', run: () => undefined },
  { id: 'skill-note', label: 'Notiz zum Skill …', run: () => (model.dialog.value = { kind: 'note' }) },
  { id: 'session-stop', label: 'Session beenden', run: () => undefined, separated: true }
]
function openMenu(event: MouseEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  menu.value = { x: box.right - 200, y: box.bottom + 4 }
}
</script>
<template>
  <section class="session" aria-label="Session Release 1.9">
    <header>
      <strong>Release 1.9</strong><span>bereit</span>
      <button class="icon-button" aria-label="Mehr" title="Mehr" @click="openMenu"><AppIcon name="more" /></button>
    </header>
    <div class="output">
      <p>&gt; Schreib die Release Notes für 1.9</p>
      <p>● Skill({{ last?.name ?? 'release-notes' }})</p>
      <p>● Bash(git log v1.8..HEAD --oneline)</p>
      <p>● CHANGELOG.md geändert: 14 Einträge, davon 6 Umbauten</p>
    </div>
    <button v-if="last && openNotes(last).length > 2" class="button after" @click="model.open(last.id)">
      {{ last.name }} · {{ openNotes(last).length }} Notizen
    </button>
    <ContextMenu v-if="menu" :items="items" :x="menu.x" :y="menu.y" label="Release 1.9" @close="menu = undefined" />
  </section>
</template>
<style scoped>
.session {
  display: flex;
  flex: 1;
  flex-direction: column;
}
header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--line);
}
header span {
  color: var(--green);
  font-size: var(--text-m);
}
header button {
  margin-left: auto;
}
.output {
  flex: 1;
  padding: 16px;
  font: var(--text-m) / 1.7 var(--mono);
  background: var(--inset);
}
.after {
  align-self: flex-end;
  margin: 12px 120px 12px 12px;
}
</style>
