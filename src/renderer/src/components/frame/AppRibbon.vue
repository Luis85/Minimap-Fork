<script setup lang="ts">
/**
 * Das Ribbon (app-rahmen/65, Plan `.scratch/app-rahmen/specs/seitenleiste.md`,
 * Entscheidungen 1, 2, 4, 5, 15 und 16; Clickdummy Variante D, `ribbon()`): die
 * Hauptnavigation links der Seitenleiste. Oben die acht Ribbon-Bereiche, unten
 * „Einstellungen“ und Ein-/Ausklappen. Eingeklappt 44 px mit mittigem Symbol,
 * ausgeklappt Symbol und Beschriftung (`ribbonExpanded`, für alle Ordner). Ein
 * Tabstopp; Pfeil hoch und runter, Pos1 und Ende bewegen den Fokus über alle Knöpfe.
 * Was ein Klick auf einen Bereich tut, führt die Umgebung aus (`use-ribbon-areas.ts`);
 * öffnet der Hauptbereich die Seite eines anderen Bereichs, folgt der gewählte hier.
 * Im schmalen Fenster (app-rahmen/68) steht es immer eingeklappt und ohne Knopf zum
 * Ausklappen neben der Schublade; die gemerkte Einstellung bleibt unberührt.
 * Die Bereiche lassen sich ziehen und über das Kontextmenü (auch Umschalt+F10)
 * verschieben, aus- und einblenden (app-rahmen/77); Einstellungen und Ausklappen nicht.
 */
import { computed, nextTick, onScopeDispose, ref, useTemplateRef, watch } from 'vue'
import { appMenuKeys } from '../../../../shared/app-menu-commands'
import { ariaKeys } from '../../../../shared/command-keys'
import type { RibbonArea } from '../../../../shared/ribbon-areas'
import { api } from '../../app/api'
import { appShortcut as shortcut } from '../../app/shortcut'
import { useMessages } from '../../composables/use-i18n'
import { useRibbonCounts } from '../../composables/use-ribbon-counts'
import { useRibbonDrag } from '../../composables/use-ribbon-drag'
import { useRibbonLayout } from '../../composables/use-ribbon-layout'
import { useRibbonMenu } from '../../composables/use-ribbon-menu'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { areaOfPage, followedArea } from '../../frame/ribbon'
import { badgeText, type AreaCount } from '../../frame/ribbon-counts'
import { isFullscreen } from '../../frame/workspace-view'
import { useDocumentFocusStore } from '../../stores/document-focus'
import { focusNextEntry } from '../../menus/roving-focus'
import { useDrawerStore } from '../../stores/drawer'
import { useSidebarStore } from '../../stores/sidebar'
import { useViewStore } from '../../stores/view'
import ContextMenu from '../ui/ContextMenu.vue'
import RibbonButton from './RibbonButton.vue'

const props = defineProps<{
  environmentPath: string
  /** Wählt einen Bereich oder klappt beim gewählten die Seitenleiste ein und aus. */
  choose: (area: RibbonArea) => Promise<void>
}>()

const t = useMessages()
const sidebar = useSidebarStore()
const mainView = useViewStore()
const documentFocus = useDocumentFocusStore()
const drawer = useDrawerStore()
const actions = useSidebarActions()
const { counts, badges } = useRibbonCounts()
const nav = useTemplateRef('nav')
const layout = useRibbonLayout()
const { visible } = layout
const { menu, items, open: openMenu, close: closeMenu } = useRibbonMenu(layout)

/** Je Bereich sein Symbol (Clickdummy `PLACE_ICON`). */
const ICONS = {
  workspace: 'split',
  sessions: 'cards',
  features: 'board',
  inbox: 'inbox',
  workflows: 'workflow',
  explorer: 'folder',
  worktrees: 'branch',
  studio: 'studio'
} as const satisfies Record<RibbonArea, string>

/** Ein Knopf des Ribbons, wie ihn RibbonButton.vue zeigt. */
interface RibbonEntry {
  /** Die Id des Knopfs. */
  id: string
  /** Nur an einem Bereich: Er lässt sich ziehen und hat Aktionen im Kontextmenü. */
  area?: RibbonArea | undefined
  icon: InstanceType<typeof RibbonButton>['$props']['icon']
  name: string
  /** Der Name für Vorleser, mit dem Wort des Zählers. */
  label: string
  title: string
  keys?: string | undefined
  current?: 'true' | 'page' | undefined
  word?: AreaCount | undefined
  badge?: string | undefined
  /** Nur am Knopf Ein-/Ausklappen: das Ribbon, das er auf- und zuklappt. Den Zustand nennt sein wechselndes Label. */
  controls?: string | undefined
  run: () => unknown
}

