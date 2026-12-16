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
import type { RibbonArea } from '../../../../shared/ribbon-areas'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useRibbonCounts } from '../../composables/use-ribbon-counts'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { areaOfPage, followedArea } from '../../frame/ribbon'
import { currentIndex, ribbonGroups } from '../../frame/ribbon-entries'
import { isFullscreen } from '../../frame/workspace-view'
import { useDocumentFocusStore } from '../../stores/document-focus'
import { focusNextEntry } from '../../menus/roving-focus'
import { useDrawerStore } from '../../stores/drawer'
import { useSidebarStore } from '../../stores/sidebar'
import { useViewStore } from '../../stores/view'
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

const current = computed(() => sidebar.areaOf(props.environmentPath))
/** Im schmalen Fenster immer eingeklappt; gemerkt bleibt, was im breiten gilt. */
const expanded = computed(() => sidebar.ribbonExpanded && !drawer.narrow)

/** Der Knopf mit dem Fokus; ohne Fokus im Ribbon trägt der gewählte Bereich den Tabstopp. */
const focused = ref<number>()
const buttons = (): HTMLButtonElement[] => [...(nav.value?.querySelectorAll('button') ?? [])]

/** Die beiden Listen des Ribbons (`frame/ribbon-entries.ts`): Bereiche oben, Einstellungen und Ein-/Ausklappen unten. */
const groups = computed(() =>
  ribbonGroups(
    t.value.sidebar.ribbon,
    {
      host: api.host,
      current: current.value,
      onSettings: mainView.page === 'settings',
      expanded: expanded.value,
      narrow: drawer.narrow,
      counts: counts.value,
      badges: badges.value,
      focused: focused.value
    },
    { pick, settings: () => actions.settings(), setExpanded: (open) => sidebar.setRibbonExpanded(open) }
  )
)

function onKey(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  // Im Ribbon laufen die Pfeile reihum.
  focusNextEntry(event, buttons(), event.target as HTMLElement, true)
}

// Schließt die über das Ribbon geöffnete Schublade, kehrt der Fokus zum gewählten Bereich zurück.
onScopeDispose(drawer.handleRibbonFocus(() => buttons()[currentIndex(current.value)]?.focus()))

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
    id="environment-ribbon"
    ref="nav"
    class="ribbon"
    :class="{ open: expanded }"
    :aria-label="t.sidebar.ribbon.label"
    @keydown="onKey"
    @focusout="onFocusOut"
  >
    <ul v-for="group in groups" :key="group.key" :class="group.key">
      <li v-for="entry in group.entries" :key="entry.id">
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
          :tabindex="entry.tabindex"
          @focus="focused = entry.index"
          @click="entry.run()"
        />
      </li>
    </ul>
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

.ribbon-end {
  margin-top: auto;
  padding-top: 8px;
}
</style>
