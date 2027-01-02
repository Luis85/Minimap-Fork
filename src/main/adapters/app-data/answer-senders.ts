/** Von wem eine noch nicht zugestellte Antwort kam (remote-control/432): `userData/answer-senders.json`, je Session ein Schlüssel. */
import * as v from 'valibot'
import type { SessionId } from '../../../shared/brands'
import type { AnswerSenders } from '../../ports/answer-senders'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { contentOf, writeFailure } from '../../ports/stored-content'

/** Ein leerer Eintrag heißt: vom Rechner. */
const stored = v.record(v.string(), v.strictObject({ device: v.exactOptional(v.string()) }))
type Stored = v.InferOutput<typeof stored>

export function jsonAnswerSenders(data: Pick<AppData, 'read' | 'setKey'>): AnswerSenders {
  const file = APP_FILES.answerSenders
  /** Die Einträge eines Chats je Antwort; `undefined`, wenn die Datei oder sein Eintrag nicht lesbar ist. */
  function known(session: SessionId): Stored | undefined {
    const read = data.read(file)
    if (!read.ok) return undefined
    const own = contentOf(read)?.[session]
    if (own === undefined) return {}
    const parsed = v.safeParse(stored, own)
    return parsed.success ? parsed.output : undefined
  }
  const save = (session: SessionId, senders: Stored): boolean =>
    !writeFailure(data.setKey(file, session, Object.keys(senders).length ? senders : undefined))
  return {
    of(session, eventId) {
      const own = known(session)
      if (!own) return { reason: 'unreadable' }
      const others = Object.values(contentOf(data.read(file)) ?? {})
      const found = own[eventId] ?? others.find((one): one is Stored => v.is(stored, one) && !!one[eventId])?.[eventId]
      return found ? { device: found.device } : { reason: 'unknown' }
    },
    note(session, eventId, device) {
      // Eine kaputte Datei legt das Schreiben beiseite; was darin stand, ist danach unbekannt und nie vom Rechner.
      const read = data.read(file)
      if (!read.ok && read.reason !== 'corrupt') return { reason: 'unsaved' }
      const own = known(session) ?? {}
      if (own[eventId]) return { isNew: false }
      const isSaved = save(session, { ...own, [eventId]: device === undefined ? {} : { device } })
      return isSaved ? { isNew: true } : { reason: 'unsaved' }
    },
    forget(session, eventId) {
      const own = known(session)
      if (own?.[eventId] === undefined) return
      const { [eventId]: _gone, ...left } = own
      save(session, left)
    }
  }
}
