/**
 * Vertrag des Journals der Erteilungen im Fenster (agenten-zugriff/45): `page` ist die Operation `access.journal` des
 * Katalogs, vom Fenster selbst gerufen (agenten-zugriff/43). Dass sich etwas änderte, sagt `agent-access.changed`.
 */
import { accessJournal } from '../agent-api/operations/see-who-has-access'
import { operationRequest } from './operation-request'

export const grantJournal = {
  /** Eine Seite, neueste Einträge zuerst; ohne `everyFolder` nur der Ordner dieses Fensters. */
  page: operationRequest(accessJournal)
}
