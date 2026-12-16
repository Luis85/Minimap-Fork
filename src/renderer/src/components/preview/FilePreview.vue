<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, useTemplateRef } from 'vue'
import { entryName } from '../../../../shared/explorer'
import type { PaneId } from '../../../../shared/pane'
import { previewSlots } from '../../frame/pane-slots'
import { useSettingsStore } from '../../stores/settings'
import { useMessages } from '../../composables/use-i18n'
import { visibleName } from '../../terminal/mention'
import { isMarkdownName, savesOnRequest } from '../../preview/file-view'
import ContextMenu from '../ui/ContextMenu.vue'
import { useExternalChanges } from '../../composables/use-markdown-changes'
import { useFileViews } from '../../composables/use-file-views'
import { useMarkdownMode } from '../../composables/use-markdown-mode'
import { usePreviewFeed } from '../../composables/use-preview-feed'
import { usePreviewJump } from '../../composables/use-preview-jump'
import { useViewLeave } from '../../composables/use-view-leave'
import { useEditingStore } from '../../stores/editing'
import { useDocumentFocusStore } from '../../stores/document-focus'
import { useViewHistoryStore } from '../../stores/view-history'
import { useViewStore } from '../../stores/view'
import { useMarkdownDraft } from '../../composables/use-markdown-draft'
import DocumentConflict from './DocumentConflict.vue'
import DraftNotice from './DraftNotice.vue'
import FilePreviewNotices from './FilePreviewNotices.vue'
import FilePreviewBar from './FilePreviewBar.vue'
import DocumentActions from './DocumentActions.vue'
import TaskProgress from './TaskProgress.vue'
import DocumentLayout from './DocumentLayout.vue'
import FilePreviewContent from './FilePreviewContent.vue'
import { api } from '../../app/api'
import { useExternalOpen } from '../../composables/use-external-open'
import { useWindowKey } from '../../composables/use-window-key'
import { followCommands } from '../../menus/window-commands'

/**
 * Eine Datei der Umgebung. Text, den die Vorschau ganz lesen kann, ist selbst der
 * Editor; alles andere ist nur zum Lesen. Für jede Datei entsteht die Ansicht
 * neu. Der Inhalt ist nicht vertrauenswürdig.
 */
// Erst beim Öffnen einer Canvas: vue-flow gehört nicht in den Start.
const CanvasView = defineAsyncComponent(() => import('../canvas/CanvasView.vue'))
// Erst bei einer HTML-Datei: Rahmen und Leiste gehören nicht in den Start.
const HtmlView = defineAsyncComponent(() => import('./HtmlView.vue'))

const props = withDefaults(
  defineProps<{
    path: string
    /** In welchem Feld des Hauptbereichs die Datei steht: seine ID, auch der Slot der Vorschau. */
    pane: PaneId
    /** Der Hauptbereich ist geteilt: Die Kopfzeile bekommt ein ✕. */
    split?: boolean
    /** Nur das aktive Feld reagiert auf die Tastatur. */
    active?: boolean
    /** Raster ist bereits in der gemeinsamen Kopfzeile erreichbar. */
    sharedToolbar?: boolean
  }>(),
  { split: false, active: true }
)
const emit = defineEmits<{ back: []; close: [] }>()

const t = useMessages()
const settings = useSettingsStore()
const mainView = useViewStore()
const documentFocus = useDocumentFocusStore()
const edits = useEditingStore()
const name = entryName(props.path)
const label = visibleName(name)
const pathLabel = visibleName(props.path)
/** Das Öffnen im Standardprogramm: läuft es noch, und warum es nicht ging. */
const { opening, failure: openFailure, label: openLabel, open: openExternally } = useExternalOpen()
const content = useTemplateRef('content')
const conflict = useTemplateRef('conflict')
const body = useTemplateRef<HTMLElement>('body')
const navigation = useTemplateRef('navigation')
/** Der Text im Editor und was beim Speichern und bei Änderungen von außen gilt. */
const feed = usePreviewFeed(
  {
    path: props.path,
    pane: props.pane,
    name: label,
    isMarkdown: isMarkdownName(name),
    area: () => content.value?.area,
    focused: () => document.activeElement,
    canSave: () => !conflict.value?.open && savesOnRequest(props.active, editable.value)
  },
  {
    edits,
    slots: previewSlots,
    preview: api.preview,
    followSave: (save) => followCommands({ save }),
    clearFailure: () => (openFailure.value = '')
  }
)
const { preview, firstVersion, session, diskHash, reload } = feed
const { model } = session
const views = useFileViews({
  name,
  preview: () => preview.value,
  editing: () => model.editing.value,
  draft: () => model.draft.value,
  mode: settings.values.markdownMode,
  notice: () => model.notice.value,
  reader: () => settings.values.markdownReader
})
const { isMarkdown, isCanvas, showSource, mode, canvasMode, editable, paged, text, asMarkdown, markdownSource } = views
const { frameUrl, htmlTooLarge, showCanvas, canvasBanner, modeSwitch, truncated, noticeText } = views
const { readerPresentation, renderedHtml, pending, blocks, renderedSource, taskSource } = views
const external = useExternalChanges(model)
const dirty = model.dirty

