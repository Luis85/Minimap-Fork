/**
 * Die Quelle „Sessions“ (suche/03, Q16): alle Sessions des offenen Ordners, auch
 * archivierte und lange beendete. Diese stehen hinter den anderen und sind
 * zurückgenommen; ihr Zustand steht als Wort da. Rechts das Ticket oder Feature,
 * zu dem die Session gehört, wie im Session-Baum (Ticket vor Feature).
 */
import type { Session } from '../../../../shared/session'
import { findSessions } from '../../../../shared/sessions/session-hits'
import { sessionContexts } from '../../../../shared/workflow/session-contexts'
import type { Feature, Ticket } from '../../../../shared/workflow/model'
import type { Messages } from '../../../../shared/i18n'
import type { OpenMode, SearchHit, SearchSource } from '../app-search'

/** Der Stand beim Suchen; frisch gelesen, damit eine Änderung im Store die offene Suche nicht neu beginnt. */
export interface SessionSearchData {
  messages: Messages
  sessions: readonly Session[]
  tickets: readonly Pick<Ticket, 'feature' | 'number' | 'sessions'>[]
  features: readonly Pick<Feature, 'id' | 'title' | 'sessions'>[]
  /** Jetzt, in Millisekunden. */
  now: number
  /** Lässt sich die Session öffnen (wie ein Klick im Baum)? Nur dann auch daneben. */
  openable(session: Session): boolean
}

interface SessionSourceInput {
  read(): SessionSearchData
  open(session: Session, mode: OpenMode): void
}

export function sessionSource(input: SessionSourceInput): SearchSource {
  return {
    id: 'sessions',
    search(query) {
      const data = input.read()
      const { messages, now } = data
      const untitled = messages.environment.common.untitled
      const contexts = sessionContexts(data.sessions, data)
      return findSessions(data.sessions, untitled, now, query).map(({ session, parts, faded }): SearchHit => {
        const tone = session.status && `status-${session.status}`
        const word = session.archived
          ? messages.search.hit.archived
          : session.status && messages.status.session[session.status]
        return {
          id: session.id,
          source: 'sessions',
          parts,
          icon: 'app',
          ...(tone && { glyph: { dot: tone } }),
          ...(word && { status: { word, tone: tone ?? '' } }),
          context: contexts.get(session.id) ?? messages.sidebar.loose,
          beside: data.openable(session),
          faded
        }
      })
    },
    open(hit, mode) {
      const session = input.read().sessions.find(({ id }) => id === hit.id)
      if (session) input.open(session, mode)
    }
  }
}
