<script setup lang="ts">
/**
 * Der Bereich Whiteboards der Seitenleiste (whiteboards/02, Spec Entscheidung 11; Clickdummy
 * `sidebar`): unter der Kopfzeile der Speicherbereich, darunter „Alle Whiteboards“ als Weg
 * zur Übersicht und der Abschnitt Gruppen mit dem Gruppenbaum und „Ohne Gruppe“ (whiteboards/04,
 * Entscheidungen 6, 13 und 14): Der Name wählt die Ansicht der Übersicht (whiteboards/03), nur
 * der Pfeil klappt einen Zweig; das Plus an „Gruppen“ legt eine Gruppe an, das Kontextmenü einer
 * Gruppe eine Untergruppe oder öffnet „Gruppe bearbeiten“ (Umbenennen, Verschieben, Auflösen).
 * Aus einem offenen Board führen die Einträge zurück, nachdem es geschrieben oder verworfen ist
 * (whiteboard-canvas/07). Zwischen beiden stehen die angehefteten Boards der Ansicht, die die
 * Übersicht zeigt, in derselben Reihenfolge wie dort (whiteboards/05); ein Eintrag öffnet sein
 * Board. Boards im Baum, Suche und Anlegen folgen in whiteboards/08.
 */
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { menuEntries } from '../../../../shared/commands'
import { whiteboardGroupCommands } from '../../../../shared/whiteboard-group-commands'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { useWhiteboardGroups } from '../../composables/use-whiteboard-groups'
import { useWhiteboardPriority } from '../../composables/use-whiteboard-priority'
import type { SideListGroup } from '../../frame/sidebar-lists'
import { toMenuItems } from '../../menus/menu-items'
import { useViewStore } from '../../stores/view'
import { useWhiteboardEditorStore } from '../../stores/whiteboard-editor'
import { useWhiteboardLibraryStore } from '../../stores/whiteboard-library'
import { useWhiteboardOverviewStore } from '../../stores/whiteboard-overview'
import { useWhiteboardScopeStore } from '../../stores/whiteboard-scope'
import { useWhiteboardTemplatesStore } from '../../stores/whiteboard-templates'
import { groupRows, viewOfKey } from '../../whiteboards/group-rows'
import { shownView, type OverviewView } from '../../whiteboards/overview-filter'
import SidebarPlaceList from '../frame/SidebarPlaceList.vue'
import ContextMenu from '../ui/ContextMenu.vue'
import WhiteboardGroupDialog from './WhiteboardGroupDialog.vue'
import WhiteboardScopeSwitch from './WhiteboardScopeSwitch.vue'

/** Die Zeile der Vorlagen (whiteboard-vorlagen/01); keine Ansicht der Boards. */
const TEMPLATES_KEY = 'templates'

const t = useMessages()
const view = useViewStore()
const actions = useSidebarActions()

const overview = useWhiteboardOverviewStore()
const list = useTemplateRef('list')

const scope = useWhiteboardScopeStore()
const library = useWhiteboardLibraryStore()
const editor = useWhiteboardEditorStore()
const templates = useWhiteboardTemplatesStore()

/** Ohne die Übersicht lädt die Seitenleiste die Bibliothek selbst, damit der Gruppenbaum da ist. */
watch(
  () => scope.scope,
  (next) => {
    if (library.library?.scope !== next) void library.load(next)
  },
  { immediate: true }
)

const current = computed(() => (library.library?.scope === scope.scope ? library.library : undefined))
const priority = useWhiteboardPriority()

/** Vorsilbe der Zeilen angehefteter Boards; dahinter die ID des Boards. */
const PIN_KEY = 'pin:'

/** Aktuell ist die Ansicht nur, solange die Übersicht und kein Board offen ist (Clickdummy `sidebar`). */
const currentView = computed<OverviewView | undefined>(() =>
  view.page === 'whiteboards' && !library.opened && !templates.shown
    ? shownView(overview.view, current.value?.groups ?? [])
    : undefined
)

