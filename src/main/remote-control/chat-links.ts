/**
 * Verknüpft einen Chat mit dem, woran er arbeitet (remote-control/238). Die Verknüpfungen stehen dort, wo sie der Mensch
 * auch setzt (`LinkPlaces`); welche der Agent des Chats setzte, merkt sich `LinkMarks` auf dem Rechner. Eine Marke ohne
 * Verknüpfung am Ziel gilt nicht mehr: Dort hat sie jemand gelöst.
 */
import type { LinkRefusal } from '../../shared/agent-api/operations/link-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { remoteText } from '../../shared/i18n/remote'
import type { RemoteLinked } from '../../shared/remote/about'
import { sameLink, sharesPlace, type ChatLink, type LinkKind, type LinkRef } from '../../shared/sessions/chat-links'
import type { LinkMark, LinkTarget } from '../ports/chat-links'
import type { NativeSessions } from '../sessions'
import { askOnce } from './ask-once'
import { readDocument } from './documents'
import type { NativeItem, RemoteSources } from './sources'

interface LinkOrder {
  link?: LinkRef | undefined
  replace?: boolean | undefined
  unlink?: LinkRef | undefined
}
type LinkAnswer = { value: { links: ChatLink[]; wouldReplace?: ChatLink[] } } | { reason: LinkRefusal }
/** Der Weg eines Agenten; der Chat steht im Token, nie in der Eingabe. */
export type LinkOwnChat = (order: LinkOrder & { environment: AbsolutePath; session: SessionId }) => Promise<LinkAnswer>

interface Read {
  targets: LinkTarget[]
  unread: LinkKind[]
  links: ChatLink[]
}

const refOf = ({ kind, id }: LinkRef): LinkRef => ({ kind, id })

function shown({ kind, id, title, state }: LinkTarget, by: ChatLink['by']): ChatLink {
  return { kind, id, title, ...(state && { state }), by }
}

/** Was gilt: jede Verknüpfung am Ziel, dazu die Marken, deren Ziel fort oder gerade nicht zu lesen ist. */
function linksIn(
  { targets, unread }: Pick<Read, 'targets' | 'unread'>,
  marks: readonly LinkMark[],
  ids: readonly string[]
): ChatLink[] {
  const carried = targets.filter(({ sessions }) => sessions.some((id) => ids.includes(id)))
  const marked = (one: LinkRef) => marks.some((mark) => sameLink(mark, one))
  const strangers = carried.filter((one) => !marked(one))
  const renamed = new Map<LinkTarget, string>()
  const lost: ChatLink[] = []
  for (const mark of marks) {
    if (targets.some((one) => sameLink(one, mark))) continue
    if (unread.includes(mark.kind)) {
      lost.push({ ...mark, by: 'agent' })
      continue
    }
    // Die Session steht in der Datei des Ziels und zieht mit ihr um. Der gleiche Titel gehört dazu: Sonst gälte als die des
    // Agenten, was ein Mensch danach verknüpfte.
    const moved = strangers.find(({ kind, title }) => kind === mark.kind && title === mark.title && sharesPlace(kind))
    if (moved) renamed.set(moved, mark.id)
    else lost.push({ ...mark, state: 'gone', by: 'agent' })
  }
  return [
    ...carried.map((one) => {
      const was = renamed.get(one)
      return { ...shown(one, marked(one) || was !== undefined ? 'agent' : 'human'), ...(was !== undefined && { was }) }
    }),
    ...lost
  ]
}

