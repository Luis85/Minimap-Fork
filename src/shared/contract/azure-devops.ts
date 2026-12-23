/** Die Verbindung eines Ordners zu Azure DevOps (azure-devops/02): Stand, Verbinden mit Prüfung, Abbrechen, Trennen. */
import * as v from 'valibot'
import { connectionReasons } from '../azure-devops/reasons'
import { connectionStateSchema } from '../azure-devops/state'
import { none, nothing, request } from './define'

/** Roh: Ob die Namen gelten, entscheidet der Dienst und antwortet mit `invalid`. */
const target = v.object({
  organization: v.pipe(v.string(), v.maxLength(2000)),
  project: v.pipe(v.string(), v.maxLength(2000))
})
const outcome = v.union([
  v.object({ value: connectionStateSchema }),
  v.object({ reason: v.picklist(connectionReasons) })
])

export const azureDevOps = {
  state: request('azure-devops.state', { in: none, out: connectionStateSchema, reads: true }),
  /** Die Bestätigung des Nutzers auf diesem Rechner: prüft das Projekt und schreibt erst dann. */
  connect: request('azure-devops.connect', { in: target, out: outcome }),
  /** Bricht die laufende Prüfung des Ordners ab. */
  cancel: request('azure-devops.cancel', { in: none, out: nothing }),
  disconnect: request('azure-devops.disconnect', { in: target, out: outcome })
}
