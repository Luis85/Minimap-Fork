/** Verknüpfungen eines Chats (remote-control/238): die Ziele eines Projekts und was der Agent des Chats selbst setzte. */
import type { AbsolutePath, EntryPath, SessionId } from '../../shared/brands'
import type { LinkKind, LinkRef, LinkState } from '../../shared/sessions/chat-links'

export interface LinkTarget extends LinkRef {
  title: string
  state?: Exclude<LinkState, 'gone'> | undefined
  sessions: readonly string[]
}

type LinkSource = { root: AbsolutePath; entry: EntryPath } | { title: string; text: string }

/** Die Ablagen, in denen Verknüpfungen schon immer stehen: Tickets, Features, Epics und Pull Requests. */
export interface LinkPlaces {
  /** Alle Ziele des Projekts. `unread`: Diese Arten ließen sich nicht lesen; über sie ist nichts bekannt. */
  targets(root: AbsolutePath): Promise<{ targets: LinkTarget[]; unread: LinkKind[] }>
  /** Wo der Text eines Ziels steht: in einer Datei oder, beim Epic, in der Konfiguration des Boards. */
  sourceOf(root: AbsolutePath, target: LinkRef): Promise<LinkSource | undefined>
  link(root: AbsolutePath, target: LinkRef, session: SessionId): Promise<boolean>
  /** Löst alle Kennungen der Session, die heutige und frühere. */
  unlink(root: AbsolutePath, target: LinkRef, sessions: readonly SessionId[]): Promise<boolean>
}

/** `title`: wie das Ziel hieß; daran erkennt Minimap es unter einer neuen Kennung wieder. */
export type LinkMark = LinkRef & { title: string }

/** Was der Agent eines Chats verknüpft hat, nur auf diesem Rechner; die Verknüpfung selbst steht in `LinkPlaces`. */
export interface LinkMarks {
  of(session: string): readonly LinkMark[]
  /** `false`: Es ließ sich nicht speichern; dann bleibt es, wie es war. */
  save(session: string, links: readonly LinkMark[]): boolean
}
