<script setup lang="ts">
/**
 * Die Leiste der Tabs über dem Hauptbereich (app-rahmen/92, Plan `.scratch/app-rahmen/specs/tabs.md`, aus dem
 * Clickdummy `prototype/tabs/TabLeiste.vue`): eine `tablist` mit einem Tabstopp. ←/→ wandern im Kreis, Pos1 und
 * Ende an den Rand, Enter oder Leertaste zeigen den Tab (manuell, weil ein Wechsel Felder neu aufbaut), Entf
 * schließt, Umschalt+F10 öffnet das Menü. Workspace-Tabs tragen das Symbol der Teilung, der lose Tab steht kursiv;
 * ein Doppelklick behält ihn, ein Mittelklick schließt einen Tab. Titel, Name und Tasten: `frame/tab-bar.ts`.
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { pluginRibbonAreas } from '../../../../shared/ribbon-areas'
import { currentLanguage, useMessages } from '../../composables/use-i18n'
import { useAnchoredMenu } from '../../composables/use-row-menu'
import { isUserPage } from '../../frame/pages'
import { areaName } from '../../frame/ribbon'
import { tabKey, tabKind, tabLabel, tabTitle, type TabEntry, type TabNames } from '../../frame/tab-bar'
import type { MenuItem } from '../../menus/menu-items'
import { titleOf } from '../../sessions/status'
import { useSessionsStore } from '../../stores/sessions'
import { useShellsStore } from '../../stores/shells'
import { useUserExtensionsStore } from '../../stores/user-extensions'
import { useViewStore } from '../../stores/view'
import AppIcon from '../ui/AppIcon.vue'
import ContextMenu from '../ui/ContextMenu.vue'

const t = useMessages()
const view = useViewStore()
const sessions = useSessionsStore()
const shells = useShellsStore()
const extensions = useUserExtensionsStore()
const bar = useTemplateRef('bar')

const names: TabNames = {
  session: (id) => {
    const session = sessions.sessions?.find((one) => one.id === id)
    return session && titleOf(session)
  },
  shell: (id) => (shells.byId(id) ? shells.titleOf(id) : undefined),
  page: (kind) => {
    const area = pluginRibbonAreas.find(({ page }) => page === kind)
    if (area) return areaName(t.value.sidebar.ribbon.areas, area.id as Parameters<typeof areaName>[1])
    return isUserPage(kind) ? extensions.pageTitle(kind, currentLanguage()).text : undefined
  }
}

/** Die Tabs mit Titel und Namen; `key` als Text für das Menü (`useAnchoredMenu`). */
const rows = computed(() =>
  view.tabList.map((tab: TabEntry, index, list) => {
    const title = tabTitle(tab, t.value, names)
    return {
      ...tab,
      key: String(tab.id),
      title,
      label: tabLabel(title, tabKind(tab, t.value), index, list.length, t.value)
    }
  })
)
type Row = (typeof rows.value)[number]

/* Ein Tabstopp: der zuletzt mit Pfeilen erreichte Tab, sonst der vordere. */
const focused = ref<number>()
const stop = computed(() => rows.value.find(({ id }) => id === focused.value)?.id ?? view.frontTab?.id)
watch(
  () => view.frontTab?.id,
  () => (focused.value = undefined)
)

async function focusTab(id: number | undefined): Promise<void> {
  focused.value = id
  await nextTick()
  const element = bar.value?.querySelector<HTMLElement>(`[data-tab="${id ?? stop.value}"]`)
  element?.focus()
  element?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}

/** Zeigt den Tab; mit der Tastatur bleibt der Fokus in der Leiste, Tab führt weiter in den Inhalt. */
async function show(row: Row, keepFocus = false): Promise<void> {
  await view.showTab(row.id)
  if (keepFocus) await focusTab(row.id)
}

async function close(row: Row, keepFocus = false): Promise<void> {
  const closed = await view.closeTab(row.id)
  if (keepFocus) await focusTab(closed ? view.frontTab?.id : row.id)
}

function keep(row: Row): void {
  if (row.kind === 'loose') void view.keepTab(row.id)
}

function onKeydown(event: KeyboardEvent, row: Row, index: number): void {
  const action = tabKey(event, index, rows.value.length)
  if (!action) return
  event.preventDefault()
  if (action.kind === 'focus') void focusTab(rows.value[action.index]?.id)
  else if (action.kind === 'activate') void show(row, true)
  else if (action.kind === 'close') void close(row, true)
  else openMenuBelow(row, event.currentTarget as HTMLElement)
}

