<script setup lang="ts">
/** Übersicht: feste Reihenfolge nach Namen; was Arbeit braucht, zählt der Filter und nennt die Zeile (Frage 1). */
import { computed, ref } from 'vue'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import ContextMenu from '@src/renderer/src/components/ui/ContextMenu.vue'
import type { Skill } from './daten'
import { agentWords, foldersOf, isCounted, isDiverging, runsAlone, runWords, useModel, workWords } from './modell'
import { skillMenu } from './menue'

const model = useModel()
const { onlyWork } = model
const query = ref('')
const place = ref<'all' | Skill['place']>('all')
const menu = ref<{ skill: Skill; x: number; y: number }>()
const needsWork = computed(() => model.skills.filter((skill) => workWords(skill).length))
const rows = computed(() => {
  const words = query.value.trim().toLowerCase()
  return model.skills
    .filter((skill) => !onlyWork.value || workWords(skill).length)
    .filter((skill) => place.value === 'all' || skill.place === place.value)
    .filter((skill) => !words || `${skill.name} ${skill.description}`.toLowerCase().includes(words))
    .toSorted((a, b) => a.name.localeCompare(b.name))
})
const placeWords = { project: '', personal: 'persönlich', workflow: 'aus Workflow' }
const agentsOf = (skill: Skill) =>
  foldersOf(skill)
    .map((folder) => agentWords[folder])
    .join(isDiverging(skill) ? ' ≠ ' : ', ')
function openMenu(skill: Skill, event: MouseEvent) {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  menu.value = { skill, x: box.right - 200, y: box.bottom + 4 }
}
function reset() {
  query.value = ''
  place.value = 'all'
  onlyWork.value = false
}
</script>
<template>
  <section class="page" aria-labelledby="skills-title">
    <header>
      <div class="title-row">
        <h1 id="skills-title" class="page-title">Skills</h1>
        <div class="actions">
          <button class="button primary" @click="model.dialog.value = { kind: 'new', id: '' }">
            <AppIcon name="plus" />Neuer Skill
          </button>
        </div>
      </div>
    </header>
    <div class="body">
      <div v-if="model.skills.length" class="bar">
        <input v-model="query" type="search" placeholder="Skills suchen" aria-label="Skills suchen" />
        <div class="segmented" role="group" aria-label="Zeigen">
          <button :aria-pressed="!onlyWork" @click="onlyWork = false">Alle {{ model.skills.length }}</button>
          <button :aria-pressed="onlyWork" @click="onlyWork = true">Zu verbessern {{ needsWork.length }}</button>
        </div>
        <select v-model="place" aria-label="Herkunft">
          <option value="all">Jede Herkunft</option>
          <option value="project">Projekt</option>
          <option value="workflow">Aus Workflow</option>
          <option value="personal">Persönlich</option>
        </select>
      </div>
      <div v-if="!model.skills.length" class="empty">
        <p>Noch keine Skills</p>
      </div>
      <div v-else-if="!rows.length" class="empty">
        <p>Keine Treffer</p>
        <button class="button" @click="reset">Filter zurücksetzen</button>
      </div>
      <ul v-else class="rows">
        <li v-for="skill in rows" :key="skill.id">
          <button class="row" @click="model.open(skill.id)">
            <span class="name">
              <strong>{{ skill.name }}</strong>
              <span class="description">{{ skill.description }}</span>
            </span>
            <span class="work">
              <span v-for="word in workWords(skill)" :key="word">{{ word }}</span>
            </span>
            <span class="facts">
              <span class="agents">{{ agentsOf(skill) }}</span>
              <span class="traits">{{
                [placeWords[skill.place], runsAlone(skill) ? 'ohne Rückfrage' : ''].filter(Boolean).join(' · ')
              }}</span>
            </span>
            <span class="usage">
              <span>{{ isCounted(skill) ? skill.usage.last || 'nie genutzt' : 'keine Daten' }}</span>
              <span v-if="isCounted(skill)" class="traits">{{ runWords(skill.usage.since + skill.usage.before) }}</span>
            </span>
          </button>
          <button class="icon-button" :aria-label="'Mehr · ' + skill.name" title="Mehr" @click="openMenu(skill, $event)">
            <AppIcon name="more" />
          </button>
        </li>
      </ul>
    </div>
    <ContextMenu
      v-if="menu"
      :items="skillMenu(menu.skill, model)"
      :x="menu.x"
      :y="menu.y"
      :label="menu.skill.name"
      @close="menu = undefined"
    />
  </section>
</template>
<style scoped>
.bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.bar input {
  flex: 1 1 14rem;
}
.rows {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--line);
}
.rows li {
  display: flex;
  align-items: center;
  border-bottom: 1px solid var(--line);
}
.row {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) 11rem 13rem 7.5rem;
  gap: 4px 16px;
  align-items: center;
  min-width: 0;
  min-height: 56px;
  padding: 8px;
  font: inherit;
  color: inherit;
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
}
.rows li:hover {
  background: var(--hover);
}
.row:focus-visible {
  outline-offset: -2px;
}
.name,
.work,
.facts,
.usage {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.name > *,
.facts > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.work {
  font-size: var(--text-m);
  font-weight: 600;
}
.description,
.traits,
.facts,
.usage {
  color: var(--muted);
  font-size: var(--text-m);
}
.traits {
  min-height: 1lh;
}
.empty {
  padding: 48px 0;
  color: var(--muted);
  text-align: center;
}
@container (max-width: 860px) {
  .row {
    grid-template-columns: minmax(0, 1fr) 7rem 7.5rem 6.5rem;
  }
  /* Der Agent steht im Editor; was ohne Rückfrage läuft, bleibt immer sichtbar (D4). */
  .agents {
    display: none;
  }
}
@container (max-width: 560px) {
  .row {
    grid-template-columns: minmax(0, 1fr) 7rem;
  }
  .usage {
    display: none;
  }
  .facts {
    grid-column: 1;
  }
  .traits:empty {
    display: none;
  }
}
</style>
