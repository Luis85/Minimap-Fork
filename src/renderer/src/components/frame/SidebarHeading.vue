<script setup lang="ts">
/**
 * Die Kopfzeile eines Bereichs der Seitenleiste (app-rahmen/66, Plan
 * `.scratch/app-rahmen/specs/seitenleiste.md`, Entscheidungen 6, 12 und 17; Clickdummy
 * Variante D, `headingD`): der Name als `h2`, rechts die Aktionen des Bereichs,
 * bündig 16 px vom Rand wie der Inhalt darunter. Hat der Bereich eine Übersicht, ist der
 * Name ein leiser Knopf zu ihr, mit `aria-current`, solange sie steht, und dem Pfeil
 * zurück davor, solange ein Eintrag offen ist (`frame/sidebar-heading.ts`). Die
 * Aktionen je Bereich wie `AREA_ACTIONS` im Clickdummy; „Alle zuklappen“ in Sessions und
 * das Plus im Studio meldet die Kopfzeile, weil Baum und Menü der Seitenleiste gehören.
 * Über der Gliederung der Seite Einstellungen (`area="settings"`, app-rahmen/75) steht nur
 * der Name als Text, ohne Aktionen.
 */
import { computed, useTemplateRef } from 'vue'
import { appShortcut as shortcut } from '../../app/shortcut'
import {
  headingActionAttrs,
  headingLink,
  headingLinkAttrs,
  searchToggle,
  type HeadingAction,
  type HeadingArea
} from '../../frame/sidebar-heading'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions, type OverviewArea } from '../../composables/use-sidebar-actions'
import { useNewWhiteboard } from '../../composables/use-new-whiteboard'
import { useWhiteboardNavigation } from '../../composables/use-whiteboard-navigation'
import { useWhiteboardSideSearchStore } from '../../stores/whiteboard-side-search'
import { useDrawerStore } from '../../stores/drawer'
import { useViewStore } from '../../stores/view'
import { useWorkspaceLibraryStore } from '../../stores/workspace-library'
import { useWorkspaceSwitcherStore, workspaceSwitcherId } from '../../stores/workspace-switcher'
import AppIcon from '../ui/AppIcon.vue'
import SessionFilterMenu from '../sessions/SessionFilterMenu.vue'

/**
 * Ein Ribbon-Bereich, der Abschnitt Sessions im Workspace (`sessions`) oder die Gliederung
 * der Seite Einstellungen (`settings`, app-rahmen/75): Name als Text, keine Aktionen.
 */
const props = defineProps<{
  area: HeadingArea | 'settings'
  /** Das Menü, das das Plus öffnet (Studio): ob es offen ist und seine Id. */
  menu?: { open: boolean; id: string } | undefined
}>()
const emit = defineEmits<{ collapse: []; 'add-prototype': [opener: HTMLElement]; 'add-workspace': [] }>()

const t = useMessages()
const mainView = useViewStore()
const drawer = useDrawerStore()
const actions = useSidebarActions()
const newWhiteboard = useNewWhiteboard()
const boards = useWhiteboardNavigation()
const boardSearch = useWhiteboardSideSearchStore()
const switcher = useWorkspaceSwitcherStore()
const library = useWorkspaceLibraryStore()

/**
 * Im Workspace steht neben dem Namen der aktive Workspace als leiser Text mit Chevron (früher in
 * der Statusleiste). Er öffnet den Umschalter mit allen Workspaces und trägt dessen Anker
 * (`data-workspace-side`, `use-workspace-switcher.ts`); ohne Anordnung „Aktuelle Anordnung“.
 */
const trigger = useTemplateRef<HTMLElement>('trigger')
/** Aufgeklappt nur, solange der Umschalter an genau diesem Auslöser hängt, nicht am Plus oder an einem Feld. */
const triggerExpanded = computed(() => switcher.open && !!trigger.value && switcher.anchor?.origin === trigger.value)
const activeWorkspace = computed(() => {
  if (props.area !== 'workspace') return undefined
  return library.activeName ?? t.value.workspace.current
})