/** Ein Mittelklick schließt den Tab. */
function onAuxclick(event: MouseEvent, row: Row): void {
  if (event.button !== 1) return
  event.preventDefault()
  void close(row)
}

/* Das Kontextmenü eines Tabs: „Tab behalten“ nur am losen Tab, „Tab schließen“ an jedem. */
const { menu, menuRow, showMenu, closeMenu } = useAnchoredMenu(() => rows.value.map((row) => ({ ...row, id: row.key })))
const menuItems = computed<MenuItem[]>(() => {
  const row = rows.value.find(({ key }) => key === menuRow.value?.key)
  if (!row) return []
  return [
    ...(row.kind === 'loose' ? [{ id: 'tab-keep', label: t.value.tabs.keep, run: () => keep(row) }] : []),
    { id: 'tab-close', label: t.value.tabs.close, run: () => void close(row, true) }
  ]
})
const keyboardMenu = ref(false)

function openMenuAt(event: MouseEvent, row: Row): void {
  keyboardMenu.value = false
  showMenu(row.key, event.clientX, event.clientY, event.currentTarget as HTMLElement)
}

function openMenuBelow(row: Row, element: HTMLElement): void {
  keyboardMenu.value = true
  const box = element.getBoundingClientRect()
  showMenu(row.key, box.left, box.bottom, element)
}
</script>

<template>
  <div class="tab-bar">
    <div ref="bar" class="tab-row" role="tablist" :aria-label="t.tabs.bar">
      <div
        v-for="(row, index) in rows"
        :key="row.id"
        role="tab"
        class="tab"
        :class="{ active: row.front, loose: row.kind === 'loose' }"
        :data-tab="row.id"
        :aria-selected="row.front"
        :aria-label="row.label"
        :title="row.label"
        :tabindex="row.id === stop ? 0 : -1"
        @click="show(row)"
        @auxclick="onAuxclick($event, row)"
        @mousedown.middle.prevent
        @dblclick="keep(row)"
        @contextmenu.prevent="openMenuAt($event, row)"
        @keydown="onKeydown($event, row, index)"
      >
        <AppIcon v-if="row.kind === 'workspace'" class="tab-icon" name="split" />
        <span class="tab-title">{{ row.title }}</span>
        <button
          type="button"
          class="tab-close"
          tabindex="-1"
          :aria-label="t.tabs.close"
          :title="t.tabs.close"
          @click.stop="close(row)"
          @dblclick.stop
        >
          <AppIcon name="close" />
        </button>
      </div>
    </div>
    <ContextMenu
      v-if="menu && menuRow"
      :key="menu.id"
      :items="menuItems"
      :x="menu.x"
      :y="menu.y"
      :label="t.tabs.menu(menuRow.title)"
      :focus-first="keyboardMenu"
      @close="closeMenu"
    />
  </div>
</template>

<style scoped>
.tab-bar {
  display: flex;
  flex: none;
  align-items: stretch;
  height: 32px;
  border-bottom: 1px solid var(--line);
  background: var(--sidebar);
}

.tab-row {
  display: flex;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.tab {
  position: relative;
  display: flex;
  flex: 0 1 240px;
  align-items: center;
  gap: 6px;
  min-width: 120px;
  padding: 0 4px 0 10px;
  border-right: 1px solid var(--line);
  color: var(--muted);
  font-size: 13px;
  cursor: default;
  user-select: none;
}

.tab:hover {
  background: var(--hover);
  color: var(--text);
}

.tab.active {
  background: var(--base);
  color: var(--text);
  font-weight: 600;
}

/* Die Linie oben wie am aktiven Feld (`.bar.active-half`). */
.tab.active::before {
  position: absolute;
  inset: 0 0 auto;
  height: 2px;
  background: var(--line-accent);
  content: '';
}

.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.tab.loose .tab-title {
  font-style: italic;
}

.tab-icon {
  flex: none;
  width: 14px;
  height: 14px;
}

.tab-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  color: var(--muted);
  visibility: hidden;
}

.tab.active .tab-close,
.tab:hover .tab-close {
  visibility: visible;
}

.tab-close:hover {
  background: var(--hover);
  color: var(--text);
}

.tab-close svg {
  width: 14px;
  height: 14px;
}
</style>
