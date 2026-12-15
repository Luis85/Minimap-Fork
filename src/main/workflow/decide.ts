import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { DecisionAction } from '../../shared/workflow/review-write'
import type { ReviewNote } from '../../shared/workflow/review-notes'
import type { BoardWrite } from './board'
import type { createReviewNotes } from './review-notes'
import { confirmedHandoff } from './handoff'
import { linkedChatMatches } from '../../shared/workflow/review-handoff'
import { updateTicket } from './write-ticket'
import { randomUUID } from 'node:crypto'
import type { ReturnSnapshot, ReviewSelection } from '../../shared/workflow/return-history'
import type { Ticket } from '../../shared/workflow/model'
import type { AppData } from '../ports/app-data'
import { returnArchive } from './return-history'
interface Capture {
  data: AppData
  sources: (
    ticket: Ticket,
    selection: ReviewSelection | undefined
  ) => Promise<Pick<ReturnSnapshot, 'checks' | 'code' | 'missing' | 'independent' | 'chat'>>
}
interface Decision {
  review?: ReviewSelection | undefined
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
  input: Decision,
  capture: Capture
) {
  if (!root) return refused
  const { path, hash, action } = input
  const saved = notes.read(root, path)
  if ('reason' in saved) return refused
  const selected = selection(input, saved.notes)
  if (!selected) return refused
  const date = new Date().toISOString().slice(0, 10)
  const change = { kind: 'review' as const, action, date, notes: selected }
  if (action.kind === 'accept') {
    const write = await updateTicket(board, path, hash, change)
    return { write, handedOff: write.kind === 'saved' }
  }
  if (action.handoff && !(await confirmedHandoff(board, capture.data, path, action.handoff))) return refused
  const archive = returnArchive(capture.data, root, path)
  const id = randomUUID()
  let prepared = false
  const write = await updateTicket(board, path, hash, { ...change, snapshotId: id }, async (ticket, next) => {
    const sources = await capture.sources(ticket, input.review)
    const link = action.handoff?.chat
    const chat = sources.chat
    if (link && (!chat?.messages || chat.pending || !linkedChatMatches(link, { ...chat, messages: chat.messages })))
      return false
    const original = board.state.assignments?.read(board.environmentPath, path) ?? null
    if (!original) sources.missing.push('assignment')
    prepared = archive.prepare({
      ...sources,
      ...saved,
      id,
      at: Date.now(),
      ticket,
      original,
      action,
      returnedHash: board.files.hash.sha256OfText(next)
    })
    return prepared
  })
  if (!prepared) return { write, handedOff: false }
  const recorded = archive.finish(id, write.kind === 'saved')
  return { write, handedOff: recorded && write.kind === 'saved' }
}
