<script setup lang="ts">
/**
 * Der Bereich Whiteboards der Seitenleiste (whiteboards/02, Spec Entscheidung 11; Clickdummy
 * `sidebar`): unter der Kopfzeile der Speicherbereich, darunter „Alle Whiteboards“ als Weg
 * zur Übersicht und der Abschnitt Gruppen. Bis whiteboards/04 steht dort nur „Ohne Gruppe“
 * (Umsetzung, Entscheidung 4): Beide Einträge wählen die Ansicht der Übersicht (whiteboards/03).
 * Gruppenbaum, Anheftungen, Suche und Anlegen folgen in whiteboards/04, 05 und 08.
 */
import { computed, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import type { SideListGroup } from '../../frame/sidebar-lists'
import { useViewStore } from '../../stores/view'
import { useWhiteboardLibraryStore } from '../../stores/whiteboard-library'
import { useWhiteboardOverviewStore } from '../../stores/whiteboard-overview'
import { OVERVIEW_VIEWS, type OverviewView } from '../../whiteboards/overview-filter'
import SidebarPlaceList from '../frame/SidebarPlaceList.vue'
import WhiteboardScopeSwitch from './WhiteboardScopeSwitch.vue'

const t = useMessages()
const view = useViewStore()
const actions = useSidebarActions()

const overview = useWhiteboardOverviewStore()
const list = useTemplateRef('list')

const library = useWhiteboardLibraryStore()

/** Aktuell ist die Ansicht nur, solange die Übersicht und kein Board offen ist (Clickdummy `sidebar`). */
const shows = (key: OverviewView): boolean => view.page === 'whiteboards' && !library.opened && overview.view === key

const groups = computed<SideListGroup[]>(() => [
  { key: 'library', rows: [{ key: 'all', icon: 'cards', title: t.value.whiteboards.all, current: shows('all') }] },
  {
    key: 'groups',
    heading: t.value.whiteboards.groups,
    rows: [{ key: 'ungrouped', icon: 'folder', title: t.value.whiteboards.ungrouped, current: shows('ungrouped') }]
  }
])

const isView = (key: string): key is OverviewView => (OVERVIEW_VIEWS as readonly string[]).includes(key)

function open(key: string): void {
  if (!isView(key)) return
  overview.show(key)
  void actions.whiteboards()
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
      @open="open"
    />
  </div>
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
