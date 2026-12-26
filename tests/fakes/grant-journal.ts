/**
 * Ersatz für den Port `GrantJournalFile` (agenten-zugriff/45): die Einträge im Speicher, kopiert wie beim Schreiben einer
 * Datei. `failWrites` lässt das Schreiben scheitern, `unreadable` das Lesen; `newer` tut, als hätte eine neuere Fassung
 * darin geschrieben, und `broken` zählt kaputte Zeilen.
 */
import * as v from 'valibot'
import { grantEntrySchema, type GrantEntry } from '../../src/shared/agent-api/grant-journal'
import type { GrantJournalFile } from '../../src/main/ports/grant-journal'

export interface MemoryGrantJournalFile extends GrantJournalFile {
  /** Alle Einträge, älteste zuerst. */
  entries: GrantEntry[]
  failWrites: boolean
  unreadable: boolean
  newer: boolean
  broken: number
}

export function memoryGrantJournalFile(): MemoryGrantJournalFile {
  const file: MemoryGrantJournalFile = {
    entries: [],
    ...{ failWrites: false, unreadable: false, newer: false, broken: 0 },
    read() {
      if (file.unreadable) return { reason: 'unreadable' }
      return { entries: structuredClone(file.entries), unreadable: file.broken, newer: file.newer }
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
