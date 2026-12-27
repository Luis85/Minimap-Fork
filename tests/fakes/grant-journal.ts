/**
 * Ersatz für den Port `GrantJournalFile` (agenten-zugriff/45): die Einträge im Speicher, kopiert wie beim Schreiben einer
 * Datei. `failWrites` lässt das Schreiben scheitern, `unreadable` das Lesen; `newerAfter` tut, als hätte eine neuere Fassung
 * nach so vielen Einträgen geschrieben, und `broken` zählt kaputte Zeilen.
 */
import * as v from 'valibot'
import { grantEntrySchema, type GrantEntry } from '../../src/shared/agent-api/grant-journal'
import type { GrantJournalFile } from '../../src/main/ports/grant-journal'

export interface MemoryGrantJournalFile extends GrantJournalFile {
  /** Alle Einträge, älteste zuerst. */
  entries: GrantEntry[]
  failWrites: boolean
  unreadable: boolean
  newerAfter: number | undefined
  broken: number
}

export function memoryGrantJournalFile(): MemoryGrantJournalFile {
  const file: MemoryGrantJournalFile = {
    entries: [],
    ...{ failWrites: false, unreadable: false, newerAfter: undefined, broken: 0 },
    read() {
      if (file.unreadable) return { reason: 'unreadable' }
      const { newerAfter } = file
      const entries = structuredClone(file.entries)
      return { entries, unreadable: file.broken, ...(newerAfter !== undefined && { newerAfter }) }
    },
    append(notes) {
      if (file.failWrites || file.unreadable) return { reason: 'write-failed' }
      const seq = (file.entries.at(-1)?.seq ?? 0) + 1
      for (const [index, note] of notes.entries())
        file.entries.push(v.parse(grantEntrySchema, JSON.parse(JSON.stringify({ seq: seq + index, ...note }))))
      return { ok: true }
    }
  }
  return file
}
