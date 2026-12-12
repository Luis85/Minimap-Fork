<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch
} from 'vue'
import { entryName, isHtmlFile, type FilePreview } from '../../../../shared/explorer'
import type { PaneId } from '../../../../shared/pane'
import { previewSlots } from '../../frame/pane-slots'
import { useSettingsStore } from '../../stores/settings'
import { readerStyle } from '../../preview/reader-style'
import { useMessages } from '../../composables/use-i18n'
import { visibleName } from '../../terminal/mention'
import type { CanvasMode } from '../../canvas/notice'
import { createEditorSession } from '../../composables/use-editor-session'
import type { Notice } from '../../composables/use-edit-model'
import { handlesEscape, leaveKind } from '../../preview/escape'
import {
  canvasBannerKey,
  clampSelection,
  isCanvasUsable,
  isMarkdownName,
  isOwnUpdate,
  isTruncated,
  savesOnRequest,
  shownText,
  showsCanvas,
  showsModeSwitch
} from '../../preview/file-view'
import { headingFor } from '../../preview/document-link'
import { jumpScroll, type CaretSpot } from '../../preview/line-target'
import ContextMenu from '../ui/ContextMenu.vue'
import { useExternalChanges } from '../../composables/use-markdown-changes'
import { useMarkdownMode } from '../../composables/use-markdown-mode'
import { useRenderedPreview } from '../../composables/use-rendered-preview'
import { htmlModeOf } from '../../preview/html-mode'
import { useEditingStore } from '../../stores/editing'
import { useDocumentFocusStore } from '../../stores/document-focus'
import { useViewHistoryStore } from '../../stores/view-history'
import { useViewStore } from '../../stores/view'
import { useMarkdownDraft } from '../../composables/use-markdown-draft'
import DocumentConflict from './DocumentConflict.vue'
import DraftNotice from './DraftNotice.vue'
import FilePreviewNotices from './FilePreviewNotices.vue'
import FilePreviewBar from './FilePreviewBar.vue'
import { toLf } from '../../../../shared/text-shape'
import type { ComparisonBase } from '../../composables/use-comparison-base'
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
const isMarkdown = isMarkdownName(name)
const isCanvas = name.toLowerCase().endsWith('.canvas')
const isHtml = isHtmlFile(name)

const preview = shallowRef<FilePreview>()
const firstVersion = shallowRef<ComparisonBase>()
/** Bei Markdown und HTML: der Quelltext statt der Darstellung. */
const showSource = ref(false)
/** Das Öffnen im Standardprogramm: läuft es noch, und warum es nicht ging. */
const { opening, failure: openFailure, label: openLabel, open: openExternally } = useExternalOpen()

/** Der Text im Editor und was beim Speichern und bei Änderungen von außen gilt. */
const session = createEditorSession({
  path: props.path,
  name: label,
  save: (request) => edits.savePreview(request),
  confirmOverwrite: () => edits.askOverwrite(label),
  show(shown) {
    preview.value = shown
    openFailure.value = ''
  },
  autoSave: () => edits.autoSave
})
const { model, guard, saveNow } = session
const external = useExternalChanges(model)
// Eine Canvas schreibt nur die Canvas-Ansicht, nie der Texteditor: sonst schrieben zwei in dieselbe Datei.
const editable = computed(() => !isCanvas && model.editing.value)
const dirty = model.dirty
const diskHash = computed(() => (model.notice.value || model.saving.value ? null : (model.base.value?.hash ?? null)))
const content = useTemplateRef('content')

// Große Markdown-Dateien liest FilePreviewContent abschnittsweise, nie als ganzen Auftrag.
const paged = computed(() => preview.value?.kind === 'text' && preview.value.markdownMode)
const text = computed(() => (paged.value ? undefined : shownText(editable.value, model.draft.value, preview.value)))
const mode = ref(settings.values.markdownMode)
const asMarkdown = computed((): boolean => isMarkdown && (mode.value !== 'source' || !!paged.value))
const markdownSource = computed((): boolean => isMarkdown && mode.value !== 'read' && !paged.value)
/** Bei HTML: Rahmen, „zu groß“ oder Quelltext; sonst `undefined`. */
const htmlMode = computed(() => (isHtml ? htmlModeOf(preview.value, showSource.value) : undefined))
/** Die Adresse des Rahmens, solange er zu sehen ist. */
const frameUrl = computed(() => (htmlMode.value?.show === 'frame' ? htmlMode.value.url : undefined))
const htmlTooLarge = computed(() => htmlMode.value?.show === 'too-large')
/** Der Text ist zu sehen (als Code oder Markdown), nicht der Rahmen oder „zu groß“. */
const showsText = computed(() => htmlMode.value === undefined || htmlMode.value.show === 'source')

