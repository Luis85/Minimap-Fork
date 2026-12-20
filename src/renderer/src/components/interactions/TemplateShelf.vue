<script setup lang="ts">
/**
 * Die Vorlagen unter „Komponenten“ nach Herkunft getrennt (agent-driven-interactions/13, 23; Q42, Q48): die der App,
 * dann persönliche, Projekt- und Teamvorlagen, jede mit Ziel als Wort. Eigene lassen sich entfernen. Teamdateien, die
 * die Prüfung nicht bestanden, stehen mit „Gesperrt“ und ihrem Namen da, nie mit Inhalt.
 */
import { computed } from 'vue'
import { TEMPLATE_SCOPES, type TemplateScope } from '../../../../shared/interactions/templates'
import { useMessages } from '../../composables/use-i18n'
import { templateRows } from '../../interactions/template-rows'
import { useInteractionLibraryStore } from '../../stores/interaction-library'

const t = useMessages()
const words = computed(() => t.value.interactions.library)
const library = useInteractionLibraryStore()

interface Row {
  id: string
  name: string
  goal: string
  own: boolean
}

const groups = computed(() => {
  const app: Row[] = templateRows(t.value.interactions.templates).map((row) => ({ ...row, own: false }))
  const own = (origin: TemplateScope): Row[] =>
    library.templates
      .filter((template) => template.origin === origin)
      .map((template) => ({
        id: template.id,
        name: template.title,
        goal: t.value.interactions.templates.goals[template.goal],
        own: true
      }))
  return TEMPLATE_SCOPES.map((origin) => ({ origin, rows: origin === 'app' ? app : own(origin) })).filter(
    ({ rows }) => rows.length > 0
  )
})
</script>

<template>
  <section class="template-shelf" :aria-label="t.interactions.templates.list" data-test="templates">
    <section v-for="group in groups" :key="group.origin" :data-origin="group.origin">
      <h3>{{ words.origins[group.origin] }}</h3>
      <ul>
        <li v-for="row in group.rows" :key="row.id" :data-template="row.id">
          <span class="name">{{ row.name }}</span>
          <span class="goal">{{ row.goal }}</span>
          <button
            v-if="row.own"
            type="button"
            class="button quiet small"
            :disabled="library.saving"
            data-test="template-remove"
            @click="library.remove(row.id)"
          >
            {{ words.remove }}
          </button>
        </li>
      </ul>
    </section>
    <section v-if="library.rejected.length" data-test="rejected">
      <h3>{{ words.rejected }}</h3>
      <ul>
        <li v-for="file in library.rejected" :key="file.file">
          <span class="name">{{ file.file }}</span>
          <span class="goal">{{ words.blocked }}</span>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.template-shelf,
.template-shelf > section {
  display: grid;
  gap: 6px;
}

h3 {
  margin: 0;
  font-size: var(--text-m);
}

ul {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}

.name {
  flex: 1;
  overflow-wrap: anywhere;
}

.goal {
  color: var(--text-muted);
}
</style>
