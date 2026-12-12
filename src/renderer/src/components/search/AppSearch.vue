<script setup lang="ts">
/**
 * Die Suche der App (suche/02, Plan `.scratch/suche/specs/app-suche.md`): ein
 * Overlay über allem, Eingabe oben, Treffer in Gruppen, Filter-Reiter im Fuß.
 * Rahmen, Eingabezeile, Zeile und Fuß wie die Dateisuche (`FileSearch.vue`).
 * Was sie findet, liefern die Quellen (`use-search-sources.ts`).
 */
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useAppSearch } from '../../composables/use-app-search'
import { activeHitId, appSearchKey } from '../../search/app-search-keys'
import { cycleTab, type SearchGroup, type SearchHit, type SearchTab } from '../../search/app-search'
import { useEnvironmentStore } from '../../stores/environment'
import ModalDialog from '../ui/ModalDialog.vue'
import AppIcon from '../ui/AppIcon.vue'
import SearchHitRow from './SearchHitRow.vue'
import FileGlyph from '../explorer/FileGlyph.vue'

const props = defineProps<{ tab: SearchTab }>()
const emit = defineEmits<{ close: [] }>()

const t = useMessages()
const environments = useEnvironmentStore()
const search = useAppSearch(props.tab)
const { input, highlighted } = search
const field = useTemplateRef('field')
const list = useTemplateRef('list')

const placeholder = computed(() => {
  const folder = environments.environment?.name
  return folder ? t.value.search.placeholder(folder) : t.value.search.placeholderStart
})
const activeDescendant = computed(() => activeHitId(search.hits.value.length, highlighted.value))
/** Der Platz jedes Treffers in der Liste über alle Gruppen. */
const indexOf = computed(() => new Map(search.hits.value.map((hit, index) => [hit, index])))
const at = (hit: SearchHit): number => indexOf.value.get(hit) ?? -1
/** Der Name einer Gruppe; eine Gruppe je Datei (Reiter „Text“) hat stattdessen ihren Kopf. */
const groupName = (group: SearchGroup): string =>
  group.id.startsWith('in-') ? '' : t.value.search.groups[group.id as keyof typeof t.value.search.groups]

// Die Markierung bleibt im Blick, auch nach neuer Eingabe.
watch(activeDescendant, (id) => id && list.value?.querySelector(`#${id}`)?.scrollIntoView({ block: 'nearest' }), {
  flush: 'post'
})

function keydown(event: KeyboardEvent): void {
  const { action, swallowed } = appSearchKey(
    {
      key: event.key,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
      isComposing: event.isComposing,
      repeat: event.repeat,
      inField: event.target === field.value
    },
    api.host.id
  )
  if (!swallowed) return
  event.preventDefault()
  // Esc schließt nur die Suche, nicht auch, was darunter liegt.
  event.stopPropagation()
  if (action === 'close') emit('close')
  else if (action === 'next') search.move(1)
  else if (action === 'previous') search.move(-1)
  else if (action === 'next-tab' || action === 'previous-tab') {
    search.chooseTab(cycleTab(search.tabs.value, search.tab.value, action === 'next-tab' ? 1 : -1))
  } else if (action) void search.open(search.hits.value[highlighted.value], action === 'open' ? 'here' : 'beside')
}

function picked(hit: SearchHit, event: MouseEvent): void {
  void search.open(hit, (api.host.id === 'darwin' ? event.metaKey : event.ctrlKey) ? 'beside' : 'here')
}

// Der Fokus bleibt im Feld, auch bei einem Klick auf Treffer, Reiter oder den Rand.
function pressed(event: MouseEvent): void {
  if (event.target !== field.value) event.preventDefault()
}

/** Ein Klick neben das Fenster trifft den Dialog selbst. */
function clicked(event: MouseEvent): void {
  if (event.target === event.currentTarget) emit('close')
}

onMounted(() => field.value?.focus())
</script>

