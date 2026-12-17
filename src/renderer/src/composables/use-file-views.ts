import { computed, ref } from 'vue'
import { isHtmlFile, type FilePreview } from '../../../shared/explorer'
import type { ReaderSettings, SettingValue } from '../../../shared/settings'
import {
  canvasBannerKey,
  isCanvasUsable,
  isMarkdownName,
  isTruncated,
  shownText,
  showsCanvas,
  showsModeSwitch,
  type ViewMode
} from '../preview/file-view'
import { htmlModeOf } from '../preview/html-mode'
import { readerStyle } from '../preview/reader-style'
import type { Notice } from './use-edit-model'
import { useMessages } from './use-i18n'
import { usePaneKindView } from './use-pane-kind-view'
import { useRenderedPreview } from './use-rendered-preview'

type MarkdownMode = SettingValue<'markdownMode'>

interface FileViewInputs {
  /** Der Dateiname, nach dem sich die Art richtet. */
  name: string
  preview: () => FilePreview | undefined
  /** Der Editor nimmt Eingaben an (`model.editing`). */
  editing: () => boolean
  draft: () => string
  /** Wie Markdown sich zuerst zeigt (Einstellung `markdownMode`). */
  mode: MarkdownMode
  /** Die Frage zur Änderung von außen (`model.notice`). */
  notice: () => Notice | undefined
  /** Wie gelesenes Markdown aussieht (Einstellung `markdownReader`). */
  reader: () => ReaderSettings
}

/**
 * Wie die Vorschau eine Datei zeigt (infrastructure/24): Markdown gelesen, geteilt oder als Quelltext,
 * HTML im Rahmen, als „zu groß“ oder als Quelltext, eine Datei mit eigener Ansicht (Canvas) in ihr oder ohne
 * brauchbaren Stand als Quelltext, alles andere als Text oder Bild. Große Markdown-Dateien liest
 * die Vorschau abschnittsweise (`paged`), nie als ganzen Auftrag. Die Regeln stehen in
 * `file-view.ts` und `html-mode.ts`.
 */
export function useFileViews(inputs: FileViewInputs) {
  const t = useMessages()
  const isMarkdown = isMarkdownName(inputs.name)
  // Die eigene Ansicht (die Canvas) bringt ihre Erweiterung, solange sie läuft (`paneKinds`, erweiterungen/08).
  const ownView = usePaneKindView(inputs.name)
  const isCanvas = computed(() => ownView.value !== undefined)
  const isHtml = isHtmlFile(inputs.name)
  /** Bei Markdown und HTML: der Quelltext statt der Darstellung. */
  const showSource = ref(false)
  const mode = ref(inputs.mode)
  /** Wie die eigene Ansicht ihre Datei sieht; ohne brauchbaren Stand zeigt die Vorschau den Quelltext. */
  const canvasMode = ref<ViewMode>('loading')

  // Eine Datei mit eigener Ansicht schreibt nur sie, nie der Texteditor: sonst schrieben zwei in dieselbe Datei.
  const editable = computed(() => !isCanvas.value && inputs.editing())
  const paged = computed(() => {
    const preview = inputs.preview()
    return preview?.kind === 'text' && preview.markdownMode
  })
  const text = computed(() => (paged.value ? undefined : shownText(editable.value, inputs.draft(), inputs.preview())))
  const asMarkdown = computed((): boolean => isMarkdown && (mode.value !== 'source' || !!paged.value))
  const markdownSource = computed((): boolean => isMarkdown && mode.value !== 'read' && !paged.value)
  /** Bei HTML: Rahmen, „zu groß“ oder Quelltext; sonst `undefined`. */
  const htmlMode = computed(() => (isHtml ? htmlModeOf(inputs.preview(), showSource.value) : undefined))
  /** Die Adresse des Rahmens, solange er zu sehen ist. */
  const frameUrl = computed(() => (htmlMode.value?.show === 'frame' ? htmlMode.value.url : undefined))
  const htmlTooLarge = computed(() => htmlMode.value?.show === 'too-large')
  /** Der Text ist zu sehen (als Code oder Markdown), nicht der Rahmen oder „zu groß“. */
  const showsText = computed(() => htmlMode.value === undefined || htmlMode.value.show === 'source')
  /** Die eigene Ansicht steht an Stelle von Text und Bild. */
  const showCanvas = computed(() => showsCanvas(isCanvas.value, showSource.value, canvasMode.value))
  const canvasBanner = computed(() => {
    const key = canvasBannerKey(isCanvas.value, showSource.value, canvasMode.value)
    return key ? ownView.value?.banner(key) : undefined
  })
  const modeSwitch = computed(() =>
    showsModeSwitch({
      rendersText: isMarkdown || isHtml,
      hasText: text.value !== undefined,
      isCanvas: isCanvas.value,
      canvasUsable: isCanvasUsable(canvasMode.value)
    })
  )
  const noticeText = computed(() => {
    const notice = inputs.notice()
    return notice ? t.value.files.editing.notice[notice] : ''
  })
  const readerPresentation = computed(() =>
    asMarkdown.value ? { style: readerStyle(inputs.reader()), 'data-reader-theme': inputs.reader().theme } : {}
  )
  // Bei HTML erst mit dem Quelltext: Erst dann gibt es Code einzufärben.
  const rendersText = computed(() => showsText.value && (!isMarkdown || asMarkdown.value))
  const rendered = useRenderedPreview(text, asMarkdown, inputs.name, 'file', rendersText)
  /** Für den Fortschritt der Aufgaben: der Quelltext, sobald das Markdown gerendert ist. */
  const taskSource = computed(() =>
    asMarkdown.value && rendered.html.value ? rendered.renderedSource.value : undefined
  )
  // Der Rahmen zeigt die ganze Datei, „zu groß“ sagt selbst warum.
  const truncated = computed(() => showsText.value && !paged.value && isTruncated(inputs.preview()))

  return {
    isMarkdown,
    isCanvas,
    ownView,
    isHtml,
    showSource,
    mode,
    canvasMode,
    editable,
    paged,
    text,
    asMarkdown,
    markdownSource,
    frameUrl,
    htmlTooLarge,
    showCanvas,
    canvasBanner,
    modeSwitch,
    truncated,
    noticeText,
    readerPresentation,
    renderedHtml: rendered.html,
    pending: rendered.pending,
    blocks: rendered.blocks,
    renderedSource: rendered.renderedSource,
    taskSource
  }
}
