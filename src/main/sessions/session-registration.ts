/** Welche Angaben ein Aufrufer bei der Registrierung liefern und später ändern darf.
 * Kennung, Aktualisierungszeit und Reihenfolge vergibt das Session-Register. */
import type { SessionId } from '../../shared/brands'
import type { SessionRecord } from '../../shared/sessions/session-record'

export type Start = Pick<SessionRecord, 'kind' | 'place' | 'holder'> & {
  handle?: SessionId
  provider: string
  account?: string | undefined
  terminalId?: string | undefined
  title?: string | undefined
  createdAt?: number | undefined
  origin?: SessionRecord['origin'] | undefined
}
export type Change = Partial<
  Pick<
    SessionRecord,
    | 'title'
    | 'activity'
    | 'lifecycle'
    | 'reason'
    | 'writer'
    | 'fence'
    | 'observers'
    | 'backend'
    | 'origin'
    | 'place'
    | 'holder'
  >
>
