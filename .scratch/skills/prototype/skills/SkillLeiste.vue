<script setup lang="ts">
/**
 * Ribbon und Seitenleiste des Bereichs „Skills“ (D14, D18): „Zu verbessern“ und die zuletzt bearbeiteten, kein zweites
 * Verzeichnis neben der Übersicht. Die Überschrift führt zurück zur Übersicht (seitenleiste.md, Entscheidungen 12 und 17).
 */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import { useModel, workWords } from './modell'

const model = useModel()
const { view, skill } = model
const collapsed = ref(false)
const areas = [
  { id: 'workspace', name: 'Workspace', icon: 'terminal' },
  { id: 'features', name: 'Feature Backlog', icon: 'board' },
  { id: 'inbox', name: 'Inbox', icon: 'inbox' },
  { id: 'workflows', name: 'Workflows', icon: 'workflow' },
  { id: 'skills', name: 'Skills', icon: 'spark' },
  { id: 'files', name: 'Dateien', icon: 'folder' }
] as const
const current = computed(() => (view.value === 'session' ? 'workspace' : 'skills'))
const open = computed(() => (view.value === 'editor' ? skill.value?.id : undefined))
const work = computed(() => model.skills.filter((entry) => workWords(entry).length))
/** Die letzten fünf; was schon unter „Zu verbessern“ steht, erscheint nicht doppelt. */
const recent = computed(() =>
  model.recent.value
    .map((id) => model.skills.find((entry) => entry.id === id))
    .filter((entry) => entry !== undefined)
    .filter((entry) => !work.value.includes(entry))
    .slice(0, 5)
)
const groups = computed(() =>
  [
    { name: 'Zu verbessern', items: work.value },
    { name: 'Zuletzt bearbeitet', items: recent.value }
  ].filter((group) => group.items.length)
)
function choose(id: string) {
  if (id === 'workspace') view.value = 'session'
  if (id !== 'skills') return
  if (current.value === 'skills') collapsed.value = !collapsed.value
  else view.value = 'list'
}
</script>
<template>
  <nav class="ribbon" aria-label="Bereiche">
    <button
      v-for="area in areas"
      :key="area.id"
      :aria-label="area.name"
      :title="area.name"
      :aria-current="area.id === current ? 'true' : undefined"
      @click="choose(area.id)"
    >
      <AppIcon :name="area.icon" />
    </button>
  </nav>
  <aside v-if="current === 'skills' && !collapsed" aria-label="Skills">
    <h2>
      <button :aria-current="open ? undefined : 'page'" @click="open && model.go()">
        <AppIcon v-if="open" name="back" />Skills
      </button>
    </h2>
    <template v-for="group in groups" :key="group.name">
      <h3 class="side-section">{{ group.name }}</h3>
      <ul class="side-items">
        <li v-for="entry in group.items" :key="entry.id">
          <button class="side-row" :class="{ current: entry.id === open }" @click="model.go(entry.id)">
            <span class="name">{{ entry.name }}</span>
            <span v-if="workWords(entry).length" class="words">{{ workWords(entry).join(' · ') }}</span>
          </button>
        </li>
      </ul>
    </template>
  </aside>
</template>
<style scoped>
.ribbon {
  display: flex;
  flex: 0 0 44px;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding-top: 8px;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
}
.ribbon button {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}
.ribbon button:hover {
  background: var(--hover);
}
.ribbon [aria-current] {
  color: var(--text);
  background: var(--selected);
}
aside {
  flex: 0 0 252px;
  box-sizing: border-box;
  min-width: 0;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
  overflow: auto;
}
h2 {
  display: flex;
  align-items: center;
  height: 36px;
  margin: 0;
  padding: 0 8px;
}
h2 button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 8px;
  color: var(--muted);
  font: inherit;
  font-size: var(--text-s);
  font-weight: 600;
  background: none;
  border: 0;
  border-radius: var(--radius-s);
}
h2 button:not([aria-current]) {
  cursor: pointer;
}
h2 button:not([aria-current]):hover {
  color: var(--text);
  background: var(--hover);
}
.side-row {
  display: flex;
  flex-direction: column;
  gap: 1px;
  width: 100%;
  min-height: 30px;
  justify-content: center;
  padding: 4px 8px;
  color: var(--text);
  font: inherit;
  font-size: var(--text-m);
  text-align: left;
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  cursor: pointer;
}
.side-row:hover {
  background: var(--hover);
}
.side-row.current {
  background: var(--selected);
}
.side-row span {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.words {
  color: var(--muted);
  font-size: var(--text-s);
}
</style>