const readerBody = computed(() => content.value?.splitReader ?? body.value)
const { switchTo, fromReader, menu } = useMarkdownMode({
  path: props.path,
  mode,
  enabled: () => isMarkdown && modeSwitch.value && !paged.value,
  active: () => props.active,
  blocks,
  reveal: (target) => navigation.value?.reveal(target),
  body,
  place: (target) => content.value?.place(target),
  cursor: () => content.value?.cursor()
})
usePreviewJump(
  views,
  {
    path: props.path,
    jump: () => mainView.jumpOf(props.pane),
    preview: () => preview.value,
    pending: () => pending.value,
    content: () => content.value,
    body: () => body.value,
    reveal: (heading) => navigation.value?.reveal(heading)
  },
  {
    take: (target) => mainView.takeJump(props.pane, target),
    remember: () => useViewHistoryStore().jump(),
    missingHeading: () => (openFailure.value = t.value.files.markdown.missingHeading)
  }
)

function openFile(): void {
  void openExternally(props.path)
}

const { leave, keydown } = useViewLeave(
  { active: () => props.active, split: () => props.split },
  {
    back: () => emit('back'),
    close: () => emit('close'),
    exitFocus: () => documentFocus.exit(),
    restore: () => mainView.restore()
  }
)
const backup = isMarkdown ? useMarkdownDraft(props.path, session, preview) : undefined
useWindowKey(keydown)
onMounted(feed.start)
onBeforeUnmount(feed.stop)
</script>

<template>
  <div class="file-preview">
    <FilePreviewBar
      v-model:show-source="showSource"
      :mode="mode"
      @update:mode="switchTo"
      :path="path"
      :pane="pane"
      :name="name"
      :label="label"
      :path-label="pathLabel"
      :dirty="dirty"
      :markdown="isMarkdown"
      :saving="model.saving.value"
      :editable="editable"
      :mode-switch="modeSwitch"
      :split="split"
      :active="active"
      :shared-toolbar="sharedToolbar"
      @leave="leave"
      @reload="reload"
    >
      <template #document-actions>
        <DocumentActions
          :opening="firstVersion"
          :disk-hash="diskHash"
          :as-markdown="asMarkdown"
          :mode-switch="modeSwitch"
          :deferred="paged === 'deferred'"
          :editable="editable"
          :text="text"
          :path="path"
          :navigation="navigation"
          @restore="session.input"
        />
      </template>
    </FilePreviewBar>
    <p v-if="model.historyFailed.value" class="notice-banner" role="alert">{{ t.files.history.saveFailed }}</p>
    <DraftNotice v-if="backup" :backup="backup" />
    <FilePreviewNotices
      :truncated="truncated"
      :opening="opening"
      :open-label="openLabel"
      :open-failure="openFailure"
      :notice-text="noticeText"
      :failure="model.failure.value"
      :canvas-banner="canvasBanner"
      @open="openFile"
      @reload="session.reloadFromDisk"
      @keep="session.keepMine"
    />
    <DocumentConflict v-if="isMarkdown" ref="conflict" :model="model" :pane="pane" />
    <TaskProgress
      :body="readerBody"
      :source="taskSource"
      :session="session"
      :blocks="blocks"
      :edit="content?.changeTask"
    />
    <DocumentLayout
      :active="active"
      ref="navigation"
      :change="isMarkdown ? external : undefined"
      @acknowledge="external = undefined"
      :blocks="blocks"
      :source="renderedSource"
      :path="path"
      @source="switchTo('source', $event)"
      :body="readerBody"
      :html="asMarkdown ? renderedHtml : undefined"
    >
      <div
        ref="body"
        class="body"
        @dblclick="fromReader"
        @contextmenu="fromReader"
        v-bind="readerPresentation"
        :class="{ 'markdown-split': markdownSource && asMarkdown, 'has-canvas': showCanvas, 'has-frame': frameUrl }"
        tabindex="0"
        :aria-label="t.files.preview.content"
      >
        <!-- Bleibt auch hinter dem Quelltext stehen, damit eine wieder gültige Datei sich zeigt. -->
        <CanvasView
          v-if="isCanvas"
          v-show="showCanvas"
          :path="path"
          :pane="pane"
          :active="active"
          @mode="canvasMode = $event"
          @close="leave()"
        />
        <HtmlView
          v-if="frameUrl"
          :url="frameUrl"
          :title="t.files.preview.frameTitle(label)"
          :pane="pane"
          :path="path"
        />
        <FilePreviewContent
          v-else-if="!showCanvas"
          ref="content"
          :preview="preview"
          :label="label"
          :text="text"
          :context="{ profile: 'file', path, editable, pane }"
          :as-markdown="asMarkdown"
          :markdown-source="markdownSource"
          :blocks="blocks"
          :html="renderedHtml"
          :pending="pending"
          :html-too-large="htmlTooLarge"
          :opening="opening"
          @open="openFile"
          @input="session.input"
        />
      </div>
    </DocumentLayout>
    <Teleport v-if="menu" to="body"
      ><ContextMenu
        :items="menu.items"
        :label="t.files.markdown.editBlock"
        :x="menu.x"
        :y="menu.y"
        @close="menu = undefined"
    /></Teleport>
  </div>
</template>

<style scoped src="./file-preview.css"></style>
