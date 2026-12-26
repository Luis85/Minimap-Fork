/**
 * Der Handler von `access.journal` (agenten-zugriff/45). Das Tor weist einen Aufrufer für eine Operation „nur der Mensch“
 * erst mit agenten-zugriff/44 ab. Bis dahin tut es dieser Handler, beim Ziel und noch einmal beim Antworten: Jeder außer
 * dem Fenster (`owner`) bekommt `no-access`, gleich mit welcher Stufe. Ist sein Zugriff abgelaufen oder beendet, setzt das
 * Tor an die Stelle seinen Grund (`access-expired`, `access-revoked`); gelesen ist auch dann nichts.
 */
import { hasHolder, type Caller } from '../../../shared/agent-api/caller'
import type { accessJournal } from '../../../shared/agent-api/operations/see-who-has-access'
import { callerScope, type OperationHandler } from '../gate'
import type { GrantJournal } from '../grant-journal'

export interface AccessHandlerParts {
  /** Das Journal der Erteilungen; ohne antwortet `access.journal` mit `journal-unreadable`. */
  grants?: Pick<GrantJournal, 'page'> | undefined
}

const notYours = { reason: 'no-access' } as const

/** Jeder Aufrufer mit Halter ist ein Agent oder ein fremder Client, nie der Mensch am Fenster. */
const isHuman = (caller: Caller): boolean => !hasHolder(caller)

export function accessHandlers({ grants }: AccessHandlerParts) {
  const journal: OperationHandler<typeof accessJournal> = {
    scope: async (request) => (isHuman(request.caller) ? callerScope(request) : notYours),
    async run({ caller, input: { before, limit, everyFolder } }) {
      if (!isHuman(caller)) return notYours
      const environment = everyFolder ? undefined : caller.environment
      const page = grants?.page({ before, limit, environment }) ?? ({ reason: 'journal-unreadable' } as const)
      return 'reason' in page ? page : { ok: true, value: page }
    }
  }
  return { 'access.journal': journal } as const
}
