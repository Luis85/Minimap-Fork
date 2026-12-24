/**
 * Aus dem Fehlertext von `az` ein Grund (azure-devops/02). Der Text selbst verlässt den Adapter nie: Er kann Adressen,
 * Konten und Antworten des Dienstes enthalten. Der Dienst trennt „gibt es nicht“ und „kein Recht“ nicht.
 */
import type { AzureReason } from '../../../shared/azure-devops/reasons'

/** Die Codes des Dienstes und der Status 403 und 404 ohne Anmeldefrage. */
const NOT_FOUND = /\b(?:TF200016|TF401180|TF401232|VS800075)\b|returned a 40[34] status code/i

/** Die festen Texte des Clients: keine Anmeldung, abgelaufenes Token, 401. */
const SIGNED_OUT =
  /need to run the login command|\baz (?:devops )?login\b|requires user authentication|returned a 401 status code|\b(?:TF400813|AADSTS\d+)\b/i

const EXTENSION = /'(?:devops|repos|pipelines)' is misspelled or not recognized|requires the extension azure-devops/i

export function refusalOf(stderr: string): AzureReason {
  if (NOT_FOUND.test(stderr)) return 'not-found-or-denied'
  if (SIGNED_OUT.test(stderr)) return 'signed-out'
  return EXTENSION.test(stderr) ? 'extension-missing' : 'unavailable'
}
