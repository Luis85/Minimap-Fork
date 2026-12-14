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
 */
import { computed, nextTick, onScopeDispose, ref, useTemplateRef, watch } from 'vue'
import { appMenuKeys } from '../../../../shared/app-menu-commands'
import { ariaKeys } from '../../../../shared/command-keys'
import { ribbonAreas, type RibbonArea } from '../../../../shared/ribbon-areas'
import { api } from '../../app/api'
import { appShortcut as shortcut } from '../../app/shortcut'
import { useMessages } from '../../composables/use-i18n'
import { useRibbonCounts } from '../../composables/use-ribbon-counts'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { areaOfPage, followedArea, rovingTarget } from '../../frame/ribbon'
import { badgeText } from '../../frame/ribbon-counts'
import { isFullscreen } from '../../frame/workspace-view'
import { useDocumentFocusStore } from '../../stores/document-focus'
import { useDrawerStore } from '../../stores/drawer'
import { useSidebarStore } from '../../stores/sidebar'
import { useViewStore } from '../../stores/view'
import AppIcon from '../ui/AppIcon.vue'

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

/**
 * Je Bereich Name, Symbol, Zähler und, wo es eins gibt, sein Kürzel (Entscheidung 16: nur
 * Dateien, Sessions, Feature Backlog). Das Wort des Zählers steht ausgeklappt unter dem
 * Namen und immer im Namen des Knopfs; eingeklappt trägt das Symbol nur die Zahl
 * (Entscheidung 13, app-rahmen/69).
 */
const items = computed(() =>
  ribbonAreas.map(({ id, command }) => {
    const name = t.value.sidebar.ribbon.areas[id]
    const keys = appMenuKeys(api.host.id, command)
    const count = counts.value[id]
    const badge = badges.value[id]
    return {
      id,
      name,
      label: count?.spoken ? `${name}, ${count.text}` : name,
      count,
      badge: badge ? badgeText(badge) : undefined,
      icon: ICONS[id],
      title: keys ? shortcut.titled(name, command) : name,
      keys: keys ? ariaKeys(keys) : undefined
    }
  })
)

const current = computed(() => sidebar.areaOf(props.environmentPath))
/** Im schmalen Fenster immer eingeklappt; gemerkt bleibt, was im breiten gilt. */
const expanded = computed(() => sidebar.ribbonExpanded && !drawer.narrow)
const onSettings = computed(() => mainView.page === 'settings')
const toggleLabel = computed(() => (expanded.value ? t.value.sidebar.ribbon.collapse : t.value.sidebar.ribbon.expand))

/** Der Knopf mit dem Fokus; ohne Fokus im Ribbon trägt der gewählte Bereich den Tabstopp. */
const focused = ref<number>()
const tabStop = computed(() => focused.value ?? ribbonAreas.findIndex(({ id }) => id === current.value))
const buttons = (): HTMLButtonElement[] => [...(nav.value?.querySelectorAll('button') ?? [])]

function onKey(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const all = buttons()
  const at = all.indexOf(event.target as HTMLButtonElement)
  const target = at < 0 ? undefined : rovingTarget(event.key, at, all.length)
  if (target === undefined) return
  event.preventDefault()
  all[target]?.focus()
}

// Schließt die über das Ribbon geöffnete Schublade, kehrt der Fokus zum gewählten Bereich zurück.
onScopeDispose(
  drawer.handleRibbonFocus(() => buttons()[ribbonAreas.findIndex(({ id }) => id === current.value)]?.focus())
)

function onFocusOut(event: FocusEvent): void {
  if (!nav.value?.contains(event.relatedTarget as Node | null)) focused.value = undefined
}

