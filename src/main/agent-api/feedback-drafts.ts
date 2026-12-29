/** Feedback bleibt im Profil. Alle Fenster ändern eine einzelne Fassung auf demselben Speicher (release/08). */
import { randomUUID } from 'node:crypto'
import {
  nextFeedbackStatus,
  type FeedbackDraft,
  type FeedbackDraftFailure,
  type FeedbackEdit,
  type FeedbackRef,
  type FeedbackSummary,
  type FeedbackTransition
} from '../../shared/feedback'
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

/** Ein bestätigter Beleg darf auch bei später eintreffenden Antworten nur einmal vorkommen. */
function alreadyAssigned(rows: FeedbackDraft[], number: number) {
  return rows.some(({ status }) => status.kind === 'published' && status.issue.number === number)
}

/** Ist eine Antwort noch unterwegs, darf kein Fenster den einzigen Beleg für die Suche löschen. */
export function createFeedbackDrafts(store: FeedbackDraftStore, active: ReadonlySet<string>) {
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

  /** Der aktuelle Bestand entscheidet, welche Links das Fenster noch zur Wahl anbieten darf. */
  function assigned(ref: FeedbackRef): Reply<Set<number>> {
    const data = store.read()
    if ('reason' in data) return failure(data.reason)
    const rows = data.value?.drafts ?? []
    const current = rows.find((row) => row.id === ref.id)
    if (!current) return { reason: 'feedback-missing' }
    if (current.revision !== ref.revision) return { reason: 'feedback-changed' }
    if (current.status.kind !== 'unclear') return { reason: 'feedback-locked' }
    const numbers = new Set<number>()
    for (const { status } of rows) if (status.kind === 'published') numbers.add(status.issue.number)
    return { value: numbers }
  }

  function write(apply: (rows: FeedbackDraft[]) => DraftReply): DraftReply {
    let reply: DraftReply = failure('unavailable')
    const result = store.change((file) => {
      const drafts = file?.drafts ?? []
      reply = apply(drafts)
      if ('reason' in reply) return
      return { drafts }
    })
    if (result !== 'saved' && result !== 'unchanged') return failure(result)
    return reply
  }

  /** Vergleich und Ersetzen gehören in dieselbe Änderung. Fehlt die ID, wird nichts neu angelegt. */
  function revise(ref: FeedbackRef, change: Change | 'remove'): DraftReply {
    return write((rows) => {
      const index = rows.findIndex(({ id }) => id === ref.id)
      const row = rows[index]
      if (!row) return { reason: 'feedback-missing' }
      if (row.revision !== ref.revision) return { reason: 'feedback-changed' }
      if (change === 'remove') {
        if (active.has(row.id)) return { reason: 'feedback-busy' }
        rows.splice(index, 1)
        return { value: row }
      }
      const next = change(row)
      if ('reason' in next) return next
      // Die Eindeutigkeit im selben Schritt wie das Speichern prüfen, auch bei einer späten Antwort.
      const { status } = next.value
      if (status.kind === 'published' && alreadyAssigned(rows, status.issue.number)) {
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
    return { value: true }
  }

  /** Der Versand belegt einen Entwurf. Nur ein belegter Entwurf kann einen Ausgang erhalten. */
  function transition(ref: FeedbackRef, change: FeedbackTransition): DraftReply {
    return revise(ref, (row) => {
      const status = nextFeedbackStatus(row.status, change)
      return status ? { value: { ...row, status } } : { reason: 'feedback-locked' }
    })
  }
  return { list, read, save, remove, transition, assigned }
}
