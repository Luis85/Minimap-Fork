/** Womit ein Agent seinen eigenen Chat verknüpft (remote-control/238): die Arten, eine Verknüpfung und ihr Stand. */
import * as v from 'valibot'

const linkKinds = ['ticket', 'feature', 'epic', 'pull-request', 'branch', 'worktree', 'work-context'] as const
const linkKind = v.picklist(linkKinds)
export type LinkKind = v.InferOutput<typeof linkKind>

/**
 * `id`: beim Ticket Bereich und Nummer (`remote-control/238`), beim Feature sein Ordner, beim Epic seine Kennung, beim Pull
 * Request seine Nummer, ohne eine die Kennung seines Datensatzes, beim Branch sein Name, beim Worktree sein Weg ab dem
 * Projekt, beim Arbeitsstand seine Kennung.
 */
export const linkRef = { kind: linkKind, id: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(200)) }
export type LinkRef = { kind: LinkKind; id: string }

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
  /** Wer sie setzte; `human` ist alles, was nicht der Agent dieses Chats war. */
  by: v.picklist(['agent', 'human'])
})
export type ChatLink = v.InferOutput<typeof chatLink>

export const sameLink = (one: LinkRef, other: LinkRef): boolean => one.kind === other.kind && one.id === other.id

const inProject = (kind: LinkKind): boolean => kind === 'ticket' || kind === 'feature'

/**
 * Ob von beiden Arten nur eine Verknüpfung zugleich gilt: Eine Session hängt an einem Ticket oder Feature (sessions/55)
 * und schreibt in einen Arbeitsstand.
 */
export const sharePlace = (one: LinkKind, other: LinkKind): boolean =>
  one === other ? inProject(one) || one === 'work-context' : inProject(one) && inProject(other)

/** Die Session steht in der Datei des Ziels: Verknüpfen ändert das Projekt. */
export const writesFile = inProject

/** Branch und Worktree haben keinen Platz für eine Session; die Verknüpfung steht nur auf dem Rechner. */
export const onlyMarked = (kind: LinkKind): boolean => kind === 'branch' || kind === 'worktree'

/** Wie ein Ziel heißt; die Kennung eines Arbeitsstands sagt niemandem etwas, wenn er einen Titel hat. */
export function linkName(word: string, { kind, id }: LinkRef, title?: string): string {
  if (kind === 'work-context' && title) return word
  return `${word} ${kind === 'pull-request' && /^\d+$/.test(id) ? `#${id}` : id}`
}

/** Eine Verknüpfung als Schlüssel für Listen. */
export const linkKey = ({ kind, id }: LinkRef): string => `${kind} ${id}`
