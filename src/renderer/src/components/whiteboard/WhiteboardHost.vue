<script setup lang="ts">
/**
 * Das eingeschaltete Whiteboard mit seinen Dialogen (app-whiteboards/05). Die Dialoge stehen neben der Fläche, nicht in
 * ihr: Sonst zeichneten Klicks in einem Dialog auf dem Whiteboard.
 */
import { computed, useTemplateRef } from 'vue'
import { useWhiteboardFiles } from '../../composables/use-whiteboard-files'
import { BLANK_PAGE, useWhiteboardStore } from '../../stores/whiteboard'
import { useViewStore } from '../../stores/view'
import { pageKey } from '../../whiteboard/page'
import WhiteboardSaveDialog from './WhiteboardSaveDialog.vue'
import WhiteboardSurface from './WhiteboardSurface.vue'

const store = useWhiteboardStore()
const view = useViewStore()
const surface = useTemplateRef('surface')
const page = computed(() => (store.blank ? BLANK_PAGE : pageKey(view.view, view.frontTab?.workspaceId)))
const files = useWhiteboardFiles(
  () => page.value,
  () => surface.value?.commitNote()
)
const { storage, problem, naming } = files

async function close(): Promise<void> {
  if (await files.confirmLeave()) store.close()
}
</script>

<template>
  <WhiteboardSurface ref="surface" :page="page" :storage="storage" @save="files.save()" @close="close" />
  <WhiteboardSaveDialog v-if="naming" :problem="problem" @save="files.saveNamed" @close="files.cancelNaming()" />
</template>
