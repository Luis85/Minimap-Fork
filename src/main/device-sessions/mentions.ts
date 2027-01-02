/**
 * Einträge aus Minimap suchen und an eine Nachricht hängen (remote-control/246). Gesucht wird nur im Projekt des Chats
 * oder dem, in dem einer beginnt, und nur unter Sessions, die das Handy ohnehin sieht. Beim Senden zählt allein die
 * Kennung: Titel und Pfad liest der Rechner neu, und was es dann nicht mehr gibt, nennt er.
 */
import type { AbsolutePath } from '../../shared/brands'
import { messages } from '../../shared/i18n/current'
import { newestOf } from '../../shared/recent-items'
import type { RemoteFound, RemoteHit, RemoteMention, RemoteMentionRef } from '../../shared/remote/mentions'
import { queryPieces } from '../../shared/search/fuzzy'
import type { FileHit } from '../../shared/search/file-index'
import type { TextPart } from '../../shared/search/match'
import { nameParts } from '../../shared/search/name-parts'
import { visibleName } from '../../shared/search/visible-name'
import type { Session } from '../../shared/session'
import { sessionTitle } from '../../shared/session-title'
import type { MinimapItem, MinimapItemKind } from '../../shared/sessions/minimap-item'
import type { MinimapView, PhoneView } from '../../shared/sessions/minimap-view'
import { findSessions, type SessionHit } from '../../shared/sessions/session-hits'
import { startOf } from '../../shared/util/cut-text'
import { sessionContexts } from '../../shared/workflow/session-contexts'
import { findTickets, ticketItems, type TicketHit } from '../../shared/workflow/ticket-hits'
import type { MentionBoard, MentionPlaces } from '../ports/mention-places'
import type { FileFinder } from './file-finder'
import type { RemoteTarget } from './visible-sessions'

/** So viele Treffer je Art gehen ans Handy. */
const MOST = 100
/** So viele zuletzt geöffnete je Art, wie am Rechner. */
const RECENT = 5
const TITLE_CHARS = 200

/** Die Einträge für den Anbieter und wie das Handy sie nennt, oder welche es nicht mehr gibt. */
export type Mentioned =
  | { value: { items: (MinimapItem | MinimapView)[]; named: RemoteMention[] } }
  | { reason: 'no-item'; missing: RemoteMentionRef[] }

/** Ein Eintrag, wie ihn der Agent bekommt. */
interface Named {
  id: string
  title: string
  path?: string
}

interface MentionParts {
  places: MentionPlaces
  finder: FileFinder
  /** Alle Sessions, die das Handy jetzt sieht. */
  collect(): Promise<Iterable<RemoteTarget>>
  idOf(target: RemoteTarget): string
  /** Der Ordner eines offenen Projekts nach seiner Kennung am Handy. */
  projectRoot(id: string): AbsolutePath | undefined
  now(): number
}

/** Im Klartext der Zeile: ohne Umbrüche und unsichtbare Zeichen, mit einem Ende. */
const plain = (parts: readonly TextPart[]): TextPart[] => {
  let room = TITLE_CHARS
  return parts.flatMap(({ text, match }) => {
    const shown = startOf(visibleName(text), room)
    room = Math.max(0, room - shown.length)
    return shown ? [{ text: shown, match }] : []
  })
}
const titled = (text: string, or: string): string => startOf(visibleName(text), TITLE_CHARS).trim() || or

function fileHit({ path, name }: Pick<FileHit, 'path' | 'name'>, pieces: readonly string[]): RemoteHit {
  const folder = visibleName(path.slice(0, Math.max(0, path.lastIndexOf('/'))))
  return { kind: 'file', id: path, parts: plain(nameParts(name, pieces)), ...(folder && { context: folder }) }
}

function ticketHit({ kind, key, ticket, parts, byNumber, faded }: TicketHit): RemoteHit {
  return {
    ...{ kind, id: key, parts: plain(parts) },
    ...(ticket && { number: { text: `#${ticket.number}`, match: byNumber }, context: ticket.feature }),
    ...(faded && { status: 'closed' as const })
  }
}

export type Mentions = ReturnType<typeof remoteMentions>

