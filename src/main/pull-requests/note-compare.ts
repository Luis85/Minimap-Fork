/**
 * Was an einem Pull Request dazukam oder kippte (remote-control/236): Kommentare, angefragte Reviews und der Konflikt mit
 * dem Zielbranch. Gemerkt sind nur Kennungen und Zeiten; ein Stand von früher nennt sie nicht, und dann gilt nichts als neu.
 */
import * as v from 'valibot'
import type { PullNote, WatchedPull } from '../ports/pull-request-watch'

const seenNotes = v.object({ ids: v.array(v.string()), at: v.number() })
type SeenNotes = v.InferOutput<typeof seenNotes>
const kept = v.fallback(v.optional(seenNotes), undefined)

export const storedNotes = {
  comments: kept,
  reviewRequests: kept,
  /** Fehlt, solange GitHub es noch nicht sagte. */
  conflict: v.fallback(v.optional(v.boolean()), undefined)
}
interface StoredNotes {
  comments?: SeenNotes | undefined
  reviewRequests?: SeenNotes | undefined
  conflict?: boolean | undefined
}

/** Ein älterer, der nach dem Löschen eines jüngeren wieder in die Liste rückt, ist nicht neu. */
const fresh = (seen: SeenNotes | undefined, now: readonly PullNote[]): PullNote[] =>
  seen ? now.filter(({ id, at }) => at >= seen.at && !seen.ids.includes(id)) : []

const seenOf = (before: SeenNotes | undefined, now: readonly PullNote[]): SeenNotes => ({
  ids: now.map(({ id }) => id),
  at: Math.max(before?.at ?? 0, ...now.map(({ at }) => at))
})

/** Ein Pull Request, der eben erst entstand: Alles an ihm ist neu. */
const NOTHING: StoredNotes = { comments: { ids: [], at: 0 }, reviewRequests: { ids: [], at: 0 }, conflict: false }

export function rememberedNotes(before: StoredNotes | undefined, now: WatchedPull, created: boolean) {
  const known = created ? NOTHING : before
  return {
    comments: seenOf(known?.comments, now.comments),
    reviewRequests: seenOf(known?.reviewRequests, now.reviewRequests),
    // „Unbekannt“ rechnet GitHub noch aus: Bis dahin gilt, was vorher galt.
    conflict: now.conflict ?? known?.conflict
  }
}

export type NoteChange =
  | { kind: 'comment-added'; author: 'writer' | 'outsider' }
  | { kind: 'review-requested' }
  | { kind: 'conflict-changed'; conflict: 'arisen' | 'resolved' }

/** Ohne `before` ist der Pull Request neu. */
export function noteChanges(before: StoredNotes | undefined, now: WatchedPull): NoteChange[] {
  const { comments, reviewRequests, conflict } = before ?? NOTHING
  const turned = now.open && now.conflict !== null && conflict !== undefined && now.conflict !== conflict
  return [
    ...(fresh(reviewRequests, now.reviewRequests).length ? [{ kind: 'review-requested' as const }] : []),
    ...fresh(comments, now.comments).map(({ writer }) => ({
      kind: 'comment-added' as const,
      author: writer ? ('writer' as const) : ('outsider' as const)
    })),
    ...(turned
      ? [{ kind: 'conflict-changed' as const, conflict: now.conflict ? ('arisen' as const) : ('resolved' as const) }]
      : [])
  ]
}
