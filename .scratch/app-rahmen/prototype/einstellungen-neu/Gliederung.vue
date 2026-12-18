<script setup lang="ts">
/**
 * Die Gliederung der Seite Einstellungen in der Seitenleiste (app-rahmen/83, Entscheidungen 3 und 7): oben das
 * Filterfeld, darunter die Gruppen; die Gruppe des gezeigten Abschnitts klappt ihre Unterpunkte auf. Mit Eingabe stehen
 * statt der Gruppen die Treffer da, je mit ihrem Abschnitt. Jeder Eintrag ist ein eigener Tab-Stopp.
 */
import { computed, nextTick, useTemplateRef } from 'vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { GROUPS, groupIds, hasChildren, matches, sectionTitle, useSettingsDraft, type GroupId } from './abschnitte'
import { settingEntries } from './eintraege'
import { words } from './texte'

const t = useMessages()
const w = computed(() => words())
const draft = useSettingsDraft()
const field = useTemplateRef<HTMLInputElement>('field')

const hits = computed(() => matches(settingEntries(t.value, w.value), w.value, draft.query.value))
const filtering = computed(() => draft.query.value.trim() !== '')

function openGroup(group: GroupId): void {
  draft.open(GROUPS[group][0])
}

/** Esc leert erst den Filter. */
function clear(event: KeyboardEvent): void {
  if (!draft.query.value) return
  event.stopPropagation()
  draft.query.value = ''
}

defineExpose({
  async focusFilter(): Promise<void> {
    await nextTick()
    field.value?.focus()
  }
})
</script>

<template>
  <nav class="settings-outline" :aria-label="t.sidebar.ribbon.settings">
    <input
      ref="field"
      v-model="draft.query.value"
      type="search"
      :placeholder="w.filter"
      :aria-label="w.filter"
      @keydown.escape="clear"
    />
    <template v-if="filtering">
      <ul v-if="hits.length">
        <li v-for="hit in hits" :key="hit.setting">
          <button type="button" class="hit" @click="draft.open(hit.section, hit.setting)">
            <span>{{ hit.label }}</span>
            <span class="hit-section">{{ sectionTitle(w, hit.section) }}</span>
          </button>
        </li>
      </ul>
      <p v-else class="no-hits" role="status">{{ w.noHits }}</p>
    </template>
    <ul v-else>
      <li v-for="group in groupIds" :key="group">
        <button
          type="button"
          :data-group="group"
          :class="{ open: draft.group.value === group && hasChildren(group) }"
          :aria-current="draft.group.value === group && !hasChildren(group) ? 'page' : undefined"
          :aria-expanded="hasChildren(group) ? draft.group.value === group : undefined"
          @click="openGroup(group)"
        >
          {{ w.groups[group] }}
        </button>
        <ul v-if="hasChildren(group) && draft.group.value === group">
          <li v-for="section in GROUPS[group]" :key="section">
            <button
              type="button"
              :data-section="section"
              :aria-current="draft.section.value === section ? 'page' : undefined"
              @click="draft.open(section)"
            >
              {{ w.sections[section] }}
            </button>
          </li>
        </ul>
      </li>
    </ul>
  </nav>
</template>
