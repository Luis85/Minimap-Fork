/**
 * Adapter des Ports `GrantJournalFile` (agenten-zugriff/45): Dateien `grants-0001.jsonl`, `grants-0002.jsonl` und so
 * weiter in `userData/agent-api/`, eine JSON-Zeile je Eintrag, Dateien 0600, Ordner 0700.
 *
 * - **Anhängen:** Alle Zeilen eines Aufrufs gehen in einem Schreiben im Anhängemodus hinaus, danach `fsync`: Ohne ihn
 *   sähe eine Erteilung nach einem Absturz des Systems aus, als käme sie von außerhalb.
 * - **Drehen:** Passen die Zeilen nicht mehr unter die Grenze, beginnt die nächste Datei. Ältere bleiben für immer, wie
 *   sie sind (A28); der Abgleich beim Start braucht sie.
 * - **Abgerissenes Ende:** Es bleibt stehen. Vor die nächste Zeile kommt ein Umbruch, so ist nur das Stück verloren.
 * - **Neuere Fassung:** In eine Datei mit einer Zeile höherer Fassung schreibt diese App nie; sie beginnt die nächste.
 */
import { closeSync, fsyncSync, mkdirSync, openSync, readdirSync, readFileSync, writeSync } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import {
  GRANT_JOURNAL_VERSION,
  grantEntrySchema,
  grantSeqSchema,
  type GrantEntry
} from '../../../shared/agent-api/grant-journal'
import type { GrantJournalFile } from '../../ports/grant-journal'

/** So groß wird eine Datei höchstens; das sind einige Tausend Einträge. */
const FILE_BYTES = 1024 * 1024

const NAME = /^grants-(\d{4,9})\.jsonl$/
const nameOf = (number: number): string => `grants-${String(number).padStart(4, '0')}.jsonl`

/** Fassung und Nummer einer Zeile, auch einer neueren: Nummern gehen nie zurück. */
const envelopeSchema = v.object({ v: v.pipe(v.number(), v.integer()), seq: v.optional(grantSeqSchema) })

interface GrantFile {
  readonly number: number
  readonly bytes: number
  readonly torn: boolean
  readonly entries: readonly GrantEntry[]
  readonly unreadable: number
  readonly newer: boolean
  readonly lastSeq: number
}

function jsonOf(line: string): unknown {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}

/** Liest eine Datei; wirft, wenn das System sie nicht hergibt. */
function readFile(folder: string, number: number): GrantFile {
  const bytes = readFileSync(join(folder, nameOf(number)))
  const entries: GrantEntry[] = []
  let [unreadable, lastSeq, newer] = [0, 0, false]
  for (const line of bytes.toString('utf8').split('\n')) {
    if (line === '') continue
    const json = jsonOf(line)
    const envelope = v.safeParse(envelopeSchema, json)
    if (envelope.success) lastSeq = Math.max(lastSeq, envelope.output.seq ?? 0)
    if (envelope.success && envelope.output.v > GRANT_JOURNAL_VERSION) {
      newer = true
      continue
    }
    const entry = v.safeParse(grantEntrySchema, json)
    if (envelope.success && entry.success) entries.push(entry.output)
    else unreadable++
  }
  const torn = bytes.length > 0 && bytes.at(-1) !== 10
  return { number, bytes: bytes.length, torn, entries, unreadable, newer, lastSeq }
}

/** Die Dateien des Journals, älteste zuerst; ohne Ordner keine. Andere Namen darin gehören nicht dazu. */
function readFiles(folder: string): GrantFile[] {
  let names: string[]
  try {
    names = readdirSync(folder)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
  return names
    .flatMap((name) => NAME.exec(name)?.[1] ?? [])
    .map(Number)
    .toSorted((a, b) => a - b)
    .map((number) => readFile(folder, number))
}

function writeWhole(path: string, text: string): void {
  const file = openSync(path, 'a', 0o600)
  try {
    const bytes = Buffer.from(text, 'utf8')
    let written = 0
    while (written < bytes.length) written += writeSync(file, bytes, written)
    try {
      fsyncSync(file)
    } catch {
      // Die Zeile steht; manche Dateisysteme kennen kein fsync.
    }
  } finally {
    closeSync(file)
  }
}

/** Das Journal im Ordner `folder`; `fileBytes` ist nur im Test kleiner. */
export function fileGrantJournal(folder: string, fileBytes = FILE_BYTES): GrantJournalFile {
  return {
    read() {
      try {
        const files = readFiles(folder)
        return {
          entries: files.flatMap(({ entries }) => entries),
          unreadable: files.reduce((sum, file) => sum + file.unreadable, 0),
          newer: files.some(({ newer }) => newer)
        }
      } catch {
        return { reason: 'unreadable' }
      }
    },
    append(notes) {
      try {
        // Jedes Mal frisch gelesen: Nummer, Größe und Ende stimmen so auch, wenn ein anderer dazwischen schrieb.
        const files = readFiles(folder)
        const seq = files.reduce((last, file) => Math.max(last, file.lastSeq), 0) + 1
        const text = notes
          .map((note, index) => `${JSON.stringify({ v: GRANT_JOURNAL_VERSION, seq: seq + index, ...note })}\n`)
          .join('')
        const last = files.at(-1)
        const fits = last && !last.newer && last.bytes + Buffer.byteLength(text) + 1 <= fileBytes
        mkdirSync(folder, { recursive: true, mode: 0o700 })
        if (fits) writeWhole(join(folder, nameOf(last.number)), last.torn ? `\n${text}` : text)
        else writeWhole(join(folder, nameOf((last?.number ?? 0) + 1)), text)
        return { ok: true }
      } catch {
        return { reason: 'write-failed' }
      }
    }
  }
}
