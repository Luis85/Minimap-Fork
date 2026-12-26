/**
 * Adapter des Ports `GrantJournalFile` (agenten-zugriff/45): Dateien `grants-0001.jsonl`, `grants-0002.jsonl` und so
 * weiter in `userData/agent-api/`, eine JSON-Zeile je Eintrag, Dateien 0600, Ordner 0700.
 *
 * - **Anhängen:** Alle Zeilen eines Aufrufs gehen in einem Schreiben im Anhängemodus hinaus, danach `fsync`: Ohne ihn
 *   sähe eine Erteilung nach einem Absturz des Systems aus, als käme sie von außerhalb. Bricht das Schreiben ab (volle
 *   Platte), nimmt er seine eigenen Zeilen zurück, solange niemand dahinter schrieb: Sonst stünde da, was nie galt, und beim Nachholen manches doppelt.
 * - **Drehen:** Passen die Zeilen nicht mehr unter die Grenze, beginnt die nächste Datei. Ältere bleiben für immer, wie
 *   sie sind (A28); der Abgleich beim Start braucht sie.
 * - **Abgerissenes Ende:** Es bleibt stehen. Vor die nächste Zeile kommt ein Umbruch, so ist nur das Stück verloren.
 * - **Neuere Fassung:** In eine Datei mit einer Zeile höherer Fassung schreibt diese App nie; sie beginnt die nächste.
 */
import {
  closeSync,
  fstatSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  truncateSync,
  writeSync
} from 'node:fs'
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

/** Eine Zeile einer Datei; `known`: Sie hat die Hülle des Journals. `seq` ist 0, wenn sie keine Nummer nennt. */
interface GrantLine {
  readonly json: unknown
  readonly known: boolean
  readonly newer: boolean
  readonly seq: number
}

function jsonOf(line: string): unknown {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}

function lineOf(text: string): GrantLine {
  const json = jsonOf(text)
  const envelope = v.safeParse(envelopeSchema, json)
  if (!envelope.success) return { json, known: false, newer: false, seq: 0 }
  const { v: version, seq = 0 } = envelope.output
  return { json, known: true, newer: version > GRANT_JOURNAL_VERSION, seq }
}

/** Die Zeilen einer Datei; wirft, wenn das System sie nicht hergibt. */
function readLines(folder: string, number: number) {
  const bytes = readFileSync(join(folder, nameOf(number)))
  const lines = bytes
    .toString('utf8')
    .split('\n')
    .filter((text) => text !== '')
    .map(lineOf)
  return { lines, bytes: bytes.length, torn: bytes.length > 0 && bytes.at(-1) !== 10 }
}

/** Die Nummern der Dateien des Journals, älteste zuerst; ohne Ordner keine. Andere Namen darin gehören nicht dazu. */
function filesIn(folder: string): number[] {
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
}

/** Die höchste Nummer eines Eintrags: Sie steht in der jüngsten Datei, die überhaupt eine hat. */
function lastSeqIn(folder: string, files: readonly number[], newest: readonly GrantLine[]): number {
  const highest = (lines: readonly GrantLine[]) => lines.reduce((last, { seq }) => Math.max(last, seq), 0)
  let last = highest(newest)
  for (const number of files.slice(0, -1).toReversed()) {
    if (last > 0) break
    last = highest(readLines(folder, number).lines)
  }
  return last
}

/**
 * Schreibt alles oder nichts: Nach einem Abbruch ist die Datei so lang wie zuvor. Hängte inzwischen ein anderer an, bleibt
 * das Bruchstück stehen und zählt als unlesbar: Zurücknehmen darf er nur eigene Bytes.
 */
function writeWhole(path: string, text: string): void {
  const file = openSync(path, 'a', 0o600)
  const before = fstatSync(file).size
  let written = 0
  try {
    const bytes = Buffer.from(text, 'utf8')
    while (written < bytes.length) written += writeSync(file, bytes, written)
    try {
      fsyncSync(file)
    } catch {
      // Die Zeile steht; manche Dateisysteme kennen kein fsync.
    }
  } catch (error) {
    // Über den Pfad: Unter Windows darf eine Datei im Anhängemodus nicht kürzer werden.
    if (fstatSync(file).size === before + written) truncateSync(path, before)
    throw error
  } finally {
    closeSync(file)
  }
}

/** Passen `bytes` noch in die jüngste Datei? In eine mit Zeilen einer neueren Fassung schreibt diese nicht. */
const fitsInto = (last: ReturnType<typeof readLines>, bytes: number, fileBytes: number): boolean =>
  !last.lines.some(({ newer }) => newer) && last.bytes + bytes + 1 <= fileBytes

const failed = { reason: 'write-failed' } as const

/** Das Journal im Ordner `folder`; `fileBytes` ist nur im Test kleiner. */
export function fileGrantJournal(folder: string, fileBytes = FILE_BYTES): GrantJournalFile {
  return {
    read() {
      const entries: GrantEntry[] = []
      let unreadable = 0
      let newerAfter: number | undefined
      try {
        for (const line of filesIn(folder).flatMap((number) => readLines(folder, number).lines)) {
          const entry = line.newer ? undefined : v.safeParse(grantEntrySchema, line.json)
          if (!entry) newerAfter = entries.length
          else if (line.known && entry.success) entries.push(entry.output)
          else unreadable++
        }
      } catch {
        return { reason: 'unreadable' }
      }
      return { entries, unreadable, ...(newerAfter !== undefined && { newerAfter }) }
    },
    append(notes) {
      try {
        // Jedes Mal frisch gelesen: Nummer, Größe und Ende stimmen so auch, wenn ein anderer dazwischen schrieb.
        const files = filesIn(folder)
        const number = files.at(-1)
        const last = number === undefined ? undefined : readLines(folder, number)
        const seq = lastSeqIn(folder, files, last?.lines ?? []) + 1
        const entries = notes.map((note, index) => ({ v: GRANT_JOURNAL_VERSION, seq: seq + index, ...note }))
        // Was diese Fassung nicht wieder läse, gälte beim nächsten Start als nie eingetragen.
        if (!entries.every((entry) => v.is(grantEntrySchema, entry))) return failed
        const text = entries.map((entry) => `${JSON.stringify(entry)}\n`).join('')
        const fits = last && fitsInto(last, Buffer.byteLength(text), fileBytes)
        mkdirSync(folder, { recursive: true, mode: 0o700 })
        const path = join(folder, nameOf(fits ? number! : (number ?? 0) + 1))
        writeWhole(path, fits && last.torn ? `\n${text}` : text)
        return { ok: true }
      } catch {
        return failed
      }
    }
  }
}