const groups = computed<SideListGroup[]>(() => {
  const words = t.value.whiteboards
  return [
    {
      key: 'library',
      rows: [
        { key: 'all', icon: 'cards', title: words.all, current: currentView.value === 'all' },
        {
          key: TEMPLATES_KEY,
          icon: 'layers',
          title: t.value.whiteboardTemplates.title,
          current: view.page === 'whiteboards' && !library.opened && templates.shown
        }
      ]
    },
    {
      key: 'pinned',
      heading: words.priority.pinned,
      empty: words.priority.noPins,
      rows: priority.pinnedBoards.value.map((board) => ({
        key: `${PIN_KEY}${board.id}`,
        icon: 'canvas' as const,
        title: board.name,
        current: library.opened?.scope === scope.scope && library.opened.path === board.path
      }))
    },
    {
      key: 'groups',
      heading: words.groups,
      action: { label: words.grouping.newGroup },
      rows: groupRows(
        {
          groups: current.value?.groups ?? [],
          boards: current.value?.boards ?? [],
          collapsed: overview.collapsed,
          current: currentView.value
        },
        { ungrouped: words.ungrouped, ...words.grouping }
      )
    }
  ]
})

async function show(next: OverviewView): Promise<void> {
  if (!(await editor.leave())) return
  library.close()
  templates.hide()
  overview.show(next)
  await actions.whiteboards()
}

/** Öffnet ein angeheftetes Board im Editor; die Ansicht der Übersicht bleibt. */
async function openBoard(id: string): Promise<void> {
  const board = priority.pinnedBoards.value.find((pinned) => pinned.id === id)
  if (!board) return
  const already = library.opened?.scope === scope.scope && library.opened.path === board.path
  if (!already && !(await editor.leave())) return
  overview.remember(board.id)
  library.open({ scope: scope.scope, path: board.path, name: board.name })
  await actions.whiteboards()
}

async function open(key: string): Promise<void> {
  if (key === TEMPLATES_KEY) {
    if (!(await editor.leave())) return
    library.close()
    templates.show()
    await actions.whiteboards()
    return
  }
  if (key.startsWith(PIN_KEY)) return openBoard(key.slice(PIN_KEY.length))
  const next = viewOfKey(key)
  if (next !== undefined) await show(next)
}

const grouping = useWhiteboardGroups(show)

interface Menu {
  id: string
  name: string
  opener: HTMLElement
  x: number
  y: number
}
const menu = shallowRef<Menu>()

/** Nur eine Gruppe hat ein Menü; „Alle Whiteboards“ und „Ohne Gruppe“ nicht. */
function showMenu(key: string, opener: HTMLElement): void {
  const id = viewOfKey(key)
  const group = id === undefined ? undefined : grouping.tree.value.group(id)
  if (!group) return
  const box = opener.getBoundingClientRect()
  menu.value = { id: group.id, name: group.name, opener, x: box.left, y: box.bottom }
}

function closeMenu(restoreFocus: boolean): void {
  const opener = menu.value?.opener
  menu.value = undefined
  if (restoreFocus && opener?.isConnected) opener.focus()
}

const menuItems = computed(() => {
  const id = menu.value?.id
  if (id === undefined) return []
  return toMenuItems(menuEntries(whiteboardGroupCommands, t.value, undefined, api.host.id), {
    'whiteboard-group-subgroup': () => grouping.askCreate(id),
    'whiteboard-group-edit': () => grouping.askEdit(id)
  })
})

function toggle(key: string): void {
  const id = viewOfKey(key)
  if (id !== undefined) overview.toggle(id)
}

defineExpose({ focusList: () => list.value?.focusList() })
</script>

<template>
  <div class="scope">
    <WhiteboardScopeSwitch />
  </div>
  <div class="contents">
    <SidebarPlaceList
      ref="list"
      :groups="groups"
      :label="t.whiteboards.title"
      :empty="t.whiteboards.empty"
      @open="(key) => void open(key)"
      @toggle="toggle"
      @menu="showMenu"
      @action="() => grouping.askCreate()"
    />
  </div>
  <ContextMenu
    v-if="menu"
    :items="menuItems"
    :x="menu.x"
    :y="menu.y"
    :label="t.whiteboards.grouping.actions(menu.name)"
    @close="closeMenu"
  />
  <WhiteboardGroupDialog
    v-if="grouping.request.value"
    :request="grouping.request.value"
    :choices="grouping.choices.value"
    :busy="grouping.busy.value"
    :error="grouping.error.value"
    @close="grouping.cancel"
    @save="(name, target) => void grouping.submit(name, target)"
    @dissolve="() => void grouping.dissolve()"
  />
</template>

<style scoped>
.scope {
  padding: 0 16px 8px;
}

.contents {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
</style>
