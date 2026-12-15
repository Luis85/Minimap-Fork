<script setup lang="ts">
/**
 * Der Bereich Workspace der Seitenleiste (app-rahmen/70, Clickdummy Variante D,
 * `workspaceList`): je Feld der Anordnung eine Zeile, auch wenn sie gerade hinter
 * dem Raster oder einem Board behalten ist. Eine Session mit Titel und Statuswort in
 * seiner Farbe, eine Datei mit ihrem Namen. Klick oder Enter macht das Feld aktiv
 * und zeigt die Anordnung (`useSidebarActions().activatePane`).
 */
import { computed, useTemplateRef } from 'vue'
import { worktreeName } from '../../../../shared/git/worktrees'
import type { PaneId } from '../../../../shared/pane'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { paneRows } from '../../frame/sidebar-lists'
import { titleOf } from '../../sessions/status'
import { useSessionsStore } from '../../stores/sessions'
import { useShellsStore } from '../../stores/shells'
import { useViewStore } from '../../stores/view'
import { shellStateWord } from '../../terminal/shell-facts'
import SidebarPlaceList from './SidebarPlaceList.vue'

const t = useMessages()
const view = useViewStore()
const sessions = useSessionsStore()
const shells = useShellsStore()
const actions = useSidebarActions()
const list = useTemplateRef('list')

const rows = computed(() =>
  paneRows(
    view.arrangementPanes,
    {
      session: (id) => {
        const session = sessions.sessions?.find((candidate) => candidate.id === id)
        return { title: titleOf(session), status: session?.status }
      },
      shell: (id) => ({
        title: shells.titleOf(id),
        status: shellStateWord(shells.byId(id) ?? { state: 'ended' }, t.value.environment.shell)
      }),
      worktree: (path) => t.value.workflow.board.inWorktreeLabel(worktreeName(path))
    },
    { status: t.value.status.session, empty: t.value.environment.pane.empty }
  )
)

defineExpose({ focusList: () => list.value?.focusList() })
</script>

<template>
  <SidebarPlaceList
    ref="list"
    :rows="rows"
    :label="t.sidebar.lists.panes"
    :empty="t.sidebar.lists.noPanes"
    @open="void actions.activatePane($event as PaneId)"
  />
</template>