/** Wie die Canvas-Ansicht ihre Datei sieht; ohne brauchbaren Stand zeigt die Vorschau den Quelltext. */
const canvasMode = ref<CanvasMode>('loading')
const canvasUsable = computed(() => isCanvasUsable(canvasMode.value))
/** Die Canvas steht an Stelle von Text und Bild. */
const showCanvas = computed(() => showsCanvas(isCanvas, showSource.value, canvasMode.value))
const canvasBanner = computed(() => {
  const key = canvasBannerKey(isCanvas, showSource.value, canvasMode.value)
  return key ? t.value.files.canvas[key] : undefined
})
const modeSwitch = computed(() =>
  showsModeSwitch({
    rendersText: isMarkdown || isHtml,
    hasText: text.value !== undefined,
    isCanvas,
    canvasUsable: canvasUsable.value
  })
)

const noticeText = computed(() => {
  const texts: Record<Notice, string> = t.value.files.editing.notice
  return model.notice.value ? texts[model.notice.value] : ''
})

// Wird es eingeschaltet, während es Änderungen gibt, speichert es auch diese.
watch(
  () => edits.autoSave,
  (on) => session.autoSaveChanged(on)
)

/** Der Hauptprozess meldet jeden neuen Stand der Datei. */
function received(update: FilePreview): void {
  if (isMarkdown && !firstVersion.value && update.kind === 'text' && !update.truncated && !update.markdownMode)
    firstVersion.value = { path: props.path, revision: update.hash, text: toLf(update.text) }
  const field = content.value?.area
  const caret =
    field && document.activeElement === field ? { start: field.selectionStart, end: field.selectionEnd } : undefined
  model.accept(update)
  // Auch wenn der Editor den Stand nicht übernimmt: Bis hier war nichts zu sehen.
  if (!preview.value) preview.value = update
  openFailure.value = ''
  // Lädt der Editor nach, rückt die Schreibmarke so wenig wie möglich.
  if (caret) {
    void nextTick(() => {
      const area = content.value?.area
      const { start, end } = clampSelection(caret, area?.value.length ?? 0)
      area?.setSelectionRange(start, end)
    })
  }
}

const body = useTemplateRef<HTMLElement>('body')
const readerPresentation = computed(() =>
  asMarkdown.value
    ? { style: readerStyle(settings.values.markdownReader), 'data-reader-theme': settings.values.markdownReader.theme }
    : {}
)
const navigation = useTemplateRef('navigation')
const conflict = useTemplateRef('conflict')
/** Ein Sprung zur Zeile, der auf dieses Feld wartet (terminal/60). */
const jump = computed(() => mainView.jumpOf(props.pane))

/** Rollt die Vorschau so, dass die Marke im oberen Drittel steht; gemessen wird hier, gerechnet in `jumpScroll`. */
function scrollToCaret(spot: CaretSpot): void {
  const field = content.value?.area?.getBoundingClientRect()
  const view = body.value
  if (!field || !view) return
  const frame = view.getBoundingClientRect()
  const scroll = jumpScroll(spot, field, {
    top: frame.top,
    left: frame.left,
    scrollTop: view.scrollTop,
    scrollLeft: view.scrollLeft,
    width: view.clientWidth,
    height: view.clientHeight
  })
  view.scrollTop = scroll.top
  view.scrollLeft = scroll.left
}

/**
 * Springt zur Zeile, sobald die Vorschau dieser Datei steht, und nur einmal:
 * Danach bewegt sich die Schreibmarke frei, und ein Neuladen springt nicht
 * zurück. Ohne Editor (Leseansicht, Bild, Canvas, nur zum Lesen) verfällt das
 * Ziel still.
 */
function showHeading(root: HTMLElement, fragment: string, withinDocument = false) {
  const heading = headingFor(root, fragment)
  if (heading) {
    if (withinDocument) useViewHistoryStore().jump()
    navigation.value?.reveal(heading)
    heading.scrollIntoView({ block: 'start' })
  } else openFailure.value = t.value.files.markdown.missingHeading
}

