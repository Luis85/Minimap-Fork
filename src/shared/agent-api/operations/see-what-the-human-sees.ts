/**
 * Anwendungsfall 1 „Sehen, was der Mensch sieht“ (agenten-zugriff/08, Spec `agenten-api.md`): `view.windows` nennt die
 * Fenster der Umgebung des Aufrufers, `view.show` die Ansicht eines davon, strukturiert und als Text wie das Zitat im
 * Composer. Beide lesen nur (Stufe Ansicht) und geben Verweise heraus, nie Inhalte. Rein.
 */
import * as v from 'valibot'
import { defineOperation } from '../define-operation'
import { viewSnapshotSchema, viewWindowSchema, windowRefSchema } from '../view'

/** Die eigenen Gründe des Anwendungsfalls; `outside-scope` ist ein allgemeiner (Zugriff). */
export const VIEW_REASONS = ['no-window'] as const

const windowId = windowRefSchema.entries.windowId

export const viewWindows = defineOperation({
  id: 'view.windows',
  useCase: 'see-what-the-human-sees',
  access: 'view',
  effect: 'read',
  needsApp: true,
  input: v.object({}),
  output: v.strictObject({ windows: v.array(viewWindowSchema) }),
  reasons: [],
  description:
    'Lists the Minimap windows of your environment, the most recently focused first, with their visibility ' +
    '(shown, unfocused, minimized, tray). Use a window id with view_show.'
})

export const viewShow = defineOperation({
  id: 'view.show',
  useCase: 'see-what-the-human-sees',
  access: 'view',
  effect: 'read',
  needsApp: true,
  input: v.object({ window: v.optional(windowId) }),
  output: viewSnapshotSchema,
  reasons: VIEW_REASONS,
  description:
    'What the human sees in Minimap right now: the open file with line and selection, the session with its status, ' +
    'the board with feature and ticket, or another page, as references, never contents. Without a window id, the ' +
    'most recently focused window of your environment. Read files with your own tools.'
})
