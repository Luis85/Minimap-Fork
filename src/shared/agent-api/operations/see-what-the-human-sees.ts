/**
 * Anwendungsfall 1 „Sehen, was der Mensch sieht“ (agenten-zugriff/08, Spec `agenten-api.md`): `view.windows` nennt die
 * Fenster der Umgebung des Aufrufers, `view.show` die Ansicht eines davon, strukturiert und als Text wie das Zitat im
 * Composer. Beide lesen nur (Stufe Ansicht) und geben Verweise heraus, nie Inhalte. `view.capture` (agenten-zugriff/09)
 * gibt dazu den Blick, ein Bild des Fensters, nur mit der Stufe Sehen. Rein.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'
import { glanceSchema } from '../glance'
import { viewSnapshotSchema, viewWindowSchema, windowReferenceSchema } from '../view'

/** Die eigenen Gründe des Anwendungsfalls; `outside-scope` ist ein allgemeiner (Zugriff). */
const VIEW_REASONS = { 'no-window': 'absent' } as const

/**
 * Die Gründe nur des Blicks: Fenster im Tray oder minimiert, das Fenster zeigt etwas aus Minimaps Datenordner
 * (agenten-zugriff/65), oder die Aufnahme scheiterte.
 */
const GLANCE_REASONS = {
  'window-hidden': 'absent',
  'private-files-shown': 'absent',
  'capture-failed': 'other'
} as const

const windowId = windowReferenceSchema.entries.windowId

export const viewWindows = defineOperation({
  id: 'view.windows',
  useCase: 'see-what-the-human-sees',
  access: 'view',
  effect: 'read',
  needsApp: true,
  mcpTool: true,
  input: v.object({}),
  output: v.strictObject({ windows: v.array(viewWindowSchema) }),
  reasons: {},
  description:
    'Lists the Minimap windows of your environment, the most recently focused first, with their visibility ' +
    '(shown, unfocused, minimized, tray). On macOS, a window hidden with Cmd+H is unfocused, not tray. Use a window ' +
    'id with view_show.'
})

export const viewShow = defineOperation({
  id: 'view.show',
  useCase: 'see-what-the-human-sees',
  access: 'view',
  effect: 'read',
  needsApp: true,
  mcpTool: true,
  input: v.object({ window: v.optional(windowId) }),
  output: viewSnapshotSchema,
  reasons: VIEW_REASONS,
  description:
    'What the human sees in Minimap right now: the open file with line and selection, the session with its status, ' +
    'the board with feature and ticket, or another page, as references, never contents. Without a window id, the ' +
    'most recently focused window of your environment. A page that shows private files of Minimap has only its kind. ' +
    'phones, when present, says which session a paired phone shows now, and latest whether the window or a phone was ' +
    'used last; ambiguous means both are in front of the human. ' +
    'Read files with your own tools.'
})

export const viewCapture = defineOperation({
  id: 'view.capture',
  useCase: 'see-what-the-human-sees',
  access: 'see',
  effect: 'read',
  needsApp: true,
  mcpTool: true,
  image: true,
  input: v.object({ window: v.optional(windowId) }),
  output: glanceSchema,
  reasons: { ...VIEW_REASONS, ...GLANCE_REASONS },
  description:
    'A PNG image of a Minimap window as the human sees it (long edge at most 1568 px), with the same view as ' +
    'view_show, the capture time and the image size. Without a window id, the most recently focused window of your ' +
    'environment. A minimized window or one hidden in the tray is window-hidden, and so is one hidden with ' +
    'Cmd+H on macOS, although view_windows calls it unfocused. partial: ["studio"] means a studio preview is missing ' +
    'from the image. private-files-shown means the window shows files of Minimap itself or a file with credentials, so there is no image. ' +
    'Minimap does not keep the image.'
})