/** Ein Bereich: Der Fokus bleibt im Ribbon, auch wenn die Seite ihre Überschrift fokussieren will (Clickdummy). */
async function pick(area: RibbonArea, index: number): Promise<void> {
  const inRibbon = !!nav.value?.contains(document.activeElement)
  await props.choose(area)
  await nextTick()
  if (inRibbon) buttons()[index]?.focus()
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
    ref="nav"
    class="ribbon"
    :class="{ open: expanded }"
    :aria-label="t.sidebar.ribbon.label"
    @keydown="onKey"
    @focusout="onFocusOut"
  >
    <ul>
      <li v-for="(item, index) in items" :key="item.id">
        <button
          :id="`ribbon-${item.id}`"
          type="button"
          class="ribbon-item"
          :aria-label="item.label"
          :title="item.title"
          :aria-keyshortcuts="item.keys"
          :aria-current="current === item.id ? 'true' : undefined"
          :tabindex="tabStop === index ? 0 : -1"
          @focus="focused = index"
          @click="pick(item.id, index)"
        >
          <AppIcon :name="item.icon" />
          <span v-if="expanded" class="text">
            <span class="label truncate">{{ item.name }}</span>
            <span
              v-if="item.count"
              class="word truncate"
              :class="item.count.tone && ['status-word', `status-${item.count.tone}`]"
              >{{ item.count.text }}</span
            >
          </span>
          <!-- Die Zahl auf der Ecke ist für Vorleser still: Das Wort steht im Namen des Knopfs. -->
          <span v-else-if="item.badge" class="badge" aria-hidden="true">{{ item.badge }}</span>
        </button>
      </li>
    </ul>
    <ul class="ribbon-end">
      <li>
        <button
          id="ribbon-settings"
          type="button"
          class="ribbon-item"
          :aria-label="t.sidebar.ribbon.settings"
          :title="t.sidebar.ribbon.settings"
          :aria-current="onSettings ? 'page' : undefined"
          :tabindex="tabStop === items.length ? 0 : -1"
          @focus="focused = items.length"
          @click="actions.settings()"
        >
          <AppIcon name="settings" />
          <span v-if="expanded" class="label truncate">{{ t.sidebar.ribbon.settings }}</span>
        </button>
      </li>
      <li v-if="!drawer.narrow">
        <button
          id="ribbon-toggle"
          type="button"
          class="ribbon-item"
          :aria-label="toggleLabel"
          :title="toggleLabel"
          :aria-expanded="expanded"
          :tabindex="tabStop === items.length + 1 ? 0 : -1"
          @focus="focused = items.length + 1"
          @click="sidebar.setRibbonExpanded(!expanded)"
        >
          <AppIcon :name="expanded ? 'left' : 'right'" />
          <span v-if="expanded" class="label truncate">{{ toggleLabel }}</span>
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
/* Eingeklappt 44 px (Entscheidung 5), ausgeklappt mit Beschriftung (Clickdummy: 176 px). */
.ribbon {
  grid-area: ribbon;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 44px;
  min-height: 0;
  padding: 8px 5px;
  overflow: hidden;
  background: var(--sidebar);
  border-right: 1px solid var(--line);
}

.ribbon.open {
  width: 176px;
}

ul {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ribbon-end {
  margin-top: auto;
  padding-top: 8px;
}

.ribbon-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 36px;
  padding: 0 8px;
  color: var(--muted);
  background: none;
  border: 0;
  border-radius: var(--radius-m);
  font: inherit;
  font-size: var(--text-m);
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}

/* Eingeklappt steht das Symbol mittig; ausgeklappt sind alle Zeilen gleich hoch. */
.ribbon:not(.open) .ribbon-item {
  justify-content: center;
  padding: 0;
}

.ribbon-item:hover {
  color: var(--text);
  background: var(--hover);
}

.ribbon-item[aria-current] {
  color: var(--text);
  background: var(--selected);
}

.ribbon-item:focus-visible {
  outline-offset: -2px;
}

.ribbon-item .ui-icon {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
}

.label {
  flex: 1;
  min-width: 0;
}

/* Ausgeklappt Name und Zähler übereinander; die Zeile bleibt 36 px hoch (Clickdummy `.rtext`). */
.text {
  display: grid;
  flex: 1;
  min-width: 0;
  line-height: 1.25;
}

.word {
  color: var(--hidden);
  font-size: var(--text-s);
}

.word.status-word {
  color: var(--status-color);
}

/*
 * Eingeklappt liegt die Zahl auf der oberen rechten Ecke des Symbols und verbreitert die
 * Leiste nicht (Entscheidung 5): absolut im Knopf, der Hintergrund des Knopfs als Rand.
 */
.badge {
  position: absolute;
  top: 2px;
  left: calc(50% + 3px);
  min-width: 14px;
  padding: 0 3px;
  color: var(--amber);
  background: var(--sidebar);
  border-radius: var(--radius-round);
  font-size: var(--text-s);
  font-weight: 700;
  line-height: 14px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.ribbon-item:hover .badge {
  background: var(--hover);
}

.ribbon-item[aria-current] .badge {
  background: var(--selected);
}

@media (forced-colors: active) {
  .ribbon-item[aria-current] {
    outline: 2px solid Highlight;
    outline-offset: -2px;
  }
}
</style>
