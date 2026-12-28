/** Die Features des Boards für das Backlog am Handy (remote-control/325): zu welchem Epic sie gehören und wie viele Tickets offen sind. */
import type { AbsolutePath, SessionId } from '../../shared/brands'

export interface BacklogFeature {
  /** Der Name seines Ordners; so nennen ihn auch die Akten der Pull Requests. */
  id: string
  title: string
  /** Fehlt ohne Epic. */
  epic?: string
  /** Eingestellt: Es zählt nur noch, wenn jemand daran arbeitet. */
  sunset?: true
  /** Tickets vor der Prüfspalte. */
  open: number
  /** Die Sessions an ihm und an seinen Tickets. */
  sessions: ReadonlySet<SessionId>
}
/** Beide in der Rangfolge des Boards; ein Epic ohne Eintrag heißt nach seiner Kennung. */
export interface BacklogBoard {
  epics: { id: string; title: string }[]
  features: BacklogFeature[]
}

export interface BacklogFeatures {
  /** Bis zu eine Minute alt: Das Board zu lesen, sieht jede Datei der Tickets an. */
  read(root: AbsolutePath): Promise<BacklogBoard>
}
