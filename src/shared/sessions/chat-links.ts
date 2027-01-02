/** Womit ein Agent seinen eigenen Chat verknüpft (remote-control/238): die Arten, eine Verknüpfung und ihr Stand. */
import * as v from 'valibot'
import type { Refused } from '../file-problem'

export const linkKinds = ['ticket', 'feature', 'epic', 'pull-request', 'branch', 'worktree', 'work-context'] as const
const linkKind = v.picklist(linkKinds)
export type LinkKind = v.InferOutput<typeof linkKind>

/**
 * `id`: beim Ticket Bereich und Nummer (`remote-control/238`), beim Feature sein Ordner, beim Epic seine Kennung, beim Pull
 * Request seine Nummer, ohne eine die Kennung seines Datensatzes, beim Branch sein Name, beim Worktree sein Weg ab dem
 * Projekt, beim Arbeitsstand seine Kennung.
 */
export const linkRef = { kind: linkKind, id: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(200)) }
export type LinkRef = { kind: LinkKind; id: string }

/** So viele Ziele hat ein Chat höchstens, und so viele nimmt ein Aufruf (remote-control/536). */
export const MAX_CHAT_LINKS = 200

/** Was verknüpft werden soll. `working`: Der Chat arbeitet an diesem Ticket; ohne es ist er bloß mit ihm verknüpft. */
export const linkWish = v.pipe(
  v.strictObject({ ...linkRef, working: v.exactOptional(v.literal(true)) }),
  v.check(({ kind, working }) => !working || kind === 'ticket', '"working" fits a ticket only.')
)
export type LinkWish = v.InferOutput<typeof linkWish>

const linkOutcome = v.picklist(['linked', 'unlinked', 'unchanged'])
export type LinkOutcome = v.InferOutput<typeof linkOutcome>

/**
 * Warum sich an einem Ziel nichts änderte. `both`: Es soll verknüpft und gelöst werden. `occupied`: Der Chat hat schon
 * einen anderen Arbeitsstand.
 */
const targetRefusal = v.picklist([
  ...(['not-found', 'not-merged', 'both', 'occupied', 'too-many', 'read-only'] as const),
  ...(['busy', 'conflict', 'pending', 'declined', 'unavailable'] as const)
])
export type TargetRefusal = v.InferOutput<typeof targetRefusal>

/** Was aus einem Ziel eines Auftrags mit mehreren wurde. */
const linkDone = v.strictObject({ ...linkRef, outcome: linkOutcome })
export const linkResult = v.union([linkDone, v.strictObject({ ...linkRef, reason: targetRefusal })])
interface LinkRefused extends Refused<TargetRefusal>, LinkRef {}
export type LinkResult = v.InferOutput<typeof linkDone> | LinkRefused

/** `gone`: Das Ziel gibt es nicht mehr. Ein offenes hat keinen Stand. */
const linkState = v.picklist(['done', 'merged', 'closed', 'gone'])
export type LinkState = v.InferOutput<typeof linkState>

export const chatLink = v.object({
  ...linkRef,
  /** Fehlt, wenn das Ziel fort oder gerade nicht zu lesen ist. */
  title: v.optional(v.string()),
  state: v.optional(linkState),
  /** Die Kennung, unter der der Agent es verknüpfte, wenn das Ziel seither umbenannt wurde. */
  was: v.optional(v.string()),
  /** Der Chat arbeitet an diesem Ticket: Er hält es und meldet dort „braucht dich“. */
  working: v.exactOptional(v.literal(true)),
  /** Wer sie setzte; `human` ist alles, was nicht der Agent dieses Chats war. */
  by: v.picklist(['agent', 'human'])
})
export type ChatLink = v.InferOutput<typeof chatLink>

export const sameLink = (one: LinkRef, other: LinkRef): boolean => one.kind === other.kind && one.id === other.id

/** Ziele auf dem Board; nur sie können eine Session in ihrer Datei tragen. */
export const onBoard = (kind: LinkKind): boolean => kind === 'ticket' || kind === 'feature'

/** Von dieser Art hat ein Chat nur eine: Er schreibt in einen Arbeitsstand. Alle anderen stehen nebeneinander (536). */
export const onlyOne = (kind: LinkKind): boolean => kind === 'work-context'

/** Branch und Worktree haben keinen Platz für eine Session; die Verknüpfung steht nur auf dem Rechner. */
export const onlyMarked = (kind: LinkKind): boolean => kind === 'branch' || kind === 'worktree'

/** Wie ein Ziel heißt; die Kennung eines Arbeitsstands sagt niemandem etwas, wenn er einen Titel hat. */
export function linkName(word: string, { kind, id }: LinkRef, title?: string): string {
  if (kind === 'work-context' && title) return word
  return `${word} ${kind === 'pull-request' && /^\d+$/.test(id) ? `#${id}` : id}`
}

/** Eine Verknüpfung als Schlüssel für Listen. */
export const linkKey = ({ kind, id }: LinkRef): string => `${kind} ${id}`
