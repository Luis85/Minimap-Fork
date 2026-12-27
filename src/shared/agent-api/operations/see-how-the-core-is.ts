/**
 * Anwendungsfall „Sehen, wie es dem Kern geht“ (agenten-zugriff/34): `core.status` nennt die Fassungen von App und API,
 * ob ein Fenster offen ist, die Stufe des Aufrufers und welche Umgebungen offen sind, die ihn betreffen (agenten-zugriff/47). Die erste Operation, die auch ohne Fenster (`minimap serve`)
 * immer einen Wert gibt. Rein.
 */
import * as v from 'valibot'
import { GRANT_LEVELS } from '../access'
import { defineOperation } from '../define-operation'

/**
 * `open`: Im Kern ist ein Fenster offen, gleich mit welcher Umgebung, auch ein minimiertes oder unter macOS mit Cmd+H
 * ausgeblendetes. `none`: keins, oder alle liegen im Tray (E261).
 */
const CORE_WINDOWS = ['open', 'none'] as const

export const coreStatus = defineOperation({
  id: 'core.status',
  useCase: 'see-how-the-core-is',
  access: 'see',
  effect: 'read',
  wholeProfile: true,
  needsApp: true,
  mcpTool: true,
  input: v.object({}),
  output: v.strictObject({
    appVersion: v.string(),
    apiVersion: v.string(),
    window: v.picklist(CORE_WINDOWS),
    access: v.picklist(GRANT_LEVELS),
    /** Die offenen Umgebungen des Aufrufers mit ihrem Ordner, in einem Fenster oder ohne; eine fremde steht nie darin. Seit agenten-zugriff/47. */
    environments: v.optional(v.array(v.string()))
  }),
  reasons: {},
  description:
    'How the running Minimap is doing: the version of the app, the version of this API, whether any window is open ' +
    '(none also when every window is hidden in the tray), the access level you hold, and which of the project folders ' +
    'your token is for are open (others are never listed). Works without a window; ' +
    'use it to check the connection.'
})