const current = computed(() => sidebar.areaOf(props.environmentPath))
/** Im schmalen Fenster immer eingeklappt; gemerkt bleibt, was im breiten gilt. */
const expanded = computed(() => sidebar.ribbonExpanded && !drawer.narrow)
const toggleLabel = computed(() => (expanded.value ? t.value.sidebar.ribbon.collapse : t.value.sidebar.ribbon.expand))

/**
 * Je Bereich Name, Symbol, Zähler und, wo es eins gibt, sein Kürzel (Entscheidung 16: nur
 * Dateien, Sessions, Feature Backlog). Das Wort des Zählers steht ausgeklappt unter dem
 * Namen und immer im Namen des Knopfs; eingeklappt trägt das Symbol nur die Zahl
 * (Entscheidung 13, app-rahmen/69).
 */
function areaEntry(id: RibbonArea): RibbonEntry {
  const command = `go-${id}` as const
  const name = t.value.sidebar.ribbon.areas[id]
  const keys = appMenuKeys(api.host.id, command)
  const count = counts.value[id]
  const badge = badges.value[id]
  return {
    id: `ribbon-${id}`,
    area: id,
    icon: ICONS[id],
    name,
    label: count?.spoken ? t.value.sidebar.ribbon.areaLabel(name, count.text) : name,
    title: keys ? shortcut.titled(name, command) : name,
    keys: keys ? ariaKeys(keys) : undefined,
    current: current.value === id ? 'true' : undefined,
    word: count,
    badge: badge ? badgeText(badge) : undefined,
    run: () => pick(id)
  }
}

/** Unten: Einstellungen und, außer im schmalen Fenster, Ein-/Ausklappen. */
function endEntries(): RibbonEntry[] {
  const settingsName = t.value.sidebar.ribbon.settings
  const settings: RibbonEntry = {
    id: 'ribbon-settings',
    icon: 'settings',
    name: settingsName,
    label: settingsName,
    title: settingsName,
    current: mainView.page === 'settings' ? 'page' : undefined,
    run: () => actions.settings()
  }
  if (drawer.narrow) return [settings]
  const toggle: RibbonEntry = {
    id: 'ribbon-toggle',
    icon: expanded.value ? 'left' : 'right',
    name: toggleLabel.value,
    label: toggleLabel.value,
    title: toggleLabel.value,
    controls: 'environment-ribbon',
    run: () => sidebar.setRibbonExpanded(!expanded.value)
  }
  return [settings, toggle]
}

/** Die beiden Listen des Ribbons. */
const groups = computed(() => [
  { key: 'ribbon-areas', entries: visible.value.map(areaEntry) },
  { key: 'ribbon-end', entries: endEntries() }
])

/** Die Id des Knopfs mit dem Fokus. */
const focused = ref<string>()
/**
 * Ein Tabstopp für alle Knöpfe: der mit dem Fokus, sonst der gewählte Bereich und, ist der
 * ausgeblendet, der erste Knopf.
 */
const tabStop = computed(() => {
  const ids = groups.value.flatMap(({ entries }) => entries.map(({ id }) => id))
  return [focused.value, `ribbon-${current.value}`].find((id) => id && ids.includes(id)) ?? ids[0]
})
const buttons = (): HTMLButtonElement[] => [...(nav.value?.querySelectorAll('button') ?? [])]
const buttonOf = (area: RibbonArea | undefined): HTMLButtonElement | undefined =>
  buttons().find(({ id }) => id === `ribbon-${area}`)

const { dropSlot, ...drag } = useRibbonDrag(layout, () => buttons().slice(0, visible.value.length))

/** Der Strich an der Lücke, in die der gezogene Bereich käme. */
function dropClass(area: RibbonArea | undefined, index: number): string | undefined {
  if (!area || dropSlot.value === undefined) return undefined
  if (dropSlot.value === index) return 'drop-before'
  return dropSlot.value === index + 1 && index === visible.value.length - 1 ? 'drop-after' : undefined
}

/** Der Knopf, an dem das Menü per Tastatur aufging oder unter dem Zeiger lag; dorthin kehrt der Fokus zurück. */
let menuAt = 0
function showMenu(target: EventTarget | null, x: number, y: number): void {
  const button = (target as Element | null)?.closest('button')
  menuAt = Math.max(
    0,
    buttons().findIndex((one) => one === button)
  )
  openMenu(
    visible.value.find((area) => button?.id === `ribbon-${area}`),
    x,
    y
  )
}

