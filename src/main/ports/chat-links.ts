/** Verknüpfungen eines Chats (remote-control/238): die Ziele eines Projekts und was der Agent des Chats selbst setzte. */
import type { AbsolutePath, EntryPath, SessionId } from '../../shared/brands'
import type { Disposable } from './disposable'
import type { LinkKind, LinkRef, LinkState, LinkWish } from '../../shared/sessions/chat-links'

export interface LinkTarget extends LinkRef {
  /** Fehlt, wo die Kennung der Name ist und wo der Agent das Ziel nicht lesen darf. */
  title?: string | undefined
  state?: Exclude<LinkState, 'gone'> | undefined
  sessions: readonly string[]
  /** Welche davon mit dem Ticket bloß verknüpft sind; alle anderen arbeiten an ihm (536). */
  onlyLinked?: readonly string[] | undefined
  /** Diese Sessions stehen in einer Datei des Projekts (265); eine davon zu lösen ändert sie. `file`: ihr Weg ab dem Projekt. */
  written?: { file: string; sessions: readonly string[] } | undefined
  /** Wie Ereignisse es nennen, wo das nicht `id` ist (239): das Ticket mit seinem Weg, ein Worktree mit seinem Namen in Git. */
  at?: string | undefined
  /** Der Chat liest diesen Arbeitsstand als Quelle; verknüpft, gälte das nicht mehr. */
  read?: true
}

/** Der Chat und wer in ihm antwortet; danach richtet sich, welche Arbeitsstände er lesen darf. */
export interface LinkChat {
  sessionId: SessionId
  providerId: string
  accountId: string
}

type LinkSource = { root: AbsolutePath; entry: EntryPath } | { title: string; text: string }

/**
 * Warum eine Ablage nichts speicherte (264). `busy`: Dort läuft gerade etwas anderes, ein neuer Versuch hilft. `conflict`:
 * Die Angaben zum Ziel widersprechen sich. `unavailable`: Es ließ sich nicht lesen oder nicht speichern.
 */
export type LinkFailure = 'busy' | 'conflict' | 'unavailable'

/** Je Ziel, in der Reihenfolge des Auftrags, woran es lag; eines hält die anderen nicht auf. */
export type LinkOutcomes = readonly (LinkFailure | undefined)[]

/** Die Ablagen der Verknüpfungen, dazu Branches und Worktrees, die keine haben. Verknüpfen ändert nie Ticket oder Feature. */
export interface LinkPlaces {
  /**
   * Alle Ziele des Projekts, für den Menschen (`human`) oder wie der Agent des Chats sie sehen darf. `unread`: Diese Arten
   * ließen sich nicht lesen; über sie ist nichts bekannt. `follows`: Der Aufrufer sieht regelmäßig wieder nach; dann gilt
   * für Worktrees, in denen sich nichts tat, der Stand von vorhin.
   */
  targets(
    root: AbsolutePath,
    chat: LinkChat,
    human: boolean,
    options?: { follows?: boolean }
  ): Promise<{ targets: LinkTarget[]; unread: LinkKind[] }>
  /** Wo der Text eines Ziels steht: in einer Datei oder, beim Epic, in der Konfiguration des Boards. */
  sourceOf(root: AbsolutePath, target: LinkRef): Promise<LinkSource | undefined>
  /** Die Sessions eines Tickets, ohne die übrigen Ziele zu lesen. */
  ticketSessions(root: AbsolutePath, id: string): Promise<readonly string[]>
  /** Je Ziel, ob es das Ticket, Feature oder Epic erst in einem Worktree des Projekts gibt; dann fehlt es unter `targets`. */
  onlyInWorktree(root: AbsolutePath, targets: readonly LinkRef[]): Promise<boolean[]>
  /** Verknüpft alle und liest dafür jede Ablage höchstens einmal; je Ziel ein Eintrag, ohne Grund gelang es. */
  link(root: AbsolutePath, wishes: readonly LinkWish[], chat: LinkChat): Promise<LinkOutcomes>
  /** Löst alle Kennungen der Session, die heutige und frühere, auch aus der Datei des Ziels (`LinkTarget.written`). */
  unlink(root: AbsolutePath, targets: readonly LinkRef[], sessions: readonly SessionId[]): Promise<LinkOutcomes>
}

/** `title`: wie das Ziel hieß; daran erkennt Minimap es unter einer neuen Kennung wieder. */
export type LinkMark = LinkRef & { title: string }

/** Was der Agent eines Chats verknüpft hat, nur auf diesem Rechner; die Verknüpfung selbst steht in `LinkPlaces`. */
export interface LinkMarks {
  of(session: string): readonly LinkMark[]
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(session: string, links: readonly LinkMark[]): boolean
  /** Nach jedem Speichern, also nach jeder Änderung durch den Agenten oder am Handy. */
  onSaved(listener: (session: string) => void): Disposable
}
