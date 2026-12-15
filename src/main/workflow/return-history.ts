import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { asObject } from '../../shared/util/as-object'
import { returnSnapshot, type ReturnSnapshot } from '../../shared/workflow/return-history'
import { reviewNotes } from '../../shared/workflow/review-notes'
import { APP_FILES, type AppData } from '../ports/app-data'
import { applyNoteChange } from './review-notes'

// Derselbe atomare Austausch veröffentlicht die Rückgabe und die ausgewählten Notizfassungen.
const file = APP_FILES.reviewNotes
const ledger = v.object({ entries: v.array(returnSnapshot), pending: v.optional(returnSnapshot) })
const unavailable = { reason: 'unavailable' } as const
const empty = { notes: [], journal: [] }
const historyKey = (root: string, path: string) => JSON.stringify([root, path, 'returns'])

function decode(raw: unknown, path: string) {
  const parsed = v.safeParse(ledger, raw === undefined ? { entries: [] } : raw)
  if (!parsed.success) return
  const { entries, pending } = parsed.output
  if (pending && pending.ticket.path !== path) return
  if (entries.every((entry) => entry.ticket.path === path)) return parsed.output
  return
}

export function returnArchive(data: AppData, root: AbsolutePath, path: string) {
  const id = historyKey(root, path)
  const notesKey = JSON.stringify([root, path])
  function read() {
    const stored = data.readChecked(file)
    if (!stored.ok) return
    return decode(stored.value?.[id], path)
  }
  function update(change: (history: v.InferOutput<typeof ledger>, all: Record<string, unknown>) => boolean) {
    let written = false
    try {
      if (!data.readChecked(file).ok) return false
      data.update(file, (current) => {
        const all = asObject(current)
        const history = decode(all[id], path)
        if (!history || !change(history, all)) return undefined
        written = true
        return { ...all, [id]: history }
      })
      return written
    } catch {
      return false
    }
  }
  function prepare(entry: ReturnSnapshot) {
    const parsed = v.safeParse(returnSnapshot, entry)
    if (!parsed.success) return false
    return update((history, all) => {
      if (history.pending) return false
      const current = v.safeParse(reviewNotes, all[notesKey] ?? empty)
      if (!current.success || JSON.stringify(current.output.notes) !== JSON.stringify(entry.notes)) return false
      history.pending = parsed.output
      return true
    })
  }
  function finish(token: string, success: boolean) {
    return update((history, all) => {
      const entry = history.pending
      if (entry?.id !== token) return false
      delete history.pending
      if (!success) return true
      const targets = entry.notes.filter((note) => entry.action.selected.includes(note.id))
      if (targets.length) {
        const saved = v.safeParse(reviewNotes, all[notesKey])
        if (!saved.success) return false
        const next = applyNoteChange(saved.output, { kind: 'handoff', targets })
        if ('reason' in next) return false
        all[notesKey] = next
      }
      history.entries.push(entry)
      return true
    })
  }
  async function history(currentHash: () => Promise<string | undefined>) {
    const saved = read()
    if (!saved) return unavailable
    const pending = saved.pending
    if (!pending) return { entries: saved.entries }
    // Nach einem Abbruch zwischen Dateiaustausch und lokaler Bestätigung
    // entscheidet allein der tatsächlich geschriebene Ticketinhalt.
    const hash = await currentHash()
    if (!hash) return unavailable
    finish(pending.id, hash === pending.returnedHash)
    const recovered = read()
    return recovered && !recovered.pending ? { entries: recovered.entries } : unavailable
  }
  return { prepare, finish, history }
}