/** Nach dem Menü zum Bereich; ist er nun ausgeblendet, zum Knopf an seiner Stelle. */
async function onMenuClose(restoreFocus: boolean): Promise<void> {
  const area = closeMenu()
  if (!restoreFocus) return
  await nextTick()
  ;(buttonOf(area) ?? buttons()[menuAt])?.focus()
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
    event.preventDefault()
    const box = (event.target as HTMLElement).getBoundingClientRect()
    showMenu(event.target, box.left, box.bottom)
    return
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  // Im Ribbon laufen die Pfeile reihum.
  focusNextEntry(event, buttons(), event.target as HTMLElement, true)
}

// Schließt die über das Ribbon geöffnete Schublade, kehrt der Fokus zum gewählten Bereich zurück.
onScopeDispose(drawer.handleRibbonFocus(() => (buttonOf(current.value) ?? buttons()[0])?.focus()))

function onFocusOut(event: FocusEvent): void {
  if (!nav.value?.contains(event.relatedTarget as Node | null)) focused.value = undefined
}

/** Ein Bereich: Der Fokus bleibt im Ribbon, auch wenn die Seite ihre Überschrift fokussieren will (Clickdummy). */
async function pick(area: RibbonArea): Promise<void> {
  const inRibbon = !!nav.value?.contains(document.activeElement)
  await props.choose(area)
  await nextTick()
  if (inRibbon) buttonOf(area)?.focus()
}

// Öffnet der Hauptbereich die Seite eines anderen Bereichs (Gehe zu, Suche, Zurück), folgt der gewählte.
const shownArea = computed(() =>
  areaOfPage({
    kind: mainView.view.kind,
    page: mainView.page,
    workflowView: mainView.workflowView,
    fullscreen: isFullscreen(mainView)
  })
)
watch(shownArea, (shown) => {
  const next = followedArea(current.value, shown)
  if (next) sidebar.setArea(props.environmentPath, next)
})
</script>

<template>
  <!-- Im Fokusmodus verschwindet es mit der Seitenleiste; eingeklappt bleibt es. -->
  <nav
    v-show="!documentFocus.active"
    id="environment-ribbon"
    ref="nav"
    class="ribbon"
    :class="{ open: expanded }"
    :aria-label="t.sidebar.ribbon.label"
    @keydown="onKey"
    @focusout="onFocusOut"
    @contextmenu.prevent="showMenu($event.target, $event.clientX, $event.clientY)"
    @dragover="drag.over"
    @dragleave="drag.leave"
    @drop="drag.drop"
  >
    <ul v-for="group in groups" :key="group.key" :class="group.key">
      <li v-for="(entry, index) in group.entries" :key="entry.id" :class="dropClass(entry.area, index)">
        <RibbonButton
          :id="entry.id"
          :icon="entry.icon"
          :name="entry.name"
          :open="expanded"
          :word="entry.word"
          :badge="entry.badge"
          :aria-label="entry.label"
          :title="entry.title"
          :aria-keyshortcuts="entry.keys"
          :aria-current="entry.current"
          :aria-controls="entry.controls"
          :tabindex="tabStop === entry.id ? 0 : -1"
          :draggable="!!entry.area"
          @focus="focused = entry.id"
          @dragstart="entry.area && drag.start(entry.area, $event)"
          @dragend="drag.end"
          @click="entry.run()"
        />
      </li>
    </ul>
    <Teleport to="body">
      <ContextMenu
        v-if="menu"
        :items="items"
        :x="menu.x"
        :y="menu.y"
        :label="t.sidebar.ribbon.menu.label"
        @close="onMenuClose"
      />
    </Teleport>
  </nav>
</template>

<style scoped>
/* Eingeklappt 44 px (Entscheidung 5), ausgeklappt mit Beschriftung (Clickdummy: 176 px); beide Werte aus `frame/sidebar-width.ts`. */
.ribbon {
  grid-area: ribbon;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: var(--ribbon-width);
  min-height: 0;
  padding: 8px 5px;
  overflow: hidden;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
}

.ribbon.open {
  width: var(--ribbon-open-width);
}

ul {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  position: relative;
}

/* Der Strich beim Ziehen liegt in der Lücke von 2 px zwischen zwei Knöpfen. */
.drop-before::before,
.drop-after::after {
  position: absolute;
  right: 0;
  left: 0;
  height: 2px;
  background: var(--accent);
  content: '';
}

.drop-before::before {
  top: -2px;
}

.drop-after::after {
  bottom: -2px;
}

.ribbon-end {
  margin-top: auto;
  padding-top: 8px;
}
</style>
