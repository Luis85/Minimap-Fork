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
import { computed } from 'vue'
import type { RibbonArea } from '../../../../shared/ribbon-areas'
import { appShortcut as shortcut } from '../../app/shortcut'
import { headingLink } from '../../frame/sidebar-heading'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions, type OverviewArea } from '../../composables/use-sidebar-actions'
import { useDrawerStore } from '../../stores/drawer'
import { useViewStore } from '../../stores/view'
import { useWorkspaceSwitcherStore, workspaceSwitcherId } from '../../stores/workspace-switcher'
import AppIcon from '../ui/AppIcon.vue'
import SessionFilterMenu from '../sessions/SessionFilterMenu.vue'

/** Ein Ribbon-Bereich oder die Gliederung der Seite Einstellungen (`settings`, app-rahmen/75): Name als Text, keine Aktionen. */
const props = defineProps<{
  area: RibbonArea | 'settings'
  /** Das Menü, das das Plus öffnet (Studio): ob es offen ist und seine Id. */
  menu?: { open: boolean; id: string } | undefined
}>()
const emit = defineEmits<{ collapse: []; 'add-prototype': [opener: HTMLElement] }>()

const t = useMessages()
const mainView = useViewStore()
const drawer = useDrawerStore()
const actions = useSidebarActions()
const switcher = useWorkspaceSwitcherStore()

/** Eine Aktion rechts in der Kopfzeile, als `icon-button square`. */
interface HeadingAction {
  key: 'plus' | 'collapse'
  icon: 'plus' | 'collapseAll'
  label: string
  title?: string
  run(opener: HTMLElement): void
  /** Öffnet ein Menü oder den Umschalter der Workspaces. */
  popup?: 'menu' | 'dialog'
  /** Der Umschalter der Workspaces hängt sich an dieses Plus (`use-workspace-switcher.ts`). */
  switcher?: true
}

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

/** Die Aktionen je Bereich, in dieser Reihenfolge; in Sessions Filtern zwischen Plus und Alle zuklappen. */
const AREA_ACTIONS: Record<RibbonArea | 'settings', () => HeadingSlot[]> = {
  workspace: () => [
    plus(t.value.workspace.switch, (opener) => switcher.show(opener, 'start'), { popup: 'dialog', switcher: true })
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
    sessionOpen: mainView.newSessionShown || mainView.panes.some(({ content }) => content?.kind === 'session')
  })
})

/**
 * Öffnet die Übersicht. In der Schublade geht der Fokus danach in den Arbeitsbereich,
 * nicht auf den Knopf in der geschlossenen Schublade.
 */
async function openOverview(): Promise<void> {
  if (link.value?.current) return
  drawer.close({ focusWorkspace: true })
  await actions.overview(props.area as OverviewArea)
}
</script>

<template>
  <div class="sidebar-heading">
    <!-- Die Region heißt nach dem Namen im span (`sidebar-heading-name-…`), nicht nach „Zurück zu …“ des Knopfs. -->
    <h2 :id="`sidebar-heading-${area}`">
      <button
        v-if="link"
        type="button"
        class="heading-link"
        :class="{ back: link.back }"
        :aria-current="link.current ? 'page' : undefined"
        :aria-label="link.back ? t.sidebar.heading.backTo(name) : undefined"
        :title="link.back ? t.sidebar.heading.backTo(name) : undefined"
        @click="openOverview"
      >
        <AppIcon v-if="link.back" name="back" />
        <span :id="`sidebar-heading-name-${area}`">{{ name }}</span>
      </button>
      <span v-else :id="`sidebar-heading-name-${area}`" class="heading-name">{{ name }}</span>
    </h2>
    <template v-for="action in buttons" :key="action.key">
      <SessionFilterMenu v-if="action.key === 'filter'" />
      <button
        v-else
        type="button"
        class="icon-button square"
        :data-action="action.key"
        :data-workspace-side="action.switcher"
        :aria-label="action.label"
        :title="action.title ?? action.label"
        :aria-haspopup="action.popup"
        :aria-expanded="
          action.switcher ? switcher.expanded('start') : menu && action.popup === 'menu' ? menu.open : undefined
        "
        :aria-controls="
          action.switcher ? workspaceSwitcherId : menu?.open && action.popup === 'menu' ? menu.id : undefined
        "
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

/* Die Aktionen rechts: leise Symbolknöpfe wie „Alle zuklappen“ bisher. */
.icon-button {
  border-radius: var(--radius-m);
}

.icon-button:focus-visible {
  outline-offset: -2px;
}
</style>
