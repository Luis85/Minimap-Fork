import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { DecisionAction } from '../../shared/workflow/review-write'
import type { ReviewNote } from '../../shared/workflow/review-notes'
import type { BoardWrite } from './board'
import type { createReviewNotes } from './review-notes'
import { updateTicket } from './write-ticket'
interface Decision {
  path: EntryPath
  hash: string
  action: DecisionAction
  notes: Pick<ReviewNote, 'id' | 'version'>[]
}
const refused = { write: { kind: 'refused', reason: 'gone' }, handedOff: false } as const

/** Die Oberfläche wählt IDs. Text, Bezug und Stand stammen ausschließlich aus der bestätigten lokalen Fassung. */
function selection(input: Decision, all: ReviewNote[]) {
  const active = all.filter((note) => note.status !== 'done')
  const versions = new Map(input.notes.map((note) => [note.id, note.version]))
  if (versions.size !== active.length || active.some((note) => versions.get(note.id) !== note.version)) return
  if (input.action.kind === 'accept') return []
  const wanted = new Set(input.action.selected)
  const result = active.filter((note) => wanted.has(note.id))
  return result.length === wanted.size ? result : undefined
}

/** Bei einer inzwischen veränderten Ticketdatei bleiben alle Entwürfe unberührt. */
export async function decideTicket(
  board: BoardWrite,
  root: AbsolutePath | undefined,
  notes: ReturnType<typeof createReviewNotes>,
  input: Decision
) {
  if (!root) return refused
  const { path, hash, action } = input
  const saved = notes.read(root, path)
  if ('reason' in saved) return refused
  const selected = selection(input, saved.notes)
  if (!selected) return refused
  const date = new Date().toISOString().slice(0, 10)
  const write = await updateTicket(board, path, hash, { kind: 'review', action, date, notes: selected })
  if (write.kind !== 'saved' || !selected.length) return { write, handedOff: write.kind === 'saved' }
  const targets = selected.map(({ id, version }) => ({ id, version }))
  const result = notes.change(root, path, { kind: 'handoff', targets }, 'human')
  return { write, handedOff: !('reason' in result) }
}
