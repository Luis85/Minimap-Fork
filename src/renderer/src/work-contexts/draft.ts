/**
 * Der Nutzerentwurf zu einem Arbeitsstand (M15, Ticket 50), rein und ohne Store: Änderungen je
 * Eintrag sammeln und nach einer bestätigten Änderung auf die neue Revision heben. Der Entwurf
 * liegt getrennt vom bestätigten Inhalt; eine fremde Änderung berührt ihn nicht.
 */
import type { EntryChange } from '../../../shared/work-contexts/entries'

export interface LocalDraft {
  id: string
  base: number
  /** Die ID, mit der dieser Stand des Entwurfs bestätigt wird. Neu nach jeder bestätigten Änderung. */
  operationId: string
  title?: string
  changes: EntryChange[]
}

const idOf = (change: EntryChange) => (change.kind === 'add' ? change.entry.id : change.id)

/** Fasst zwei Änderungen am selben Eintrag zu einer zusammen; `undefined`: nichts bleibt. */
function combine(before: EntryChange, next: EntryChange): EntryChange | undefined {
  if (before.kind !== 'add') return next
  if (next.kind === 'remove') return undefined
  if (next.kind === 'edit') return { kind: 'add', entry: { ...before.entry, text: next.text } }
  return next
}

/** Je Eintrag höchstens eine Änderung: Anlegen und Bearbeiten wird ein Anlegen, Anlegen und Löschen nichts. */
export function withChange(draft: LocalDraft, change: EntryChange): LocalDraft {
  const id = idOf(change)
  const before = draft.changes.find((item) => idOf(item) === id)
  const merged = before ? combine(before, change) : change
  const others = draft.changes.filter((item) => idOf(item) !== id)
  return { ...draft, changes: merged ? [...others, merged] : others }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Nach bestätigter Änderung `sent` auf Revision `revision`: Was seither unverändert blieb, ist
 * erledigt; ein inzwischen weiter geänderter neuer Eintrag wird eine Bearbeitung des angelegten.
 */
export function rebase(draft: LocalDraft, sent: LocalDraft, revision: number, operationId: string): LocalDraft {
  const changes = draft.changes.flatMap((change): EntryChange[] => {
    const prior = sent.changes.find((item) => idOf(item) === idOf(change))
    if (!prior) return [change]
    if (same(prior, change)) return []
    if (prior.kind === 'add' && change.kind === 'add')
      return [{ kind: 'edit', id: change.entry.id, text: change.entry.text }]
    return [change]
  })
  // Angelegt und gesendet, danach im Entwurf wieder entfernt: Jetzt ist er zu löschen.
  for (const prior of sent.changes)
    if (prior.kind === 'add' && !draft.changes.some((change) => idOf(change) === prior.entry.id))
      changes.push({ kind: 'remove', id: prior.entry.id })
  const { title: _title, ...rest } = draft
  const title = draft.title !== undefined && draft.title !== sent.title ? { title: draft.title } : {}
  return { ...rest, ...title, base: revision, operationId, changes }
}

/** Ob es nichts mehr zu bestätigen gibt. */
export const isEmpty = (draft: LocalDraft) => draft.changes.length === 0 && draft.title === undefined