export function remoteMentions({ places, finder, collect, idOf, projectRoot, now }: MentionParts) {
  const untitled = (): string => messages().environment.common.untitled

  async function targetsIn(root: AbsolutePath): Promise<RemoteTarget[]> {
    return [...(await collect())].filter(({ open, environment }) => open && environment.path === root)
  }

  function sessionHits(targets: readonly RemoteTarget[], board: MentionBoard, query: string): RemoteHit[] {
    const sessions = targets.map(({ session }) => session)
    const contexts = sessionContexts(sessions, board)
    const targetOf = new Map<Session, RemoteTarget>(targets.map((target) => [target.session, target]))
    return findSessions(sessions, untitled(), now(), query).map(({ session, parts }: SessionHit<Session>) => {
      const context = contexts.get(session.id)
      return {
        ...{
          kind: 'session' as const,
          id: idOf(targetOf.get(session)!),
          parts: plain(parts),
          at: session.lastActivity
        },
        ...(context !== undefined && { context }),
        ...(session.status && { status: session.status })
      }
    })
  }

  /** Was am Rechner zuletzt offen war, aus denselben Treffern. */
  async function recentIn(
    root: AbsolutePath,
    targets: readonly RemoteTarget[],
    { sessions, tickets }: Pick<RemoteFound, 'sessions' | 'tickets'>
  ): Promise<RemoteFound['recent']> {
    const items = places.recent(root)
    const named = items.filter(({ kind }) => kind === 'file')
    const kept = await Promise.all(named.map(({ id }) => places.isFile(root, id)))
    const files = named.filter((_, at) => kept[at])
    const sessionIds = new Map(targets.map((target) => [target.session.id as string, idOf(target)]))
    return {
      sessions: newestOf(items, ['session'], RECENT, ({ id }) => sessions.find((hit) => hit.id === sessionIds.get(id))),
      tickets: newestOf(items, ['ticket', 'feature'], RECENT, ({ kind, id }) =>
        tickets.find((hit) => hit.kind === kind && hit.id === id)
      ),
      files: newestOf(files, ['file'], RECENT, ({ id }) =>
        fileHit({ path: id, name: id.slice(id.lastIndexOf('/') + 1) }, [])
      )
    }
  }

  async function find(root: AbsolutePath, query: string): Promise<RemoteFound> {
    const [targets, board, files] = await Promise.all([targetsIn(root), places.board(root), finder.find(root, query)])
    const pieces = queryPieces(query)
    const all = {
      sessions: sessionHits(targets, board, query),
      tickets: findTickets(ticketItems(board), query).map(ticketHit)
    }
    const recent = query.trim() ? undefined : await recentIn(root, targets, all)
    return {
      sessions: all.sessions.slice(0, MOST),
      tickets: all.tickets.slice(0, MOST),
      files: files.hits.slice(0, MOST).map((hit) => fileHit(hit, pieces)),
      ...(recent && { recent }),
      more: [
        ...(all.sessions.length > MOST ? (['sessions'] as const) : []),
        ...(all.tickets.length > MOST ? (['tickets'] as const) : []),
        ...(files.more ? (['files'] as const) : [])
      ],
      ...(files.pending && { pending: true as const }),
      ...(board.unread && { unread: true as const })
    }
  }

  /**
   * Die Ansicht am Handy, wie der Agent dieses Projekts sie bekommt. Gehört sie zu einem anderen, bleiben nur Seite, Titel
   * und der Name des Projekts: keine Kennung und kein Ordner, mit denen er dort etwas suchte. Sie fehlt nie; was es nicht
   * mehr gibt, hatte der Nutzer trotzdem vor sich.
   */
  function viewIn(
    root: AbsolutePath,
    { project, at, title, item, ...place }: PhoneView,
    targets: readonly RemoteTarget[]
  ): MinimapView {
    const own = project?.id !== undefined && projectRoot(project.id) === root
    function itemIn({ id, ...shown }: NonNullable<PhoneView['item']>): NonNullable<MinimapView['item']> {
      const bare = { kind: shown.kind, title: titled(shown.title, shown.kind) }
      if (!own) return bare
      if (shown.kind !== 'session') return { ...shown, ...bare, ...(id !== undefined && { id }) }
      const session = targets.find((target) => idOf(target) === id)?.session
      return session ? { ...bare, id: session.id, title: titled(sessionTitle(session, untitled()), session.id) } : bare
    }
    return {
      ...{ kind: 'minimap-view', device: 'phone', title: titled(title, place.page), ...place },
      ...(item && { item: itemIn(item) }),
      seenAt: new Date(at).toISOString(),
      ...(own && { project: root }),
      ...(project && !own && { otherProject: titled(project.name, '–') })
    }
  }

  /** Was hinter den Kennungen steht, jetzt gelesen. */
  async function resolve(root: AbsolutePath, wanted: readonly RemoteMentionRef[] = []): Promise<Mentioned> {
    if (!wanted.length) return { value: { items: [], named: [] } }
    const has = (...kinds: RemoteMentionRef['kind'][]) => wanted.some(({ kind }) => kinds.includes(kind))
    const [targets, board] = await Promise.all([
      has('session', 'view') ? targetsIn(root) : [],
      has('ticket', 'feature', 'epic') ? places.board(root) : undefined
    ])
    const reads: Record<MinimapItemKind, (id: string) => Named | undefined | Promise<Named | undefined>> = {
      async file(id) {
        return (await places.isFile(root, id)) ? { id, title: id.slice(id.lastIndexOf('/') + 1), path: id } : undefined
      },
      session(id) {
        const session = targets.find((target) => idOf(target) === id)?.session
        return session && { id: session.id, title: sessionTitle(session, untitled()) }
      },
      epic: (id) => board?.epics.find((one) => one.id === id),
      feature: (id) => board?.features.find((one) => one.id === id),
      ticket(id) {
        const ticket = board?.tickets.find(({ path }) => path === id)
        return ticket && { id: `${ticket.feature}/${ticket.number}`, title: ticket.title, path: ticket.path }
      }
    }
    async function itemOf({ kind, id, view }: RemoteMentionRef): Promise<MinimapItem | MinimapView | undefined> {
      if (kind === 'view') return view && viewIn(root, view, targets)
      const found = await reads[kind](id)
      if (!found) return undefined
      const { path } = found
      const title = titled(found.title, found.id)
      return {
        kind: 'minimap-item',
        item: kind,
        id: found.id,
        title,
        ...(path !== undefined && { path }),
        project: root
      }
    }
    const items = await Promise.all(wanted.map(itemOf))
    const missing = wanted.filter((_, at) => !items[at])
    if (missing.length) return { reason: 'no-item', missing }
    const found = items.flatMap((item) => item ?? [])
    return { value: { items: found, named: wanted.map((ref, at) => ({ ...ref, title: found[at]!.title })) } }
  }
  return { find, resolve }
}