async function jumpToLine(): Promise<void> {
  const target = jump.value
  if (target?.path !== props.path || !preview.value) return
  if (target.heading && isMarkdown && !asMarkdown.value) mode.value = 'read'
  if (target.endLine !== undefined && isMarkdown && !markdownSource.value) mode.value = 'source'
  if (target.endLine !== undefined && isHtml) showSource.value = true
  await nextTick()
  if (target.heading && asMarkdown.value && pending.value) return
  if (jump.value !== target) return
  mainView.takeJump(props.pane, target)
  if (target.heading && body.value) {
    return showHeading(body.value, target.heading, target.withinDocument)
  }
  const spot = content.value?.place(target)
  if (spot) scrollToCaret(spot)
}

// Bei HTML erst mit dem Quelltext: Erst dann gibt es Code einzufärben.
const {
  html: renderedHtml,
  pending,
  blocks,
  renderedSource
} = useRenderedPreview(
  text,
  asMarkdown,
  name,
  'file',
  computed(() => showsText.value && (!isMarkdown || asMarkdown.value))
)
const readerBody = computed(() => content.value?.splitReader ?? body.value)
const taskSource = computed(() => (asMarkdown.value && renderedHtml.value ? renderedSource.value : undefined))
const { switchTo, fromReader, menu } = useMarkdownMode({
  mode,
  enabled: () => isMarkdown && modeSwitch.value && !paged.value,
  active: () => props.active,
  blocks,
  reveal: (target) => navigation.value?.reveal(target),
  body,
  place: (target) => content.value?.place(target),
  cursor: () => content.value?.cursor()
})
watch([jump, preview, pending], () => void jumpToLine(), { immediate: true })

// Der Rahmen zeigt die ganze Datei, „zu groß“ sagt selbst warum.
const truncated = computed(() => showsText.value && !paged.value && isTruncated(preview.value))

function openFile(): void {
  void openExternally(props.path)
}

/** Zurück zur Übersicht oder, in der geteilten Ansicht, dieses Feld schließen. Eine Canvas mit ungeschriebenen Änderungen fragt im Store (`registerLeaveGuard`). */
function leave(how: 'back' | 'close' = leaveKind(props.split)): void {
  if (how === 'close') emit('close')
  else emit('back')
}

function onKeydown(event: KeyboardEvent): void {
  // Liegt ein Overlay über dieser Ansicht, gehört Esc ihm (`useWindowKey`). Esc
  // schließt nie ein Feld (app-rahmen/41): Es führt zurück zum Raster.
  if (!handlesEscape(event, props.active)) return
  // Ein vergrößertes Feld stellt zuerst die Anordnung wieder her (app-rahmen/42).
  if (documentFocus.exit() || mainView.restore()) {
    event.preventDefault()
    return
  }
  // Sonst schlösse dieses Esc eine Rückfrage, die dabei erst aufgeht.
  event.preventDefault()
  leave('back')
}

// Rückte ihr Feld an einen anderen Platz, gelten ihre Änderungen weiter.
const held = edits.take(props.path)
if (held) model.restore(held)
const backup = isMarkdown ? useMarkdownDraft(props.path, session, preview) : undefined

let unsubscribe: (() => void) | undefined
let unsubscribeSave: (() => void) | undefined
useWindowKey(onKeydown)
onMounted(() => {
  edits.register(props.pane, guard)
  unsubscribe = api.preview.onUpdate((update) => {
    // Kann noch zur vorigen Datei gehören oder zu einem anderen Feld.
    if (!isOwnUpdate(update, { pane: props.pane, path: props.path })) return
    received(update.preview)
  })
  // Nur das aktive Feld reagiert auf Cmd+S.
  unsubscribeSave = followCommands({
    save: () => {
      if (!conflict.value?.open && savesOnRequest(props.active, editable.value)) void saveNow()
    }
  })
  previewSlots.claim(props.pane, guard)
  api.preview.show({ slot: props.pane, path: props.path })
})
// Vor der nächsten Vorschau, sonst beendete diese deren Beobachtung.
onBeforeUnmount(() => {
  unsubscribe?.()
  unsubscribeSave?.()
  session.dispose()
  edits.unregister(props.pane, guard)
  // Hat eine neue Ansicht desselben Feldes den Slot schon genommen, bleibt ihr Wächter (`pane-slots.ts`).
  if (previewSlots.release(props.pane, guard)) api.preview.show({ slot: props.pane })
})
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
