/**
 * Verknüpft einen Chat mit dem, woran er arbeitet (remote-control/238), viele Ziele in einem Zug (536), ohne eine Datei
 * des Projekts zu ändern (265): Die Verknüpfungen stehen in `LinkPlaces`. Nur eine, die schon in einer Datei steht, lässt
 * sich nicht anders lösen als dort; das nennt die Antwort danach (`changed`). Welche der Agent des Chats setzte, merkt
 * sich `LinkMarks`. Eine Marke ohne Verknüpfung am Ziel gilt nicht mehr: Dort hat sie jemand gelöst.
 */
import type { LinkRefusal } from '../../shared/agent-api/operations/link-your-own-chat'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RemoteLinked } from '../../shared/remote/about'
import {
  linkKey,
  onlyOne,
  sameLink,
  type ChatLink,
  type LinkRef,
  type LinkResult,
  type LinkWish,
  type TargetRefusal
} from '../../shared/sessions/chat-links'
import type { LinkChat, LinkFailure, LinkMark, LinkTarget } from '../ports/chat-links'
import { inheritedTalks, type NativeSessions } from '../sessions'
import { askOnce } from './ask-once'
import { readDocument } from './documents'
import type { NativeItem, RemoteSources } from './sources'
import { linksIn, type LinksNow } from './links-in'
import {
  keyOf,
  linkQuestion,
  overtaken,
  plannedLinks,
  reached,
  withoutSuccessor,
  type LinkChanges,
  type LinkStep,
  type PlannedLink
} from './link-steps'
import type { LinksRead } from './wake-links'

interface LinkOrder {
  link?: LinkWish | readonly LinkWish[] | undefined
  replace?: boolean | undefined
  unlink?: LinkRef | readonly LinkRef[] | undefined
}
interface LinkValue {
  links: ChatLink[]
  /** Je Ziel, wenn der Auftrag eine Liste nennt. */
  results?: LinkResult[]
  wouldReplace?: ChatLink[]
  /** Dateien des Projekts, die es geändert hat. */
  changed?: string[]
}
type LinkAnswer = { value: LinkValue } | { reason: LinkRefusal }
/** Der Weg eines Agenten; der Chat steht im Token, nie in der Eingabe. */
export type LinkOwnChat = (order: LinkOrder & { environment: AbsolutePath; session: SessionId }) => Promise<LinkAnswer>

const chatOf = ({ snapshot: { sessionId, providerId, accountId } }: NativeItem): LinkChat => ({
  sessionId,
  providerId,
  accountId
})
const refOf = ({ kind, id }: LinkRef): LinkRef => ({ kind, id })
const listOf = <T extends LinkRef>(one: T | readonly T[] | undefined): readonly T[] =>
  one === undefined ? [] : 'kind' in one ? [one] : one

