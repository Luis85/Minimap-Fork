/**
 * Was ein Auftrag an den Verknüpfungen eines Chats zu tun hat (remote-control/238, 536): je Ziel entweder schon das
 * Ergebnis oder ein Schritt, und welche Schritte zuerst der Mensch erlaubt. Hier geschieht noch nichts.
 */
import { processLanguage } from '../../shared/i18n/current'
import { remoteText } from '../../shared/i18n/remote'
import {
  linkKey,
  linkName,
  MAX_CHAT_LINKS,
  onlyOne,
  sameLink,
  type ChatLink,
  type LinkOutcome,
  type LinkRef,
  type LinkWish,
  type TargetRefusal
} from '../../shared/sessions/chat-links'
import type { LinkTarget } from '../ports/chat-links'
import type { LinksNow } from './links-in'

export interface LinkChanges {
  link: readonly LinkWish[]
  unlink: readonly LinkRef[]
  replace: boolean
}
export type LinkStep =
  /** `replaces`: was erst danach gelöst wird. */
  { how: 'link'; wish: LinkWish; target: LinkTarget; replaces: readonly ChatLink[] } | { how: 'unlink'; link: ChatLink }
interface Ask {
  /** Die ganze Frage, wenn es die einzige ist, und ihre Zeile unter mehreren. */
  alone: string
  line: string
}
export type PlannedLink = { ref: LinkRef } & (
  | { outcome: LinkOutcome }
  /** `inWay`: der andere Arbeitsstand bei `occupied`. */
  | { reason: TargetRefusal; inWay?: readonly ChatLink[] }
  | { step: LinkStep; ask?: Ask }
)

/** Länger wird der Name eines Ziels in einer Frage nicht. */
const NAME_LENGTH = 240
const words = () => remoteText(processLanguage()).linked

/** Ein Ziel in einer Zeile, auch wenn sein Titel Umbrüche trägt: Je Zeile steht in der Frage genau eines. */
function named({ kind, id, title }: ChatLink | LinkTarget): string {
  const name = [linkName(words().kinds[kind], { kind, id }, title), title].filter(Boolean).join(': ')
  const line = name.replace(/[\s\p{Cc}\u2028\u2029]+/gu, ' ')
  return line.length > NAME_LENGTH ? `${line.slice(0, NAME_LENGTH - 1)}…` : line
}

/** Jedes Ziel einmal; `working` gilt, wenn es an einer Stelle steht. */
function onceEach<T extends LinkWish>(all: readonly T[]): T[] {
  const found = new Map<string, T>()
  for (const one of all) found.set(linkKey(one), { ...found.get(linkKey(one)), ...one })
  return [...found.values()]
}

/** `locked`: Der Chat darf nur lesen, und diese Verknüpfung steht in einer Datei des Projekts. */
export function plannedLinks(
  { targets, unread, links }: LinksNow,
  changes: LinkChanges,
  locked: (link: ChatLink) => boolean
): PlannedLink[] {
  const [wishes, gone] = [onceEach(changes.link), onceEach(changes.unlink)]
  const has = (all: readonly LinkRef[], one: LinkRef) => all.some((other) => sameLink(one, other))

  function released(ref: LinkRef): PlannedLink {
    const link = links.find((one) => sameLink(one, ref))
    if (!link) return { ref, outcome: 'unchanged' }
    if (locked(link)) return { ref, reason: 'read-only' }
    const step: LinkStep = { how: 'unlink', link }
    return link.by === 'human'
      ? { ref, step, ask: { alone: words().remove(named(link)), line: named(link) } }
      : { ref, step }
  }
  const releases = gone.filter((ref) => !has(wishes, ref)).map(released)
  const freed = releases.filter((one) => 'step' in one && !one.ask).length
  let room = MAX_CHAT_LINKS - links.length + freed
  let claimed = false

  /** Der eine Platz für einen Arbeitsstand: was ihm im Weg steht. In einem Aufruf bekommt ihn der erste. */
  function placed(wish: LinkWish, target: LinkTarget): PlannedLink {
    const others = links.filter(
      ({ kind, state, id }) => onlyOne(wish.kind) && kind === wish.kind && state !== 'gone' && !has(gone, { kind, id })
    )
    if (onlyOne(wish.kind) && claimed) return { ref: wish, reason: 'occupied' }
    if (others.length && !changes.replace) return { ref: wish, reason: 'occupied', inWay: others }
    if (room + others.length < 1) return { ref: wish, reason: 'too-many' }
    room += others.length - 1
    claimed ||= onlyOne(wish.kind)
    const step: LinkStep = { how: 'link', wish, target, replaces: others }
    const theirs = others.filter(({ by }) => by === 'human')
    const question = theirs.length
      ? words().replace(theirs.map(named).join(', '), named(target))
      : target.read && words().source(named(target))
    return { ref: wish, step, ...(question && { ask: { alone: question, line: question } }) }
  }
  function linked(wish: LinkWish): PlannedLink {
    if (has(gone, wish)) return { ref: wish, reason: 'both' }
    const target = targets.find((one) => sameLink(one, wish))
    if (!target) return { ref: wish, reason: unread.includes(wish.kind) ? 'unavailable' : 'not-found' }
    const link = links.find((one) => sameLink(one, wish))
    if (!link) return placed(wish, target)
    if (!wish.working || link.working) return { ref: wish, outcome: 'unchanged' }
    return { ref: wish, step: { how: 'link', wish, target, replaces: [] } }
  }
  return [...wishes.map(linked), ...releases]
}

/** Eine Frage für alle: allein der ganze Satz, sonst die Zahl und je Ziel eine Zeile. */
export function linkQuestion(asks: readonly { step: LinkStep; ask: Ask }[]): string {
  if (asks.length === 1) return asks[0]!.ask.alone
  const all = asks.every(({ step }) => step.how === 'unlink') ? words().releaseMany : words().changeMany
  return [all(asks.length), ...asks.map(({ ask }) => ask.line)].join('\n')
}

/** Ob das Ziel jetzt so steht, wie der Schritt es wollte. */
export function reached(step: LinkStep, links: readonly ChatLink[]): boolean {
  const now = links.find((one) => sameLink(one, step.how === 'link' ? step.wish : step.link))
  return step.how === 'link' ? now !== undefined && (!step.wish.working || now.working === true) : now === undefined
}
