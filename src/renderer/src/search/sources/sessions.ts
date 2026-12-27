/**
 * Die Quelle „Sessions“ (suche/03, Q16): alle Sessions des offenen Ordners, auch
 * archivierte und lange beendete. Diese stehen hinter den anderen und sind
 * zurückgenommen; ihr Zustand steht als Wort da. Rechts das Ticket oder Feature,
 * zu dem die Session gehört, wie im Session-Baum (Ticket vor Feature).
 */
import type { Session } from '../../../../shared/session'
import { findSessions } from '../../../../shared/sessions/session-hits'
import { sessionLookup } from '../../../../shared/workflow/board'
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

/** Je Session (heutige ID) ihr Kontext: „Feature › #07“ beim Ticket, sonst das Feature, sonst „Ohne Ticket“. */
function contextsOf(data: SessionSearchData): (session: Session) => string {
  const find = sessionLookup(data.sessions)
  const titleOf = new Map(data.features.map(({ id, title }) => [id, title]))
  const context = new Map<string, string>()
  const own = (ids: readonly string[], text: string): void => {
    for (const id of ids) {
      const session = find(id)
      if (session && !context.has(session.id)) context.set(session.id, text)
    }
  }
  for (const { feature, number, sessions } of data.tickets) {
    own(sessions, `${titleOf.get(feature) ?? feature} › #${number}`)
  }
  for (const { title, sessions } of data.features) own(sessions, title)
  return (session) => context.get(session.id) ?? data.messages.sidebar.loose
}

export function sessionSource(input: SessionSourceInput): SearchSource {
  return {
    id: 'sessions',
    search(query) {
      const data = input.read()
      const { messages, now } = data
      const untitled = messages.environment.common.untitled
      const contextOf = contextsOf(data)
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
          context: contextOf(session),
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
