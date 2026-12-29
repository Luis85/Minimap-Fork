/**
 * Verknüpft einen Chat mit dem, woran er arbeitet (remote-control/238), ohne eine Datei des Projekts zu ändern (265): Die
 * Verknüpfungen stehen in `LinkPlaces`. Nur eine, die schon in einer Datei steht, lässt sich nicht anders lösen als dort;
 * das nennt die Antwort vorher (`wouldChange`) und danach (`changed`). Welche der Agent des Chats setzte, merkt sich
 * `LinkMarks`. Eine Marke ohne Verknüpfung am Ziel gilt nicht mehr: Dort hat sie jemand gelöst.
 */
import type { LinkRefusal } from '../../shared/agent-api/operations/link-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { remoteText } from '../../shared/i18n/remote'
import type { RemoteLinked } from '../../shared/remote/about'
import {
  linkName,
  onlyMarked,
  sameLink,
  sharePlace,
  onBoard,
  type ChatLink,
  type LinkKind,
  type LinkRef
} from '../../shared/sessions/chat-links'
import type { LinkChat, LinkFailure, LinkMark, LinkTarget } from '../ports/chat-links'
import { inheritedTalks, type NativeSessions } from '../sessions'
import { askOnce } from './ask-once'
import { readDocument } from './documents'
import type { NativeItem, RemoteSources } from './sources'
import type { LinksRead } from './wake-links'

interface LinkOrder {
  link?: LinkRef | undefined
  replace?: boolean | undefined
  unlink?: LinkRef | undefined
}
interface LinkValue {
  links: ChatLink[]
  wouldReplace?: ChatLink[]
  /** Dateien des Projekts, die es ändern würde oder geändert hat. */
  wouldChange?: string[]
  changed?: string[]
}
type LinkAnswer = { value: LinkValue } | { reason: LinkRefusal }
/** Der Weg eines Agenten; der Chat steht im Token, nie in der Eingabe. */
export type LinkOwnChat = (order: LinkOrder & { environment: AbsolutePath; session: SessionId }) => Promise<LinkAnswer>

interface Read {
  targets: LinkTarget[]
  unread: LinkKind[]
  links: ChatLink[]
}

const chatOf = ({ snapshot: { sessionId, providerId, accountId } }: NativeItem): LinkChat => ({
  sessionId,
  providerId,
  accountId
})
const refOf = ({ kind, id }: LinkRef): LinkRef => ({ kind, id })

function shown({ kind, id, title, state }: LinkTarget, by: ChatLink['by']): ChatLink {
  return { kind, id, ...(title && { title }), ...(state && { state }), by }
}

/** Ein leerer Titel stand für keinen. */
const lostMark = ({ kind, id, title }: LinkMark) => ({ kind, id, ...(title && { title }) })

