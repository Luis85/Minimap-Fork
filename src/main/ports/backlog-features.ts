/** Die Features des Boards für das Backlog am Handy (remote-control/325): zu welchem Epic sie gehören und wie viele Tickets offen sind. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RemoteRanked, RemoteRanking } from '../../shared/remote/ranking'

/** Jedes offene Ticket zählt in genau einer davon, geschlossene in keiner. */
export interface FeatureTickets {
  /** Vor der Prüfspalte, und niemand wird dafür gebraucht. */
  open: number
  /** In der Prüfspalte. */
  built: number
  /** Es braucht einen Menschen, bevor es weitergeht: eine Auskunft oder die Arbeit selbst. */
  human: number
}

export interface BacklogFeature {
  /** Der Name seines Ordners; so nennen ihn auch die Akten der Pull Requests. */
  id: string
  title: string
  /** Fehlt ohne Epic. */
  epic?: string
  /** Eingestellt: Es zählt nur noch, wenn jemand daran arbeitet. */
  sunset?: true
  /** Seine Beschreibung aus der `spec.md`; fehlt ohne eine. */
  text?: string
  tickets: FeatureTickets
  /** Die Sessions an ihm und an seinen Tickets. */
  sessions: ReadonlySet<SessionId>
}
/** Beide in der Rangfolge des Boards; ein Epic ohne Eintrag heißt nach seiner Kennung. */
export interface BacklogBoard {
  epics: {
    id: string
    title: string
    /** Ohne Eintrag in der Konfiguration: Es lässt sich nicht ordnen, auch am Rechner nicht. */
    fixed?: true
  }[]
  features: BacklogFeature[]
  /** Der Stand der Konfiguration, zu dem die Rangfolge gehört. */
  revision: string
}

export interface BacklogFeatures {
  /** Bis zu eine Minute alt: Das Board zu lesen, sieht jede Datei der Tickets an. */
  read(root: AbsolutePath): Promise<BacklogBoard>
  /** Ändert die Rangfolge (327); danach nennt `read` sie gleich. `authorized` gilt unmittelbar vor dem Schreiben. */
  rank(root: AbsolutePath, order: Omit<RemoteRanking, 'project'>, authorized: () => boolean): Promise<RemoteRanked>
}