/** „Filtern“ in Sessions: Knopf mit eigenem Menü (`SessionFilterMenu.vue`, app-rahmen/72). */
type HeadingSlot = HeadingAction | { key: 'filter' }
const filter: HeadingSlot = { key: 'filter' }

const collapse = (): HeadingAction => ({
  key: 'collapse',
  icon: 'collapseAll',
  label: t.value.sidebar.collapseAll,
  run: () => emit('collapse')
})
const plus = (label: string, run: HeadingAction['run'], more: Partial<HeadingAction> = {}): HeadingAction => ({
  key: 'plus',
  icon: 'plus',
  label,
  run,
  ...more
})

/**
 * Die Aktionen je Bereich, in dieser Reihenfolge; in Sessions Filtern zwischen Plus und Alle
 * zuklappen. Das Plus im Workspace öffnet den Umschalter mit Vorlagen und „Als Ansicht speichern …“.
 */
const AREA_ACTIONS: Record<HeadingArea | 'settings', () => HeadingSlot[]> = {
  // Speichert die aktuelle Anordnung unter neuem Namen als Workspace; die Liste trägt den Dialog.
  workspace: () => [
    plus(t.value.workspace.add, () => emit('add-workspace'), {
      title: t.value.workspace.addTitle,
      popup: 'dialog',
      disabled: !mainView.arrangement || !library.ready || library.pending
    })
  ],
  sessions: () => [
    plus(t.value.sidebar.nav.newSessionWithOptions, () => void actions.newSessionDialog(), {
      title: shortcut.titled(t.value.sidebar.nav.newSessionWithOptions, 'new-session-dialog')
    }),
    filter,
    collapse()
  ],
  features: () => [plus(t.value.sidebar.nav.newFeature, () => actions.newFeature())],
  inbox: () => [],
  workflows: () => [plus(t.value.workflows.newWorkflow, () => void actions.workflows(true))],
  // Suche über Boards und Gruppen (whiteboards/08), „Neues Whiteboard …“ (whiteboard-canvas/02).
  whiteboards: () => [
    searchToggle(t.value.whiteboards.sideSearch, boardSearch.open, boardSearch.toggle),
    plus(t.value.whiteboardCreate.openMore, () => void newWhiteboard(), { popup: 'dialog' })
  ],
  explorer: () => [collapse()],
  // Kein Plus, bis „Neuer Worktree“ als eigene Aktion entschieden ist (Spec, Offen).
  worktrees: () => [],
  studio: () => [plus(t.value.studio.add, (opener) => emit('add-prototype', opener), { popup: 'menu' })],
  settings: () => []
}
const buttons = computed(() => AREA_ACTIONS[props.area]())

const name = computed(() =>
  props.area === 'settings' ? t.value.sidebar.ribbon.settings : t.value.sidebar.ribbon.areas[props.area]
)
const link = computed(() => {
  const view = mainView.view
  if (props.area === 'settings') return undefined
  return headingLink(props.area, {
    kind: view.kind,
    epic: mainView.epic,
    ...(view.kind === 'workflows' && { run: view.run, definition: view.definition, create: view.create }),
    sessionOpen: mainView.newSessionShown || mainView.panes.some(({ content }) => content?.kind === 'session'),
    whiteboardItem: boards.item.value
  })
})

/** Was der Name als Knopf bindet; ohne Übersicht bleibt er Text. */
const linkAttrs = computed(() => link.value && headingLinkAttrs(link.value, t.value.sidebar.heading.backTo(name.value)))
/** Was ein Knopf rechts über sein Popup sagt (`frame/sidebar-heading.ts`). */
const popupAttrs = (action: HeadingAction) =>
  headingActionAttrs(action, {
    switcherOpen: switcher.expanded('start'),
    switcherId: workspaceSwitcherId,
    menu: props.menu
  })

/**
 * Öffnet die Übersicht. In der Schublade geht der Fokus danach in den Arbeitsbereich,
 * nicht auf den Knopf in der geschlossenen Schublade.
 */
async function openOverview(): Promise<void> {
  if (link.value?.current) return
  drawer.close({ focusWorkspace: true })
  await (props.area === 'whiteboards' ? boards.showView('all') : actions.overview(props.area as OverviewArea))
}
</script>

