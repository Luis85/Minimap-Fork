<script setup lang="ts">
/**
 * Das eingeschaltete Whiteboard mit seinen Dialogen (app-whiteboards/05). Die Dialoge stehen neben der Fläche, nicht in
 * ihr: Sonst zeichneten Klicks in einem Dialog auf dem Whiteboard.
 */
import { useTemplateRef } from 'vue'
import { useWhiteboardFiles } from '../../composables/use-whiteboard-files'
import { useWhiteboardPage } from '../../composables/use-whiteboard-page'
import { useWhiteboardStore } from '../../stores/whiteboard'
import WhiteboardOpenDialog from './WhiteboardOpenDialog.vue'
import WhiteboardSaveDialog from './WhiteboardSaveDialog.vue'
import WhiteboardSurface from './WhiteboardSurface.vue'

const store = useWhiteboardStore()
const surface = useTemplateRef('surface')
const page = useWhiteboardPage()
const { key } = page
const files = useWhiteboardFiles(page, () => surface.value?.commitNote())
const { storage, problem, naming, listed } = files

async function close(): Promise<void> {
  if (await files.confirmLeave()) store.close()
}
</script>

<template>
  <WhiteboardSurface
    ref="surface"
    :page="key"
    :storage="storage"
    @open="files.openList()"
    @save="files.save()"
    @close="close"
  />
  <WhiteboardSaveDialog v-if="naming" :problem="problem" @save="files.saveNamed" @close="files.cancelNaming()" />
  <WhiteboardOpenDialog v-if="listed" :files="listed" @open="files.openFile" @close="files.closeList()" />
</template>
