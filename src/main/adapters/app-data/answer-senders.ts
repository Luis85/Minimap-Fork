/** Wer eine noch nicht zugestellte Antwort gab (remote-control/432): `userData/answer-senders.json`, je Session ein Schlüssel. */
import * as v from 'valibot'
import type { SessionId } from '../../../shared/brands'
import type { AnswerSenders } from '../../ports/answer-senders'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { contentOf, writeFailure } from '../../ports/stored-content'

const stored = v.record(v.string(), v.string())

export function jsonAnswerSenders(data: Pick<AppData, 'read' | 'setKey'>): AnswerSenders {
  const file = APP_FILES.answerSenders
  /** Die Geräte eines Chats je Antwort; `undefined`, wenn die Datei oder sein Eintrag nicht lesbar ist. */
  function known(session: SessionId): Record<string, string> | undefined {
    const read = data.read(file)
    if (!read.ok) return undefined
    const own = contentOf(read)?.[session]
    if (own === undefined) return {}
    const parsed = v.safeParse(stored, own)
    return parsed.success ? parsed.output : undefined
  }
  const save = (session: SessionId, senders: Record<string, string>): boolean =>
    !writeFailure(data.setKey(file, session, Object.keys(senders).length ? senders : undefined))
  return {
    of(session, eventId) {
      const own = known(session)
      if (!own) return { reason: 'unreadable' }
      if (own[eventId] !== undefined) return { device: own[eventId] }
      const others = Object.values(contentOf(data.read(file)) ?? {})
      const other = others.find((one): one is Record<string, string> => v.is(stored, one) && one[eventId] !== undefined)
      return { device: other?.[eventId] }
    },
    note(session, eventId, device) {
      // Eine kaputte Datei legt das Schreiben beiseite; nur wo gar nicht zu lesen ist, gilt das Gerät als nicht gesichert.
      const read = data.read(file)
      if (!read.ok && read.reason !== 'corrupt') return false
      const own = known(session) ?? {}
      return own[eventId] !== undefined || save(session, { ...own, [eventId]: device })
    },
    forget(session, eventId) {
      const own = known(session)
      if (own?.[eventId] === undefined) return
      const { [eventId]: _gone, ...left } = own
      save(session, left)
    }
  }
}