<template>
  <!-- `return-focus`: Beim Schließen geht der Fokus dorthin zurück, wo er vorher war. -->
  <ModalDialog
    kind="search"
    return-focus
    class="app-search"
    :aria-label="t.search.label"
    @close="emit('close')"
    @mousedown="pressed"
    @click="clicked"
    @keydown="keydown"
  >
    <div class="box">
      <div class="search-input-line">
        <AppIcon name="search" />
        <input
          ref="field"
          v-model="input"
          type="text"
          role="combobox"
          :aria-label="t.search.field"
          aria-expanded="true"
          aria-controls="app-search-hits"
          aria-autocomplete="list"
          :aria-activedescendant="activeDescendant"
          autocomplete="off"
          spellcheck="false"
          :placeholder="placeholder"
        />
        <button class="icon-button square close" type="button" :aria-label="t.search.close" @click="emit('close')">
          <AppIcon name="close" />
        </button>
      </div>
      <div class="results">
        <ul id="app-search-hits" ref="list" role="listbox" :aria-label="t.search.hits">
          <li v-for="group in search.groups.value" :key="group.id" role="presentation">
            <div :id="`app-search-group-${group.id}`" class="group-head" :class="{ file: group.head }">
              <template v-if="group.head">
                <span class="glyph">
                  <FileGlyph v-if="group.head.glyph" :name="group.head.glyph.file" />
                  <AppIcon v-else :name="group.head.icon" />
                </span>
                <bdi class="head-name">{{ group.head.parts.map(({ text }) => text).join('') }}</bdi>
                <bdi v-if="group.head.context" class="folder">{{ group.head.context }}</bdi>
              </template>
              <span v-else>{{ groupName(group) }}</span>
              <button
                v-if="group.more"
                type="button"
                class="button quiet more"
                tabindex="-1"
                @click="search.chooseTab(group.more)"
              >
                {{ t.search.more(groupName(group)) }}
              </button>
            </div>
            <ul role="group" :aria-labelledby="`app-search-group-${group.id}`">
              <li
                v-for="hit in group.hits"
                :id="`app-search-hit-${at(hit)}`"
                :key="`${hit.source}:${hit.id}`"
                role="option"
                class="hit"
                :class="{
                  highlighted: at(hit) === highlighted,
                  faded: hit.faded,
                  line: hit.line !== undefined
                }"
                :aria-selected="at(hit) === highlighted"
                :data-hit="`${hit.source}:${hit.id}`"
                @mousemove="highlighted = at(hit)"
                @click="picked(hit, $event)"
              >
                <SearchHitRow :hit="hit" />
              </li>
            </ul>
          </li>
        </ul>
      </div>
      <p v-if="search.text.value?.kind === 'failed'" class="hint failure" role="alert">
        {{ search.text.value.reason === 'missing' ? t.search.textMissing : t.search.textFailed }}
      </p>
      <p v-else-if="search.text.value?.kind === 'busy'" class="hint" role="status">{{ t.search.textBusy }}</p>
      <p v-else-if="search.text.value?.kind === 'found'" class="hint" role="status">
        {{ t.search.textFound(search.text.value.lines, search.text.value.files, search.text.value.chats) }}
      </p>
      <p v-else-if="search.noMatch.value" class="hint" role="status">
        {{ t.search.noMatch(search.query.value) }}
      </p>
      <div class="search-footer" role="tablist" :aria-label="t.search.filters">
        <button
          v-for="tab in search.tabs.value"
          :key="tab"
          type="button"
          role="tab"
          tabindex="-1"
          :aria-selected="tab === search.tab.value"
          :data-tab="tab"
          @click="search.chooseTab(tab)"
        >
          {{ t.search.tabs[tab] }}
        </button>
      </div>
    </div>
  </ModalDialog>
</template>

<style scoped>
.app-search {
  width: min(640px, calc(100vw - 22px));
  --offset-top: min(15dvh, 110px);
  max-height: calc(100dvh - var(--offset-top) - 12px);
  margin: var(--offset-top) auto auto;
  padding: 0;
  color: var(--text);
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
}

.app-search::backdrop {
  background: var(--backdrop);
}

.box {
  display: flex;
  flex-direction: column;
  max-height: inherit;
}

.search-input-line {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 13px;
  color: var(--accent);
  border-bottom: 1px solid var(--line);
}

.search-input-line:has(input:focus-visible) {
  border-bottom-color: var(--line-hover);
}

input {
  flex: 1;
  min-width: 0;
  /* Ohne den Rahmen der Felder (styles/fields.css): Die Zeile ist das Feld. */
  min-height: 0;
  padding: 7px 0;
  border-radius: 0;
  font: inherit;
  color: var(--text);
  background: transparent;
  border: 0;
  outline: none;
}

input::placeholder {
  color: var(--muted);
}

.close {
  border-radius: var(--radius-m);
}

.results {
  flex: 1;
  min-height: 0;
  max-height: min(420px, 56vh);
  padding: 5px;
  overflow: auto;
  scrollbar-width: thin;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.group-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 9px 3px;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
}

.group-head.file {
  gap: 9px;
  min-width: 0;
  color: var(--text);
  font-size: var(--text-m);
  font-weight: 400;
  white-space: nowrap;
}

.group-head.file .glyph {
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  color: var(--muted);
}

.group-head.file .head-name,
.group-head.file .folder {
  overflow: hidden;
  text-overflow: ellipsis;
}

.group-head.file .folder {
  color: var(--muted);
  font-size: var(--text-s);
}

.group-head .more {
  min-height: 0;
  margin-inline-start: auto;
  padding: 0 6px;
  font-weight: 400;
}

.hit {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 22px;
  padding: 6px 9px;
  white-space: nowrap;
  border-radius: var(--radius-m);
  cursor: pointer;
}

.hit:hover {
  background: var(--hover);
}

.hit.highlighted {
  background: var(--selected);
}

.hit.faded :deep(.name) {
  color: var(--muted);
}

.hint {
  margin: 0;
  padding: 8px 13px 10px;
  color: var(--muted);
  font-size: var(--text-s);
}

.hint.failure {
  color: var(--red);
}

.search-footer {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 8px;
  overflow-x: auto;
  border-top: 1px solid var(--line);
  scrollbar-width: none;
}

.search-footer [role='tab'] {
  flex: none;
  min-height: 28px;
  padding: 0 10px;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: var(--radius-m);
  font-size: var(--text-m);
  cursor: pointer;
}

.search-footer [role='tab']:hover,
.search-footer [role='tab'][aria-selected='true'] {
  color: var(--text);
  background: var(--hover);
}

.search-footer [role='tab'][aria-selected='true'] {
  font-weight: 600;
}

.search-footer [role='tab']:focus-visible {
  outline-offset: -2px;
}
</style>