<template>
  <div class="sidebar-heading">
    <!-- Die Region heißt nach dem Namen im span (`sidebar-heading-name-…`), nicht nach „Zurück zu …“ des Knopfs. -->
    <h2 :id="`sidebar-heading-${area}`">
      <button v-if="linkAttrs" type="button" class="heading-link" v-bind="linkAttrs" @click="openOverview">
        <AppIcon v-if="linkAttrs.class.back" name="back" />
        <span :id="`sidebar-heading-name-${area}`">{{ name }}</span>
      </button>
      <span v-else :id="`sidebar-heading-name-${area}`" class="heading-name">{{ name }}</span>
    </h2>
    <button
      v-if="activeWorkspace"
      type="button"
      ref="trigger"
      class="workspace-trigger"
      data-workspace-side
      aria-haspopup="dialog"
      :aria-expanded="triggerExpanded"
      :aria-controls="workspaceSwitcherId"
      :aria-label="t.workspace.switchFrom(activeWorkspace)"
      :title="t.workspace.switch"
      @click="switcher.show($event.currentTarget as HTMLElement, 'start')"
    >
      <span class="workspace-current">{{ activeWorkspace }}</span>
      <AppIcon name="down" />
    </button>
    <template v-for="action in buttons" :key="action.key">
      <SessionFilterMenu v-if="action.key === 'filter'" />
      <button
        v-else
        type="button"
        class="icon-button square"
        :data-action="action.key"
        :aria-label="action.label"
        :title="action.title ?? action.label"
        :disabled="action.disabled"
        :aria-pressed="action.pressed"
        v-bind="popupAttrs(action)"
        @click="action.run($event.currentTarget as HTMLElement)"
      >
        <AppIcon :name="action.icon" />
      </button>
    </template>
  </div>
</template>

<style scoped>
.sidebar-heading {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 2px;
  height: 36px;
  margin-bottom: 4px;
  padding: 0 8px 0 16px;
}

h2 {
  display: flex;
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--text-s);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Leise wie `.back-link` (buttons.css): Der Text bleibt bei 16 px, Fläche bei Hover, Fokusring. */
.heading-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 28px;
  margin-left: -8px;
  padding: 0 8px;
  color: inherit;
  background: none;
  border: 0;
  border-radius: var(--radius-s);
  font: inherit;
  cursor: pointer;
}

.heading-link span,
.heading-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.heading-link :deep(.ui-icon) {
  flex: none;
  width: 14px;
  height: 14px;
}

.heading-link:hover {
  color: var(--text);
  background: var(--hover);
}

.heading-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.heading-link[aria-current] {
  cursor: default;
}

.heading-link[aria-current]:hover {
  color: inherit;
  background: none;
}

/*
 * Der aktive Workspace neben dem Namen: Text mit Chevron, kein Knopf im Aussehen. Er rückt
 * nach dem Namen ein und kürzt sich zuerst; nur Text und Chevron werden beim Überfahren hell.
 */
.workspace-trigger {
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  gap: 2px;
  min-width: 0;
  margin-right: auto;
  margin-left: 8px;
  padding: 0;
  color: var(--text);
  background: none;
  border: 0;
  font: inherit;
  font-size: var(--text-s);
  font-weight: 500;
  cursor: pointer;
}

/* Der Name „Workspace“ bleibt ganz, der aktive Workspace steht dicht daneben und kürzt sich zuerst. */
.sidebar-heading:has(.workspace-trigger) h2 {
  flex: none;
}

.workspace-current {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workspace-trigger :deep(.ui-icon) {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--muted);
}

.workspace-trigger:hover :deep(.ui-icon),
.workspace-trigger[aria-expanded='true'] :deep(.ui-icon) {
  color: var(--text);
}

.workspace-trigger:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--radius-s);
}

/* Die Aktionen rechts: leise Symbolknöpfe wie „Alle zuklappen“ bisher. */
.icon-button {
  border-radius: var(--radius-m);
}

.icon-button:focus-visible {
  outline-offset: -2px;
}
</style>
