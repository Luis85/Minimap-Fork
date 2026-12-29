/** Feedback bleibt im Profil. Alle Fenster ändern eine einzelne Fassung auf demselben Speicher (release/08). */
import { randomUUID } from 'node:crypto'
import {
  nextFeedbackStatus,
  type FeedbackDraft,
  type FeedbackDraftFailure,
  type FeedbackEdit,
  type FeedbackPost,
  type FeedbackRef,
  type FeedbackSummary,
  type FeedbackTransition
} from '../../shared/feedback'
import { sameText } from '../../shared/pr-remote'
import type { FeedbackDraftStore } from '../ports/feedback-drafts'

type Reply<T> = { value: T } | { reason: FeedbackDraftFailure }
type DraftReply = Reply<FeedbackDraft>
type Change = (draft: FeedbackDraft) => DraftReply

function failure(reason: 'unavailable' | 'corrupt' | 'unsupported-version'): { reason: FeedbackDraftFailure } {
  if (reason === 'unsupported-version') return { reason: 'feedback-newer' }
  return { reason: reason === 'corrupt' ? 'feedback-corrupt' : 'feedback-storage' }
}

function summary({ id, revision, updatedAt, fields, status }: FeedbackDraft): FeedbackSummary {
  return { id, revision, updatedAt, title: fields.title, state: status.kind }
}

/** Das Konto konnte nach der Vorschau wechseln. Der Name allein trennt zwei Versuche nicht. */
function samePendingText(status: FeedbackDraft['status'], post: FeedbackPost): boolean {
  return status.kind === 'unclear' && status.post.title === post.title && sameText(status.post.body, post.body)
}

function otherMatch(rows: FeedbackDraft[], id: string, number: number, pending: FeedbackPost | undefined) {
  return rows.some((row) => {
    if (row.id === id) return false
    const { status } = row
    if (status.kind === 'published') return status.issue.number === number
    return pending !== undefined && samePendingText(status, pending)
  })
}

/** Nur die verbleibenden Versuche markieren. Keine Kennung, keinen Wortlaut und keinen Link des gelöschten Eintrags behalten. */
function markAmbiguous(rows: FeedbackDraft[], removed: FeedbackDraft, ambiguous: Set<string>) {
  if (removed.status.kind === 'draft') return
  for (const { id, status } of rows) {
    if (samePendingText(status, removed.status.post)) ambiguous.add(id)
  }
}

/** Ist eine Antwort noch unterwegs, darf kein Fenster den einzigen Beleg für die Suche löschen. */
export function createFeedbackDrafts(store: FeedbackDraftStore, active: ReadonlySet<string>) {
  let removed = 0

  function list(): Reply<FeedbackSummary[]> {
    const data = store.read()
    if ('reason' in data) return failure(data.reason)
    const rows = data.value?.drafts ?? []
    return { value: rows.map(summary).sort((a, b) => b.updatedAt - a.updatedAt) }
  }

  function read(id: string): DraftReply {
    const data = store.read()
    if ('reason' in data) return failure(data.reason)
    const value = data.value?.drafts.find((row) => row.id === id)
    return value ? { value } : { reason: 'feedback-missing' }
  }

  /** Ein einziger Treffer auf GitHub kann im Profil zu mehreren Versuchen passen. */
  function uniqueMatch(ref: FeedbackRef, number: number, confirmed = false): Reply<boolean> {
    const data = store.read()
    if ('reason' in data) return failure(data.reason)
    const rows = data.value?.drafts ?? []
    const current = rows.find((row) => row.id === ref.id)
    if (!current) return { reason: 'feedback-missing' }
    if (current.revision !== ref.revision) return { reason: 'feedback-changed' }
    if (current.status.kind !== 'unclear') return { reason: 'feedback-locked' }
    // Der Mensch darf zwei mögliche Versuche unterscheiden, aber denselben Beleg nie zweimal zuordnen.
    if (!confirmed && data.value?.ambiguous?.includes(ref.id)) return { value: false }
    return { value: !otherMatch(rows, ref.id, number, confirmed ? undefined : current.status.post) }
  }

  function write(apply: (rows: FeedbackDraft[], ambiguous: Set<string>) => DraftReply): DraftReply {
    let reply: DraftReply = failure('unavailable')
    const result = store.change((file) => {
      const drafts = file?.drafts ?? []
      const ambiguous = new Set(file?.ambiguous)
      reply = apply(drafts, ambiguous)
      if ('reason' in reply) return
      return ambiguous.size ? { drafts, ambiguous: [...ambiguous] } : { drafts }
    })
    if (result !== 'saved' && result !== 'unchanged') return failure(result)
    return reply
  }

  /** Vergleich und Ersetzen gehören in dieselbe Änderung. Fehlt die ID, wird nichts neu angelegt. */
  function revise(ref: FeedbackRef, change: Change | 'remove'): DraftReply {
    return write((rows, ambiguous) => {
      const index = rows.findIndex(({ id }) => id === ref.id)
      const row = rows[index]
      if (!row) return { reason: 'feedback-missing' }
      if (row.revision !== ref.revision) return { reason: 'feedback-changed' }
      // Bei erfolgreicher Änderung ist dieser Versuch beendet. Bei Ablehnung bleibt auch die Markierung bestehen.
      ambiguous.delete(row.id)
      if (change === 'remove') {
        if (active.has(row.id)) return { reason: 'feedback-busy' }
        rows.splice(index, 1)
        markAmbiguous(rows, row, ambiguous)
        return { value: row }
      }
      const next = change(row)
      if ('reason' in next) return next
      // Die Eindeutigkeit im selben Schritt wie das Speichern prüfen, auch bei einer späten Antwort.
      const { status } = next.value
      if (status.kind === 'published' && otherMatch(rows, row.id, status.issue.number, undefined)) {
        return { reason: 'feedback-locked' }
      }
      // Jeder Versandversuch entwertet ältere Zustimmungen. Das Bearbeitungsdatum
      // gehört dagegen zum Text und bleibt auch bei einer Ablehnung erhalten.
      const value = { ...next.value, revision: row.revision + 1 }
      rows[index] = value
      return { value }
    })
  }

  function save({ ref, fields }: FeedbackEdit): DraftReply {
    if (ref) {
      return revise(ref, (row) =>
        row.status.kind === 'draft'
          ? { value: { ...row, fields, updatedAt: Date.now() } }
          : { reason: 'feedback-locked' }
      )
    }
    return write((rows) => {
      const value: FeedbackDraft = {
        id: randomUUID(),
        revision: 1,
        updatedAt: Date.now(),
        fields,
        status: { kind: 'draft' }
      }
      rows.push(value)
      return { value }
    })
  }

  function remove(ref: FeedbackRef): Reply<true> {
    const result = revise(ref, 'remove')
    if ('reason' in result) return result
    // Eine laufende Suche darf einen gerade gelöschten Beleg nicht neu zuordnen.
    // Das gilt auch, wenn der Text des Issues inzwischen auf GitHub geändert wurde.
    if (result.value.status.kind !== 'draft') removed++
    return { value: true }
  }

  /** Der Versand belegt einen Entwurf. Nur ein belegter Entwurf kann einen Ausgang erhalten. */
  function transition(ref: FeedbackRef, change: FeedbackTransition): DraftReply {
    return revise(ref, (row) => {
      const status = nextFeedbackStatus(row.status, change)
      return status ? { value: { ...row, status } } : { reason: 'feedback-locked' }
    })
  }
  return { list, read, save, remove, transition, uniqueMatch, removedReceipts: () => removed }
}
