/**
 * Canvas als Kern-Erweiterung (erweiterungen/08, Q11): der Bereich `canvas` des Vertrags mit den alten Kanälen, ihr
 * Katalog und ihre Inhaltsart der Felder, Dateien auf `.canvas` (`contributes.paneKinds`). Haupt- und Renderer-Teil
 * stehen in `src/main/ipc/plugins/canvas/` und `src/renderer/src/plugins/canvas/`; ihre übrigen Dateien bleiben,
 * wo sie waren. Abgeschaltet zeigt ein Feld eine Canvas-Datei als Text.
 *
 * Dazu die Whiteboard-Bibliothek (whiteboards/02): der Bereich `whiteboardLibrary` des Vertrags, die Seite und der
 * Ribbon-Bereich `whiteboards`. Ihr Editor ist die Canvas. Nicht zu verwechseln mit dem Whiteboard über der App
 * (`whiteboard`, app-whiteboards/02), das zum Kern gehört.
 *
 * Ereignis (architecture/127): `canvas.saved`, wenn das Speichern der App die Datei schrieb; nicht je Bewegung auf der
 * Fläche und nicht, wenn die Datei inzwischen anders war. Mit `coreEvent`, weil `environment` eine Marke braucht.
 */
import { coreEvent, environment } from '../../contract/events/define'
import { entry } from '../../contract/values'
import { canvas as canvasDe } from '../../i18n/de/canvas'
import { canvasSources as canvasSourcesDe } from '../../i18n/de/canvas-sources'
import { whiteboards as whiteboardsDe } from '../../i18n/de/whiteboards'
import { whiteboardCreate as whiteboardCreateDe } from '../../i18n/de/whiteboard-create'
import { whiteboardEditor as whiteboardEditorDe } from '../../i18n/de/whiteboard-editor'
import { whiteboardInk as whiteboardInkDe } from '../../i18n/de/whiteboard-ink'
import { whiteboardTemplates as whiteboardTemplatesDe } from '../../i18n/de/whiteboard-templates'
import { whiteboardTransfer as whiteboardTransferDe } from '../../i18n/de/whiteboard-transfer'
import { canvas as canvasEn } from '../../i18n/en/canvas'
import { canvasSources as canvasSourcesEn } from '../../i18n/en/canvas-sources'
import { whiteboards as whiteboardsEn } from '../../i18n/en/whiteboards'
import { whiteboardCreate as whiteboardCreateEn } from '../../i18n/en/whiteboard-create'
import { whiteboardEditor as whiteboardEditorEn } from '../../i18n/en/whiteboard-editor'
import { whiteboardInk as whiteboardInkEn } from '../../i18n/en/whiteboard-ink'
import { whiteboardTemplates as whiteboardTemplatesEn } from '../../i18n/en/whiteboard-templates'
import { whiteboardTransfer as whiteboardTransferEn } from '../../i18n/en/whiteboard-transfer'
import { definePlugin } from '../define'

export const canvasPlugin = definePlugin({
  id: 'canvas',
  title: (m) => m.canvas.label,
  messages: {
    de: {
      canvas: canvasDe,
      canvasSources: canvasSourcesDe,
      whiteboards: whiteboardsDe,
      whiteboardCreate: whiteboardCreateDe,
      whiteboardEditor: whiteboardEditorDe,
      whiteboardInk: whiteboardInkDe,
      whiteboardTemplates: whiteboardTemplatesDe,
      whiteboardTransfer: whiteboardTransferDe
    },
    en: {
      canvas: canvasEn,
      canvasSources: canvasSourcesEn,
      whiteboards: whiteboardsEn,
      whiteboardCreate: whiteboardCreateEn,
      whiteboardEditor: whiteboardEditorEn,
      whiteboardInk: whiteboardInkEn,
      whiteboardTemplates: whiteboardTemplatesEn,
      whiteboardTransfer: whiteboardTransferEn
    }
  },
  settings: {},
  menuCommands: {},
  // Die Übersicht der Whiteboards (whiteboards/02), erst beim Öffnen geladen.
  pages: { whiteboards: { title: (m) => m.whiteboards.title } },
  // Im Ribbon nach Workflows, vor Dateien; ihre Seite ist die Übersicht.
  ribbonAreas: {
    whiteboards: {
      title: (m) => m.whiteboards.title,
      icon: 'canvas',
      searchIcon: 'cards',
      before: 'explorer',
      focus: true,
      overview: true,
      page: 'whiteboards',
      search: { title: (m) => m.whiteboards.sideSearch },
      add: { title: (m) => m.whiteboardCreate.openMore, popup: 'dialog' }
    }
  },
  events: [
    coreEvent(
      'canvas.saved',
      'The app saved a canvas file of an environment.',
      { environment, canvas: entry },
      { environment: '/projects/demo', canvas: 'docs/flow.canvas' }
    )
  ],
  paneKinds: { canvas: { files: ['.canvas'] } }
})
