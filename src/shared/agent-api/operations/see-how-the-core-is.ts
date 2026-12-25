/**
 * Anwendungsfall „Sehen, wie es dem Kern geht“ (agenten-zugriff/34): `core.status` nennt die Fassungen von App und API,
 * ob ein Fenster offen ist, und die Stufe des Aufrufers. Die erste Operation, die auch ohne Fenster (`minimap serve`)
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
  needsApp: true,
  mcpTool: true,
  input: v.object({}),
  output: v.strictObject({
    appVersion: v.string(),
    apiVersion: v.string(),
    window: v.picklist(CORE_WINDOWS),
    access: v.picklist(GRANT_LEVELS)
  }),
  reasons: {},
  description:
    'How the running Minimap is doing: the version of the app, the version of this API, whether any window is open ' +
    '(none also when every window is hidden in the tray), and the access level you hold. Works without a window; ' +
    'use it to check the connection.'
})
