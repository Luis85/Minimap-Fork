/** Womit ein Agent seinen eigenen Chat verknüpft (remote-control/238): die Arten, eine Verknüpfung und ihr Stand. */
import * as v from 'valibot'

const linkKinds = ['ticket', 'feature', 'epic', 'pull-request'] as const
const linkKind = v.picklist(linkKinds)
export type LinkKind = v.InferOutput<typeof linkKind>

/**
 * `id`: beim Ticket Bereich und Nummer (`remote-control/238`), beim Feature sein Ordner, beim Epic seine Kennung, beim Pull
 * Request seine Nummer, ohne eine die Kennung seines Datensatzes.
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

/** Ticket und Feature teilen sich einen Platz: Eine Session hängt an einem von ihnen (sessions/55). */
export const sharesPlace = (kind: LinkKind): boolean => kind === 'ticket' || kind === 'feature'

/** Eine Verknüpfung als Schlüssel für Listen. */
export const linkKey = ({ kind, id }: LinkRef): string => `${kind} ${id}`
