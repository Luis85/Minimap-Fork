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
/** Zwei Schritte mit derselben Frage geschehen nur zusammen, beide erst nach dem Ja. */
interface Ask {
  /** Die ganze Frage, wenn es die einzige ist. */
  alone: string
  /** Ihre Zeile unter lauter Lösungen, und unter gemischten: Dort sagt sie selbst, was geschieht. */
  line: string
  mixed: string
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

/** Was einem Ziel weicht, von dem es nur eines gibt; was dort fort ist, steht ihm nicht im Weg. */
const inPlaceOf = (links: readonly ChatLink[], wish: LinkRef): ChatLink[] =>
  onlyOne(wish.kind) ? links.filter(({ kind, state }) => kind === wish.kind && state !== 'gone') : []

/** Die Frage zu einem neuen Ziel: wenn es etwas des Menschen ersetzt, oder er es nur zum Lesen gab. */
function askFor(target: LinkTarget, theirs: readonly ChatLink[]): Ask | undefined {
  const [name, old] = [named(target), theirs.map(named).join(', ')]
  const { replace, source, lines } = words()
  if (theirs.length) return { alone: replace(old, name), line: name, mixed: lines.replace(old, name) }
  return target.read && { alone: source(name), line: name, mixed: lines.source(name) }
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
      ? {
          ref,
          step,
          ask: { alone: words().remove(named(link)), line: named(link), mixed: words().lines.release(named(link)) }
        }
      : { ref, step }
  }
  const releases = gone.filter((ref) => !has(wishes, ref)).map(released)
  const freed = releases.filter((one) => 'step' in one && !one.ask).length
  let room = MAX_CHAT_LINKS - links.length + freed
  let claimed = false
  /** Was mit einer neuen Verknüpfung zusammen geht, und deren Frage. */
  const joint = new Map<string, Ask>()

  /**
   * Der eine Platz für einen Arbeitsstand: was ihm im Weg steht. In einem Aufruf bekommt ihn der erste. Den alten löst
   * die Ablage beim Verknüpfen von selbst; darum ist es auch dann ein Ersetzen, wenn der Auftrag ihn eigens löst.
   */
  function placed(wish: LinkWish, target: LinkTarget): PlannedLink {
    const others = inPlaceOf(links, wish)
    const inWay = others.filter((one) => !has(gone, one))
    if (onlyOne(wish.kind) && claimed) return { ref: wish, reason: 'occupied' }
    if (inWay.length && !changes.replace) return { ref: wish, reason: 'occupied', inWay }
    const theirs = others.filter(({ by }) => by === 'human')
    const more = others.filter((one) => inWay.includes(one) || theirs.includes(one)).length
    if (room + more < 1) return { ref: wish, reason: 'too-many' }
    room += more - 1
    claimed ||= onlyOne(wish.kind)
    const step: LinkStep = { how: 'link', wish, target, replaces: others }
    const ask = askFor(target, theirs)
    if (ask) for (const one of others) joint.set(linkKey(one), ask)
    return { ref: wish, step, ...(ask && { ask }) }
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
  const planned = wishes.map(linked)
  const together = (one: PlannedLink): PlannedLink => {
    const ask = 'step' in one ? joint.get(linkKey(one.ref)) : undefined
    return ask ? { ...one, ask } : one
  }
  return [...planned, ...releases.map(together)]
}

/** Eine Frage für alle: allein der ganze Satz, sonst die Zahl und je Änderung eine Zeile. */
export function linkQuestion(steps: readonly { step: LinkStep; ask: Ask }[]): string {
  const asks = [...new Set(steps.map(({ ask }) => ask))]
  if (asks.length === 1) return asks[0]!.alone
  if (steps.every(({ step }) => step.how === 'unlink'))
    return [words().releaseMany(asks.length), ...asks.map(({ line }) => line)].join('\n')
  return [words().changeMany(asks.length), ...asks.map(({ mixed }) => mixed)].join('\n')
}

/**
 * Was jetzt nicht mehr geht, obwohl der Plan es noch vorsah: Seitdem kam an diesem Chat etwas dazu. Einen anderen
 * Arbeitsstand löst es nie, ohne dass der Schritt ihn nennt.
 */
export function overtaken(
  steps: readonly LinkStep[],
  links: readonly ChatLink[]
): Map<LinkStep, 'too-many' | 'occupied'> {
  const asked = links.filter((one) => steps.some((step) => step.how === 'unlink' && sameLink(step.link, one)))
  const refused = new Map<LinkStep, 'too-many' | 'occupied'>()
  let room = MAX_CHAT_LINKS - links.length + asked.length
  for (const step of steps) {
    if (step.how === 'unlink' || links.some((one) => sameLink(one, step.wish))) continue
    const named = (one: ChatLink) => step.replaces.some((other) => sameLink(one, other))
    const freed = links.filter((one) => named(one) && !asked.includes(one)).length
    if (inPlaceOf(links, step.wish).some((one) => !named(one))) refused.set(step, 'occupied')
    else if (room + freed < 1) refused.set(step, 'too-many')
    else room += freed - 1
  }
  return refused
}

/** Ob das Ziel jetzt so steht, wie der Schritt es wollte. */
export function reached(step: LinkStep, links: readonly ChatLink[]): boolean {
  const now = links.find((one) => sameLink(one, step.how === 'link' ? step.wish : step.link))
  return step.how === 'link' ? now !== undefined && (!step.wish.working || now.working === true) : now === undefined
}

export const keyOf = (step: LinkStep): string => linkKey(step.how === 'link' ? step.wish : step.link)

/** Was nicht gelöst wird, weil das, was es ersetzen sollte, scheiterte (`failed`, je `keyOf`); mit dessen Grund. */
export function withoutSuccessor(
  steps: readonly LinkStep[],
  failed: ReadonlyMap<string, TargetRefusal>
): Map<LinkStep, TargetRefusal> {
  const held = new Map<LinkStep, TargetRefusal>()
  for (const step of steps) {
    if (step.how !== 'unlink') continue
    const next = steps.find(
      (one) => one.how === 'link' && failed.has(keyOf(one)) && one.replaces.some((old) => sameLink(old, step.link))
    )
    const reason = next && failed.get(keyOf(next))
    if (reason) held.set(step, reason)
  }
  return held
}