export function linkedChats(
  sessions: NativeSessions,
  sources: Pick<RemoteSources, 'clock' | 'log' | 'files' | 'links'>
) {
  const { places, marks, serially } = sources.links
  const ask = askOnce('links', sources)
  /** Je Chat die geänderten Dateien, die sein Agent noch nicht erfuhr, etwa weil der Mensch erst später Ja sagte. */
  const unsaid = new Map<SessionId, Set<string>>()
  /** Woran der letzte Versuch je Chat und Ziel scheiterte; das Ja des Menschen kommt womöglich erst nach dem Aufruf. */
  const failures = new Map<SessionId, Map<string, TargetRefusal>>()

  const listOfSessions = ({ entry }: NativeItem) => sessions.overview.list(entry.environment).sessions
  /** `all`: die schon gelesene Sessionliste seines Projekts. */
  function idsOf(item: NativeItem, all = listOfSessions(item)): SessionId[] {
    const { sessionId } = item.snapshot
    const listed = all.find(({ id }) => id === sessionId)
    return [sessionId, ...(listed?.replaces ?? [])]
  }
  const marksOf = (ids: readonly string[]): LinkMark[] =>
    ids.flatMap((id) => marks.of(id)).filter((one, at, all) => all.findIndex((other) => sameLink(one, other)) === at)

  /** `human`: für den Menschen; ein Agent erfährt von Arbeitsständen nur, was er lesen darf. */
  async function read(item: NativeItem, human = false, options?: { follows: boolean }): Promise<LinksNow> {
    const found = await places.targets(item.entry.environment, chatOf(item), human, options)
    const ids = idsOf(item)
    return { ...found, links: linksIn(found, marksOf(ids), ids) }
  }

  /** Die Datei, in der diese Verknüpfung steht; ohne eine merkt sie sich nur der Rechner. */
  function fileOf(item: NativeItem, targets: readonly LinkTarget[], link: LinkRef): string | undefined {
    const written = targets.find((one) => sameLink(one, link))?.written
    return written && idsOf(item).some((id) => written.sessions.includes(id)) ? written.file : undefined
  }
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
  function mark(item: NativeItem, links: readonly ChatLink[], add: readonly LinkTarget[] = []): boolean {
    const own = [...links.filter(({ by }) => by === 'agent'), ...add]
    const { sessionId } = item.snapshot
    const saved = marks.save(
      sessionId,
      own.map(({ kind, id, title = '' }) => ({ kind, id, title }))
    )
    // Sonst gälte unter einer früheren Kennung weiter, was hier gelöst ist.
    return saved && idsOf(item).every((id) => id === sessionId || !marks.of(id).length || marks.save(id, []))
  }

  /** Löst diese und nennt, was nicht ging. `tell`: Der Agent löst es und erfährt, welche Dateien sich änderten. */
  async function remove(
    item: NativeItem,
    targets: readonly LinkTarget[],
    links: readonly ChatLink[],
    tell: boolean
  ): Promise<Map<ChatLink, LinkFailure>> {
    // An einem Ziel, das es nicht mehr gibt, ist nichts zu lösen.
    const there = links.filter(({ state }) => state !== 'gone')
    const files = there.map((link) => fileOf(item, targets, link))
    const outcomes = there.length ? await places.unlink(item.entry.environment, there.map(refOf), idsOf(item)) : []
    const { sessionId } = item.snapshot
    const failed = new Map<ChatLink, LinkFailure>()
    there.forEach((link, at) => {
      const [failure, file] = [outcomes[at], files[at]]
      if (failure) failed.set(link, failure)
      else if (tell && file !== undefined) unsaid.set(sessionId, (unsaid.get(sessionId) ?? new Set()).add(file))
    })
    return failed
  }

  /** Verknüpft und löst erst danach, auch was es ersetzt: Scheitert etwas, geht keine Verknüpfung verloren. */
  const carryOut = (item: NativeItem, steps: readonly LinkStep[], tell: boolean): Promise<Map<string, TargetRefusal>> =>
    serially(item.snapshot.sessionId, async () => {
      const failed = new Map<string, TargetRefusal>()
      const now = await read(item)
      const wished = steps.filter((step) => !reached(step, now.links))
      const late = overtaken(wished, now.links)
      for (const [step, reason] of late) failed.set(keyOf(step), reason)
      const open = wished.filter((step) => !late.has(step))
      if (!open.length) return failed
      const wanted = open.flatMap((step) => (step.how === 'link' ? [step] : []))
      const fresh = wanted.filter(({ wish }) => !now.links.some((one) => sameLink(one, wish)))
      const marked = fresh.map(({ target }) => target)
      // Zuerst die Marke: Ohne Verknüpfung am Ziel gilt sie nicht, eine Verknüpfung ohne Marke gälte als die des Menschen.
      if (marked.length && !mark(item, now.links, marked))
        return new Map([...failed, ...open.map((step) => [keyOf(step), 'unavailable'] as const)])
      const outcomes = wanted.length
        ? await places.link(
            item.entry.environment,
            wanted.map(({ wish }) => wish),
            chatOf(item)
          )
        : []
      const made = wanted.filter((step, at) => {
        const failure = outcomes[at]
        if (failure) failed.set(keyOf(step), failure)
        return !failure
      })
      const old = now.links.filter((one) => made.some(({ replaces }) => replaces.some((other) => sameLink(one, other))))
      const held = withoutSuccessor(wished, failed)
      for (const [step, reason] of held) failed.set(keyOf(step), reason)
      const asked = now.links.filter((one) =>
        open.some((step) => step.how === 'unlink' && !held.has(step) && sameLink(step.link, one))
      )
      const left = await remove(item, now.targets, [...asked, ...old.filter((one) => !asked.includes(one))], tell)
      for (const [link, failure] of left) {
        const step = made.find(({ replaces }) => replaces.some((other) => sameLink(link, other)))
        failed.set(step ? keyOf(step) : linkKey(link), failure)
      }
      // Den einen Platz hat jetzt ein anderer; was dort fort ist, sagt nichts mehr.
      const past = ({ kind, state }: ChatLink) =>
        state === 'gone' && onlyOne(kind) && made.some(({ wish }) => wish.kind === kind)
      const rest = now.links.filter((one) => left.has(one) || !(asked.includes(one) || old.includes(one) || past(one)))
      const kept = made.filter((step) => fresh.includes(step)).map(({ target }) => target)
      if (!mark(item, rest, kept)) for (const step of open) failed.set(keyOf(step), 'unavailable')
      return failed
    })

  /**
   * Tut sofort, was frei ist, und fragt den Menschen einmal nach allem, was seine Verknüpfungen betrifft. `failed`: warum
   * ein Schritt nicht geschah.
   */
  async function settle(
    item: NativeItem,
    plan: readonly PlannedLink[]
  ): Promise<(step: LinkStep) => TargetRefusal | undefined> {
    const { sessionId } = item.snapshot
    const steps = plan.flatMap((one) => ('step' in one ? [one] : []))
    const asks = steps.flatMap(({ step, ask }) => (ask ? [{ step, ask }] : []))
    failures.delete(sessionId)
    async function run(some: readonly LinkStep[]): Promise<boolean> {
      const failed = await carryOut(item, some, true)
      failures.set(sessionId, new Map([...(failures.get(sessionId) ?? []), ...failed]))
      return true
    }
    const free = steps.filter(({ ask }) => !ask).map(({ step }) => step)
    if (free.length) await run(free)
    const answer = asks.length
      ? await ask(item, linkQuestion(asks), () => run(asks.map(({ step }) => step)))
      : 'approved'
    return (step) =>
      failures.get(sessionId)?.get(keyOf(step)) ??
      (answer !== 'approved' && asks.some((one) => one.step === step) ? answer : undefined)
  }

  /** `one`: Der Auftrag nennt ein Ziel, keine Liste; dann steht sein Grund für die ganze Antwort. */
  async function change(item: NativeItem, changes: LinkChanges, one: boolean): Promise<LinkAnswer> {
    const before = await read(item)
    const locked = (link: ChatLink) => !mayWrite(item) && fileOf(item, before.targets, link) !== undefined
    const plan = await unmerged(item, plannedLinks(before, changes, locked))
    const steps = plan.some((planned) => 'step' in planned)
    const failed = steps ? await settle(item, plan) : () => undefined
    const { links } = steps ? await read(item) : before
    const results = plan.map((planned): LinkResult => {
      const { kind, id } = planned.ref
      if ('outcome' in planned) return { kind, id, outcome: planned.outcome }
      if ('reason' in planned) return { kind, id, reason: planned.reason }
      const reason = failed(planned.step)
      if (reason) return { kind, id, reason }
      // Beantwortet war womöglich eine andere, noch offene Bitte dieses Chats.
      if (!reached(planned.step, links)) return { kind, id, reason: 'pending' }
      return { kind, id, outcome: planned.step.how === 'link' ? 'linked' : 'unlinked' }
    })
    const inWay = plan.flatMap((planned) => ('reason' in planned ? (planned.inWay ?? []) : []))
    const wouldReplace = inWay.length > 0 && { wouldReplace: [...new Set(inWay)] }
    const [first] = results
    if (one && first && 'reason' in first && first.reason !== 'occupied' && first.reason !== 'both')
      return { reason: first.reason }
    return { value: { links, ...wouldReplace, ...(!one && { results }) } }
  }

  /** Unterscheidet, was es erst in einem Worktree gibt, von Unbekanntem (264). */
  async function unmerged(item: NativeItem, plan: PlannedLink[]): Promise<PlannedLink[]> {
    const unknown = plan.filter((one) => 'reason' in one && one.reason === 'not-found')
    if (!unknown.length) return plan
    const there = await places.onlyInWorktree(
      item.entry.environment,
      unknown.map(({ ref }) => refOf(ref))
    )
    return plan.map((one) => (there[unknown.indexOf(one)] ? { ref: one.ref, reason: 'not-merged' } : one))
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
    const { link, unlink, replace = false } = order
    const many = Array.isArray(link) || Array.isArray(unlink)
    if (link && unlink && !many) return { reason: 'one-at-a-time' }
    try {
      const item = found.value
      if (!link && !unlink) return told(session, { value: { links: (await read(item)).links } })
      const spelled = <T extends LinkRef>(one: T): T => ({ ...one, ...normal(one, environment) })
      const changes = { link: listOf(link).map(spelled), unlink: listOf(unlink).map(spelled), replace }
      return told(session, await change(item, changes, !many))
    } catch (error) {
      sources.log.error('remote-control.chat-links', error)
      return { reason: 'unavailable' }
    }
  }
  /** Dasselbe wie `of` für mehrere Chats eines Projekts: Die Ziele liest es nur einmal (536). */
  async function ofEach(items: readonly NativeItem[]): Promise<ChatLink[][] | undefined> {
    const [first] = items
    if (!first) return []
    try {
      const found = await places.targets(first.entry.environment, chatOf(first), true, { follows: true })
      const all = listOfSessions(first)
      return items.map((item) => {
        const ids = idsOf(item, all)
        return linksIn(found, marksOf(ids), ids)
      })
    } catch (error) {
      sources.log.error('remote-control.chat-links', error)
      return undefined
    }
  }
  return {
    own,
    /**
     * Für das Handy; scheitert das Lesen, ist nichts bekannt. Es fragt bei jedem Öffnen eines Chats: Alle Worktrees neu
     * zu lesen, dauerte länger, als das Handy wartet.
     */
    of: async (item: NativeItem): Promise<ChatLink[] | undefined> => (await ofEach([item]))?.[0],
    ofEach,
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
    async disconnect(item: NativeItem, target: LinkRef): Promise<boolean> {
      const link: ChatLink = { ...refOf(target), by: 'human' }
      return !(await carryOut(item, [{ how: 'unlink', link }], false)).size
    }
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
