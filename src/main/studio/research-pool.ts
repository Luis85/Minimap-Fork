import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import {
  researchNote,
  type ResearchLink,
  type ResearchNote,
  type ResearchDraft,
  type ResearchResult
} from '../../shared/contract/research-pool'
import { filledPath } from '../../shared/contract/values'
import { APP_FILES, type AppData } from '../ports/app-data'

const collection = v.strictObject({
  path: filledPath,
  notes: v.pipe(
    v.array(researchNote),
    v.check((notes) => new Set(notes.map((note) => note.id)).size === notes.length)
  )
})
const profile = v.strictObject({
  environments: v.pipe(
    v.array(collection),
    v.check((items) => new Set(items.map((item) => item.path)).size === items.length)
  )
})
const reasons = { io: 'failed', corrupt: 'corrupt', 'unsupported-version': 'newer' } as const
const file = APP_FILES.researchPool

function apply(notes: ResearchNote[], change: ResearchDraft | ResearchLink) {
  if ('noteId' in change) {
    const note = notes.find((n) => n.id === change.noteId)
    if (!note) return false
    const ids = new Set(note.personaIds)
    if (change.linked) ids.add(change.personaId)
    else ids.delete(change.personaId)
    note.personaIds = [...ids]
  } else {
    const { personaId, ...fields } = change
    notes.unshift({
      ...fields,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      personaIds: personaId ? [personaId] : []
    })
  }
  return true
}

/** Nur eine fehlende Datei ist ein leerer Pool. Vor dem Schreiben alle Umgebungen prüfen. */
export function accessResearchPool(
  data: AppData,
  path: AbsolutePath,
  draft?: ResearchDraft | ResearchLink
): ResearchResult {
  const read = data.readChecked(file)
  if (!read.ok) return { reason: reasons[read.reason] }
  const parsed = v.safeParse(profile, read.value ?? { environments: [] })
  if (!parsed.success) return { reason: 'corrupt' }

  const { environments } = parsed.output
  const own = environments.find((item) => item.path === path)
  const notes = own?.notes ?? []
  if (!draft) return { notes }

  if (!own) environments.push({ path, notes })
  if (!apply(notes, draft)) return { reason: 'failed' }
  let saved = false
  try {
    data.update(
      file,
      (current) => {
        // Bei einem zwischenzeitlichen Austausch den fremden Stand unangetastet lassen.
        if (!isDeepStrictEqual(current, read.value)) return undefined
        saved = true
        return parsed.output
      },
      { onCorrupt: 'preserve' }
    )
  } catch {
    return { reason: 'failed' }
  }
  return saved ? { notes } : { reason: 'failed' }
}
