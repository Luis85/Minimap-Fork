<script setup lang="ts">
/**
 * „Alle Tabs“ rechts in der Leiste (app-rahmen/99, Plan Entscheidung 11, Clickdummy `prototype/tabs/TabLeiste.vue`,
 * gebaut wie `WorkspaceSwitcher.vue`): Der Knopf öffnet eine Liste mit Suchfeld, der Fokus steht darin. Jede Zeile
 * nennt Titel und „braucht dich“ als Wort, der vordere Tab ist ausgezeichnet. ↑/↓ wandern im Kreis, Enter bringt den
 * Tab nach vorn und schließt die Liste, Esc schließt sie und gibt den Fokus an den Knopf zurück, ein Klick daneben
 * schließt sie auch. Die Suche: `frame/tab-list.ts`.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useDomEvent } from '../../composables/use-dom-event'
import { currentLocale, useMessages } from '../../composables/use-i18n'
import { useOverlay } from '../../composables/use-overlay'
import { cycleHit, tabHits } from '../../frame/tab-list'
import AppIcon from '../ui/AppIcon.vue'
import TabStatus from './TabStatus.vue'

/** Eine Zeile: der Tab mit Titel, Name für Vorleser und „braucht dich“. */
interface ListRow {
  id: number
  kind: 'workspace' | 'loose' | 'kept'
  title: string
  label: string
  needs: number
  front: boolean
}

const props = defineProps<{ rows: readonly ListRow[] }>()
/** `keyboard`: mit Enter gewählt; dann bekommt der Tab in der Leiste den Fokus. */
const emit = defineEmits<{ show: [id: number, keyboard: boolean] }>()

const t = useMessages()
const open = ref(false)
const query = ref('')
const hit = ref(0)
const place = ref({ top: 0, right: 0 })
const button = useTemplateRef('button')
const panel = useTemplateRef('panel')
const search = useTemplateRef('search')
useOverlay('picker', () => open.value)

const hits = computed(() => tabHits(props.rows, query.value, currentLocale()))
const optionId = (id: number): string => `all-tabs-${id}`
const active = computed(() => hits.value[hit.value])

async function show(): Promise<void> {
  const box = button.value?.getBoundingClientRect()
  place.value = { top: (box?.bottom ?? 0) + 2, right: Math.max(4, window.innerWidth - (box?.right ?? 0)) }
  query.value = ''
  open.value = true
  await nextTick()
  hit.value = Math.max(
    0,
    hits.value.findIndex(({ front }) => front)
  )
  search.value?.focus({ preventScroll: true })
}

function close(returnFocus: boolean): void {
  open.value = false
  if (returnFocus) button.value?.focus()
}

function choose(row: ListRow | undefined, keyboard: boolean): void {
  if (!row) return
  close(false)
  emit('show', row.id, keyboard)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') close(true)
  else if (event.key === 'ArrowDown' || event.key === 'ArrowUp')
    hit.value = cycleHit(hit.value, event.key === 'ArrowDown' ? 1 : -1, hits.value.length)
  else if (event.key === 'Enter') choose(active.value, true)
  else return
  event.preventDefault()
  event.stopPropagation()
}

function outside(event: PointerEvent): void {
  const target = event.target as Node
  if (open.value && !panel.value?.contains(target) && !button.value?.contains(target)) close(false)
}

useDomEvent('window', 'pointerdown', outside, { capture: true })
watch(query, () => (hit.value = 0))
</script>

<template>
  <button
    ref="button"
    type="button"
    class="tab-all"
    aria-haspopup="dialog"
    :aria-expanded="open"
    :aria-label="t.tabs.allTabs"
    :title="t.tabs.allTabs"
    @click="open ? close(false) : show()"
  >
    <AppIcon name="down" />
  </button>
  <Teleport to="body">
    <div
      v-if="open"
      ref="panel"
      class="tab-all-list"
      role="dialog"
      :aria-label="t.tabs.allTabs"
      :style="{ top: `${place.top}px`, right: `${place.right}px` }"
      @keydown="onKeydown"
    >
      <input
        ref="search"
        v-model="query"
        type="search"
        autocomplete="off"
        :aria-label="t.tabs.search"
        :placeholder="t.tabs.search"
        aria-controls="all-tabs-results"
        :aria-activedescendant="active ? optionId(active.id) : undefined"
      />
      <ul id="all-tabs-results" role="listbox" :aria-label="t.tabs.allTabs">
        <li
          v-for="(row, index) in hits"
          :id="optionId(row.id)"
          :key="row.id"
          role="option"
          :aria-selected="index === hit"
          :aria-current="row.front || undefined"
          :aria-label="row.label"
          :class="{ hit: index === hit, current: row.front }"
          @click="choose(row, false)"
        >
          <AppIcon v-if="row.kind === 'workspace'" name="split" />
          <span class="tab-all-title truncate" :class="{ loose: row.kind === 'loose' }">{{ row.title }}</span>
          <TabStatus v-if="row.needs" :count="row.needs" />
        </li>
        <li v-if="!hits.length" class="tab-all-empty" role="presentation">{{ t.tabs.noHits }}</li>
      </ul>
    </div>
  </Teleport>
</template>

<style scoped>
.tab-all {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--muted);
}

.tab-all:hover,
.tab-all[aria-expanded='true'] {
  background: var(--hover);
  color: var(--text);
}

.tab-all:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.tab-all svg {
  width: 14px;
  height: 14px;
}

/* Wie die Bibliothek der Workspaces (`workspace-switcher.css`). */
.tab-all-list {
  position: fixed;
  z-index: 55;
  box-sizing: border-box;
  width: min(340px, calc(100vw - 16px));
  padding: 6px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  background: var(--sidebar);
  color: var(--text);
  -webkit-app-region: no-drag;
}

.tab-all-list input {
  box-sizing: border-box;
  width: 100%;
  margin-bottom: 6px;
}

.tab-all-list ul {
  max-height: min(360px, calc(100dvh - 120px));
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.tab-all-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 30px;
  padding: 0 8px;
  border-radius: var(--radius-s);
  font-size: var(--text-m);
}

.tab-all-list li svg {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--muted);
}

.tab-all-title {
  flex: 1;
  min-width: 0;
}

.tab-all-title.loose {
  font-style: italic;
}

.tab-all-list li.hit {
  background: var(--selected);
}

.tab-all-list li.current .tab-all-title {
  font-weight: 600;
}

.tab-all-empty {
  color: var(--muted);
}
</style>
