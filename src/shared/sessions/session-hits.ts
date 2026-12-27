/** Sessions in der Suche (suche/03, Q16), am Rechner und auf dem Handy: welche passen und in welcher Folge. */
import type { Session } from '../session'
import { sessionTitle } from '../session-title'
import { RECENT_ENDED_MS } from './recent-ended'
import { queryPieces } from '../search/fuzzy'
import { fadedLast, rankByMatch, type TextPart } from '../search/match'

type Found = Pick<Session, 'title' | 'lastMessage' | 'recentMessages' | 'archived' | 'status' | 'lastActivity'>

export interface SessionHit<S> {
  session: S
  /** Der Titel, die Stellen zur Eingabe markiert. */
  parts: readonly TextPart[]
  /** Archiviert oder vor mehr als sieben Tagen beendet, wie im Baum: hinten und zurückgenommen. */
  faded: boolean
}

/** Die besten zuerst, bei gleichen Punkten die jüngste; ohne Eingabe alle. `now` in Millisekunden. */
export function findSessions<S extends Found>(
  sessions: readonly S[],
  untitled: string,
  now: number,
  query: string
): SessionHit<S>[] {
  const newestFirst = [...sessions].sort((a, b) => b.lastActivity - a.lastActivity)
  const hits = rankByMatch(newestFirst, (session) => sessionTitle(session, untitled), queryPieces(query)).map(
    ({ item: session, match }) => ({
      session,
      parts: match.parts,
      faded: !!session.archived || (session.status === 'ended' && now - session.lastActivity > RECENT_ENDED_MS)
    })
  )
  return fadedLast(hits)
}