export function linkedChats(
  sessions: NativeSessions,
  sources: Pick<RemoteSources, 'clock' | 'log' | 'files' | 'links'>
) {
  const { places, marks, serially } = sources.links
  const ask = askOnce('links', sources)
  const words = () => remoteText(processLanguage()).linked

  function idsOf(item: NativeItem): SessionId[] {
    const { sessionId } = item.snapshot
    const listed = sessions.overview.list(item.entry.environment).sessions.find(({ id }) => id === sessionId)
    return [sessionId, ...(listed?.replaces ?? [])]
  }
  const marksOf = (ids: readonly string[]): LinkMark[] =>
    ids.flatMap((id) => marks.of(id)).filter((one, at, all) => all.findIndex((other) => sameLink(one, other)) === at)

  async function read(item: NativeItem): Promise<Read> {
    const found = await places.targets(item.entry.environment)
    const ids = idsOf(item)
    return { ...found, links: linksIn(found, marksOf(ids), ids) }
  }

  /** Die Marken nach einer Änderung, ohne solche, deren Verknüpfung ein Mensch löste. */
  function mark(item: NativeItem, links: readonly ChatLink[], add?: LinkTarget): boolean {
    const own = [...links.filter(({ by }) => by === 'agent'), ...(add ? [add] : [])]
    return marks.save(
      item.snapshot.sessionId,
      own.map(({ kind, id, title = '' }) => ({ kind, id, title }))
    )
  }

  async function remove(item: NativeItem, link: ChatLink): Promise<boolean> {
    // An einem Ziel, das es nicht mehr gibt, ist nichts zu lösen.
    if (link.state === 'gone') return true
    return places.unlink(item.entry.environment, refOf(link), idsOf(item))
  }

  /** Verknüpft und löst erst danach, was es ersetzt: Scheitert etwas, geht keine Verknüpfung verloren. */
  async function connect(item: NativeItem, target: LinkTarget, replaced: readonly ChatLink[]): Promise<boolean> {
    return serially(item.snapshot.sessionId, async () => {
      const now = await read(item)
      if (now.links.some((one) => sameLink(one, target))) return true
      const others = now.links.filter((one) => replaced.some((other) => sameLink(one, other)))
      // Zuerst die Marke: Ohne Verknüpfung am Ziel gilt sie nicht, eine Verknüpfung ohne Marke gälte als die des Menschen.
      if (!mark(item, now.links, target)) return false
      if (!(await places.link(item.entry.environment, refOf(target), item.snapshot.sessionId))) return false
      for (const other of others) if (!(await remove(item, other))) return false
      const past = ({ kind, state }: ChatLink) => state === 'gone' && sharesPlace(kind) && sharesPlace(target.kind)
      const rest = now.links.filter((one) => !others.includes(one) && !past(one))
      return mark(item, rest, target)
    })
  }

  async function disconnect(item: NativeItem, target: LinkRef): Promise<boolean> {
    return serially(item.snapshot.sessionId, async () => {
      const { links } = await read(item)
      const link = links.find((one) => sameLink(one, target))
      if (!link) return true
      const removed = await remove(item, link)
      return (
        removed &&
        mark(
          item,
          links.filter((one) => one !== link)
        )
      )
    })
  }

  const named = ({ kind, id, title }: ChatLink | LinkTarget): string =>
    [`${words().kinds[kind]} ${kind === 'pull-request' && /^\d+$/.test(id) ? `#${id}` : id}`, title]
      .filter(Boolean)
      .join(': ')

  /** Tut es sofort oder, wenn eine Verknüpfung des Menschen betroffen ist, nach seinem Ja. */
  async function settle(
    item: NativeItem,
    question: string | undefined,
    work: () => Promise<boolean>,
    done: (now: Read) => boolean
  ): Promise<LinkAnswer> {
    const outcome =
      question === undefined ? ((await work()) ? 'approved' : 'unavailable') : await ask(item, question, work)
    if (outcome !== 'approved') return { reason: outcome }
    const now = await read(item)
    // Beantwortet war womöglich eine andere, noch offene Bitte dieses Chats.
    return done(now) ? { value: { links: now.links } } : { reason: 'pending' }
  }

  async function link(item: NativeItem, target: LinkRef, replace: boolean): Promise<LinkAnswer> {
    const { targets, unread, links } = await read(item)
    const found = targets.find((one) => sameLink(one, target))
    if (!found) return { reason: unread.includes(target.kind) ? 'unavailable' : 'not-found' }
    if (links.some((one) => sameLink(one, target))) return { value: { links } }
    const { snapshot } = item
    if (sharesPlace(target.kind) && (snapshot.phase !== 'active' || snapshot.config.profile === 'read-only'))
      return { reason: 'read-only' }
    const others = sharesPlace(target.kind)
      ? links.filter(({ kind, state }) => sharesPlace(kind) && state !== 'gone')
      : []
    if (others.length && !replace) return { value: { links, wouldReplace: others } }
    const theirs = others.filter(({ by }) => by === 'human')
    const question = theirs.length ? words().replace(theirs.map(named).join(', '), named(found)) : undefined
    return settle(
      item,
      question,
      () => connect(item, found, others),
      (now) => now.links.some((one) => sameLink(one, target))
    )
  }

  async function unlink(item: NativeItem, target: LinkRef): Promise<LinkAnswer> {
    const { links } = await read(item)
    const link = links.find((one) => sameLink(one, target))
    if (!link) return { value: { links } }
    const { snapshot } = item
    const writes = sharesPlace(link.kind) && link.state !== 'gone'
    if (writes && (snapshot.phase !== 'active' || snapshot.config.profile === 'read-only'))
      return { reason: 'read-only' }
    return settle(
      item,
      link.by === 'human' ? words().remove(named(link)) : undefined,
      () => disconnect(item, target),
      (now) => !now.links.some((one) => sameLink(one, target))
    )
  }

  const own: LinkOwnChat = async ({ environment, session, ...order }) => {
    const found = sessions.find(environment, session)
    if ('reason' in found) return { reason: 'no-own-chat' }
    if (order.link && order.unlink) return { reason: 'one-at-a-time' }
    try {
      if (order.link) return await link(found.value, normal(order.link), order.replace === true)
      if (order.unlink) return await unlink(found.value, normal(order.unlink))
      return { value: { links: (await read(found.value)).links } }
    } catch (error) {
      sources.log.error('remote-control.chat-links', error)
      return { reason: 'unavailable' }
    }
  }
  return {
    own,
    /** Für das Handy; scheitert das Lesen, ist nichts bekannt. */
    async of(item: NativeItem): Promise<ChatLink[] | undefined> {
      try {
        return (await read(item)).links
      } catch (error) {
        sources.log.error('remote-control.chat-links', error)
        return undefined
      }
    },
    /** Der Text eines Ziels, nur wenn dieser Chat damit verknüpft ist. */
    async look(item: NativeItem, target: LinkRef): Promise<RemoteLinked | undefined> {
      const { environment } = item.entry
      const link = (await read(item)).links.find((one) => sameLink(one, target))
      const source = link && link.state !== 'gone' && (await places.sourceOf(environment, refOf(link)))
      if (!source) return undefined
      return 'entry' in source ? readDocument(sources.files, source, link.title ?? link.id) : source
    },
    /** Der Mensch löst am Handy, gleich wer sie setzte. */
    disconnect
  }
}
export type ChatLinks = ReturnType<typeof linkedChats>

/** Wie Agenten Ziele schreiben: `#372` und `sessions/4`. */
function normal({ kind, id }: LinkRef): LinkRef {
  if (kind === 'pull-request') return { kind, id: id.replace(/^#/, '') }
  if (kind === 'ticket') return { kind, id: id.replace(/\/(\d)$/, '/0$1') }
  return { kind, id }
}