/** Was gilt: jede Verknüpfung am Ziel, dazu die Marken, deren Ziel fort oder gerade nicht zu lesen ist. */
function linksIn(
  { targets, unread }: Pick<Read, 'targets' | 'unread'>,
  marks: readonly LinkMark[],
  ids: readonly string[]
): ChatLink[] {
  const marked = (one: LinkRef) => marks.some((mark) => sameLink(mark, one))
  const carried = targets.filter((one) =>
    onlyMarked(one.kind) ? marked(one) : one.sessions.some((id) => ids.includes(id))
  )
  const strangers = carried.filter((one) => !marked(one))
  const renamed = new Map<LinkTarget, string>()
  const lost: ChatLink[] = []
  for (const mark of marks) {
    if (targets.some((one) => sameLink(one, mark))) continue
    if (unread.includes(mark.kind)) {
      lost.push({ ...lostMark(mark), by: 'agent' })
      continue
    }
    // Die Verknüpfung zieht mit ihrem Ziel um. Der gleiche Titel gehört dazu: Sonst gälte als die des
    // Agenten, was ein Mensch danach verknüpfte.
    const moved = strangers.find(({ kind, title }) => kind === mark.kind && title === mark.title && onBoard(kind))
    if (moved) renamed.set(moved, mark.id)
    else lost.push({ ...lostMark(mark), state: 'gone', by: 'agent' })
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
  /** Je Chat die geänderten Dateien, die sein Agent noch nicht erfuhr, etwa weil der Mensch erst später Ja sagte. */
  const unsaid = new Map<SessionId, Set<string>>()
  /** Woran der letzte Versuch je Chat scheiterte; das Ja des Menschen kommt womöglich erst nach dem Aufruf. */
  const failures = new Map<SessionId, LinkFailure>()

  function idsOf(item: NativeItem): SessionId[] {
    const { sessionId } = item.snapshot
    const listed = sessions.overview.list(item.entry.environment).sessions.find(({ id }) => id === sessionId)
    return [sessionId, ...(listed?.replaces ?? [])]
  }
  const marksOf = (ids: readonly string[]): LinkMark[] =>
    ids.flatMap((id) => marks.of(id)).filter((one, at, all) => all.findIndex((other) => sameLink(one, other)) === at)

  /** `human`: für den Menschen; ein Agent erfährt von Arbeitsständen nur, was er lesen darf. */
  async function read(item: NativeItem, human = false, options?: { follows: boolean }): Promise<Read> {
    const found = await places.targets(item.entry.environment, chatOf(item), human, options)
    const ids = idsOf(item)
    return { ...found, links: linksIn(found, marksOf(ids), ids) }
  }

  /** Die Datei, in der diese Verknüpfung steht; ohne eine merkt sie sich nur der Rechner. */
  function fileOf(item: NativeItem, targets: readonly LinkTarget[], link: LinkRef): string | undefined {
    const written = targets.find((one) => sameLink(one, link))?.written
    return written && idsOf(item).some((id) => written.sessions.includes(id)) ? written.file : undefined
  }
  const filesOf = (item: NativeItem, targets: readonly LinkTarget[], links: readonly ChatLink[]): string[] =>
    links.flatMap((link) => fileOf(item, targets, link) ?? [])
  const mayWrite = ({ snapshot }: NativeItem): boolean =>
    snapshot.phase === 'active' && snapshot.config.profile !== 'read-only'

  /** Ob es an einer Nachricht dieses Chats hing, auch an einer geerbten. */
  function mentionedIn({ entry }: NativeItem, target: LinkRef): boolean {
    const inherited = inheritedTalks((id) => {
      const found = sessions.find(entry.environment, id)
      return 'value' in found ? found.value.entry : undefined
    }, entry)
    return [...inherited.flatMap(({ turns }) => turns), ...entry.conversation.history].some(({ references = [] }) =>
      references.some((ref) => ref.kind === 'minimap-item' && ref.item === target.kind && ref.id === target.id)
    )
  }

  /** Die Marken nach einer Änderung, ohne solche, deren Verknüpfung ein Mensch löste. */
  function mark(item: NativeItem, links: readonly ChatLink[], add?: LinkTarget): boolean {
    const own = [...links.filter(({ by }) => by === 'agent'), ...(add ? [add] : [])]
    const { sessionId } = item.snapshot
    if (
      !marks.save(
        sessionId,
        own.map(({ kind, id, title = '' }) => ({ kind, id, title }))
      )
    )
      return false
    // Sonst gälte unter einer früheren Kennung weiter, was hier gelöst ist.
    return idsOf(item).every((id) => id === sessionId || !marks.of(id).length || marks.save(id, []))
  }

  /** `tell`: Der Agent löst es und erfährt, welche Datei sich änderte. */
  async function remove(
    item: NativeItem,
    targets: readonly LinkTarget[],
    link: ChatLink,
    tell: boolean
  ): Promise<LinkFailure | undefined> {
    // An einem Ziel, das es nicht mehr gibt, ist nichts zu lösen.
    if (link.state === 'gone') return undefined
    const file = fileOf(item, targets, link)
    const failure = await places.unlink(item.entry.environment, refOf(link), idsOf(item))
    if (failure) return failure
    const { sessionId } = item.snapshot
    if (tell && file !== undefined) unsaid.set(sessionId, (unsaid.get(sessionId) ?? new Set()).add(file))
    return undefined
  }

  /** Verknüpft und löst erst danach, was es ersetzt: Scheitert etwas, geht keine Verknüpfung verloren. */
  async function connect(
    item: NativeItem,
    target: LinkTarget,
    replaced: readonly ChatLink[]
  ): Promise<LinkFailure | undefined> {
    return serially(item.snapshot.sessionId, async () => {
      const now = await read(item)
      if (now.links.some((one) => sameLink(one, target))) return undefined
      const others = now.links.filter((one) => replaced.some((other) => sameLink(one, other)))
      // Zuerst die Marke: Ohne Verknüpfung am Ziel gilt sie nicht, eine Verknüpfung ohne Marke gälte als die des Menschen.
      if (!mark(item, now.links, target)) return 'unavailable'
      const failure = await places.link(item.entry.environment, refOf(target), chatOf(item))
      if (failure) return failure
      for (const other of others) {
        const left = await remove(item, now.targets, other, true)
        if (left) return left
      }
      const past = ({ kind, state }: ChatLink) => state === 'gone' && sharePlace(kind, target.kind)
      const rest = now.links.filter((one) => !others.includes(one) && !past(one))
      return mark(item, rest, target) ? undefined : 'unavailable'
    })
  }

  async function disconnect(item: NativeItem, target: LinkRef, tell = false): Promise<LinkFailure | undefined> {
    return serially(item.snapshot.sessionId, async () => {
      const { links, targets } = await read(item)
      const link = links.find((one) => sameLink(one, target))
      if (!link) return undefined
      const failure = await remove(item, targets, link, tell)
      if (failure) return failure
      const rest = links.filter((one) => one !== link)
      return mark(item, rest) ? undefined : 'unavailable'
    })
  }

  const named = ({ kind, id, title }: ChatLink | LinkTarget): string =>
    [linkName(words().kinds[kind], { kind, id }, title), title].filter(Boolean).join(': ')

  /** Tut es sofort oder, wenn eine Verknüpfung des Menschen betroffen ist, nach seinem Ja. */
  async function settle(
    item: NativeItem,
    question: string | undefined,
    work: () => Promise<LinkFailure | undefined>,
    done: (now: Read) => boolean
  ): Promise<LinkAnswer> {
    const { sessionId } = item.snapshot
    failures.delete(sessionId)
    async function run(): Promise<boolean> {
      const failure = await work()
      if (failure) failures.set(sessionId, failure)
      return !failure
    }
    const outcome =
      question === undefined ? ((await run()) ? 'approved' : 'unavailable') : await ask(item, question, run)
    if (outcome === 'unavailable') return { reason: failures.get(sessionId) ?? outcome }
    if (outcome !== 'approved') return { reason: outcome }
    const now = await read(item)
    // Beantwortet war womöglich eine andere, noch offene Bitte dieses Chats.
    return done(now) ? { value: { links: now.links } } : { reason: 'pending' }
  }

  async function link(item: NativeItem, target: LinkRef, replace: boolean): Promise<LinkAnswer> {
    const { targets, unread, links } = await read(item)
    const found = targets.find((one) => sameLink(one, target))
    if (!found && unread.includes(target.kind)) return { reason: 'unavailable' }
    if (!found)
      return { reason: (await places.onlyInWorktree(item.entry.environment, target)) ? 'not-merged' : 'not-found' }
    if (links.some((one) => sameLink(one, target))) return { value: { links } }
    const others = links.filter(({ kind, state }) => sharePlace(kind, target.kind) && state !== 'gone')
    const files = filesOf(item, targets, others)
    if (files.length && !mayWrite(item)) return { reason: 'read-only' }
    if (others.length && !replace)
      return { value: { links, wouldReplace: others, ...(files.length && { wouldChange: files }) } }
    const theirs = others.filter(({ by }) => by === 'human')
    const question = theirs.length
      ? words().replace(theirs.map(named).join(', '), named(found))
      : found.read && words().source(named(found))
    return settle(
      item,
      question,
      () => connect(item, found, others),
      (now) => now.links.some((one) => sameLink(one, target))
    )
  }

  async function unlink(item: NativeItem, target: LinkRef): Promise<LinkAnswer> {
    const { links, targets } = await read(item)
    const link = links.find((one) => sameLink(one, target))
    if (!link) return { value: { links } }
    if (fileOf(item, targets, link) !== undefined && !mayWrite(item)) return { reason: 'read-only' }
    return settle(
      item,
      link.by === 'human' ? words().remove(named(link)) : undefined,
      () => disconnect(item, target, true),
      (now) => !now.links.some((one) => sameLink(one, target))
    )
  }

  /** Nennt dem Agenten einmal, welche Dateien sich dabei änderten. */
  function told(session: SessionId, answer: LinkAnswer): LinkAnswer {
    const files = unsaid.get(session)
    if (!files || !('value' in answer)) return answer
    unsaid.delete(session)
    return { value: { ...answer.value, changed: [...files] } }
  }

  const own: LinkOwnChat = async ({ environment, session, ...order }) => {
    const found = sessions.find(environment, session)
    if ('reason' in found) return { reason: 'no-own-chat' }
    if (order.link && order.unlink) return { reason: 'one-at-a-time' }
    try {
      const item = found.value
      const answer = order.link
        ? await link(item, normal(order.link, environment), order.replace === true)
        : order.unlink
          ? await unlink(item, normal(order.unlink, environment))
          : { value: { links: (await read(item)).links } }
      return told(session, answer)
    } catch (error) {
      sources.log.error('remote-control.chat-links', error)
      return { reason: 'unavailable' }
    }
  }
  return {
    own,
    /**
     * Für das Handy; scheitert das Lesen, ist nichts bekannt. Es fragt bei jedem Öffnen eines Chats: Alle Worktrees neu
     * zu lesen, dauerte länger, als das Handy wartet.
     */
    async of(item: NativeItem): Promise<ChatLink[] | undefined> {
      try {
        return (await read(item, true, { follows: true })).links
      } catch (error) {
        sources.log.error('remote-control.chat-links', error)
        return undefined
      }
    },
    /**
     * Für die Abos (239): was der Agent sieht, und worüber gerade nichts bekannt ist. Sie fragen jede Minute; alle
     * Worktrees neu zu lesen, hielt mit dreißig davon den Hauptprozess jedes Mal zehn Sekunden auf (313).
     */
    async known(item: NativeItem): Promise<LinksRead | undefined> {
      try {
        const { targets, unread, links } = await read(item, false, { follows: true })
        const at = (link: ChatLink) => targets.find((one) => sameLink(one, link))?.at
        return { unread, links: links.map((link) => ({ ...link, at: at(link) })) }
      } catch (error) {
        sources.log.error('remote-control.chat-links', error)
        return undefined
      }
    },
    /** Der Text eines Ziels, nur wenn dieser Chat damit verknüpft ist oder jemand es darin anhängte (246). */
    async look(
      item: NativeItem,
      target: LinkRef
    ): Promise<{ read: RemoteLinked; sessions: readonly string[] } | undefined> {
      const { environment } = item.entry
      const { links, targets } = await read(item, true, { follows: true })
      const attached = mentionedIn(item, target) ? targets.find((one) => sameLink(one, target)) : undefined
      const link = links.find((one) => sameLink(one, target)) ?? attached
      const source = link && link.state !== 'gone' && (await places.sourceOf(environment, refOf(link)))
      if (!source) return undefined
      const found = 'entry' in source ? await readDocument(sources.files, source, link.title ?? link.id) : source
      return found && { read: found, sessions: targets.find((one) => sameLink(one, target))?.sessions ?? [] }
    },
    /** Der Mensch löst am Handy, gleich wer sie setzte. */
    disconnect: (item: NativeItem, target: LinkRef): Promise<boolean> =>
      disconnect(item, target).then((failure) => !failure)
  }
}
export type ChatLinks = ReturnType<typeof linkedChats>

/** Wie Agenten Ziele schreiben: `#372`, `sessions/4` und ein Worktree mit seinem ganzen Weg. */
export function normal({ kind, id }: LinkRef, root: AbsolutePath): LinkRef {
  if (kind === 'pull-request') return { kind, id: id.replace(/^#/, '') }
  if (kind === 'worktree') {
    const inside = id.startsWith(`${root}/`) || id.startsWith(`${root}\\`) ? id.slice(root.length + 1) : id
    return { kind, id: inside.replace(/^\.\//, '').replace(/(.)\/$/, '$1') }
  }
  if (kind === 'ticket') return { kind, id: id.replace(/\/(\d)$/, '/0$1') }
  return { kind, id }
}
