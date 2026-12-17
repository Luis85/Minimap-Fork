<script setup lang="ts">
/**
 * Der Bereich Whiteboards der Seitenleiste (whiteboards/02, Spec Entscheidung 11; Clickdummy
 * `sidebar`): unter der Kopfzeile der Speicherbereich, darunter „Alle Whiteboards“ als Weg
 * zur Übersicht, auch aus einem offenen Board (whiteboard-canvas/07), und der Abschnitt Gruppen. Gruppenbaum, Anheftungen, Suche und Anlegen
 * folgen in whiteboards/03, 04, 05 und 08.
 */
import { computed, useTemplateRef } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import type { SideListRow } from '../../frame/sidebar-lists'
import { useViewStore } from '../../stores/view'
import { useWhiteboardEditorStore } from '../../stores/whiteboard-editor'
import { useWhiteboardLibraryStore } from '../../stores/whiteboard-library'
import SidebarPlaceList from '../frame/SidebarPlaceList.vue'
import WhiteboardScopeSwitch from './WhiteboardScopeSwitch.vue'

const t = useMessages()
const view = useViewStore()
const actions = useSidebarActions()
const editor = useWhiteboardEditorStore()
const library = useWhiteboardLibraryStore()
const list = useTemplateRef('list')

const rows = computed<SideListRow[]>(() => [
  { key: 'all', icon: 'cards', title: t.value.whiteboards.all, current: view.page === 'whiteboards' && !library.opened }
])

/** „Alle Whiteboards“ führt auch aus einem offenen Board zur Übersicht, nachdem es geschrieben oder verworfen ist. */
async function open(key: string): Promise<void> {
  if (key !== 'all' || !(await editor.leave())) return
  library.close()
  await actions.whiteboards()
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
      :rows="rows"
      :label="t.whiteboards.title"
      :empty="t.whiteboards.empty"
      @open="(key) => void open(key)"
    />
    <h3 class="side-section">{{ t.whiteboards.groups }}</h3>
    <p class="side-empty">{{ t.whiteboards.noGroups }}</p>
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

/* Wie die anderen leeren Listen der Seitenleiste: ein Wort auf der Linie bei 16 px. */
.side-empty {
  margin: 0;
  padding: 6px 16px;
  color: var(--muted);
  font-size: var(--text-m);
}
</style>
