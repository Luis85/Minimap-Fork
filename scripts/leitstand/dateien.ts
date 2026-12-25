/**
 * Laufdateien lesen und schreiben. `lauf.json` gehört dem, der den Leitstand führt: Sie wird streng gelesen und als Ganzes
 * ersetzt, Reihenfolge und unbekannte Felder bleiben. Die Dateien der Fachbereiche liest `readDepartment` nachsichtig.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { TEXT } from './beschriftung.ts'
import type { Repository } from './git.ts'
import {
  type Department,
  type Entry,
  type Run,
  departmentSchema,
  readLenient,
  readStrict,
  runSchema
} from './schema.ts'

/** Ein Fehler, den der Aufrufer selbst beheben kann; `befehle.ts` gibt ihn ohne Stapel aus. */
export class Refusal extends Error {}

/** `lauf.json` als rohes JSON zum Ändern und als geprüfter Stand zum Lesen. */
export interface RunFile {
  file: string
  raw: Record<string, unknown>
  run: Run
}

/** Die eine Laufdatei des Repositorys: `.scratch/<bereich>/factory/lauf.json`. */
export function findRun(root: string): string {
  const scratch = join(root, '.scratch')
  const found = (existsSync(scratch) ? readdirSync(scratch) : [])
    .map((area) => join(scratch, area, 'factory', 'lauf.json'))
    .filter((file) => existsSync(file))
  if (found.length === 1 && found[0]) return found[0]
  if (!found.length) throw new Refusal('Keine Laufdatei gefunden. Anlegen mit „neu“ oder nennen mit --lauf <datei>.')
  throw new Refusal(`Mehrere Laufdateien, nenne eine mit --lauf <datei>:\n${found.join('\n')}`)
}

function checked(raw: unknown, file: string): Run {
  const read = readStrict(runSchema, raw, basename(file))
  if ('problems' in read) throw new Refusal(read.problems.join('\n'))
  return read.ok
}

export function readRun(file: string): RunFile {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    const why = error instanceof SyntaxError ? 'ist kein gültiges JSON' : 'lässt sich nicht lesen'
    throw new Refusal(`${file} ${why}`)
  }
  return { file, raw: raw as Record<string, unknown>, run: checked(raw, file) }
}

/** Prüft und schreibt in einem Zug: Wer gleichzeitig liest, sieht die alte oder die neue Datei, nie eine halbe. */
export function writeRun(file: string, raw: Record<string, unknown>): void {
  checked(raw, file)
  mkdirSync(dirname(file), { recursive: true })
  const draft = `${file}.${randomUUID()}.tmp`
  try {
    writeFileSync(draft, `${JSON.stringify(raw, null, 2)}\n`, { flag: 'wx' })
    renameSync(draft, file)
  } finally {
    rmSync(draft, { force: true })
  }
}

/** Mehr Warnungen einer Datei helfen niemandem. */
const MOST = 5
const few = (warnings: string[]): string[] =>
  warnings.length > MOST ? [...warnings.slice(0, MOST), TEXT.warnings.more(warnings.length - MOST)] : warnings

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Ein Fachbereich mit seinem Stand; ohne `branch` stehen seine Angaben in `lauf.json` selbst. */
export function readDepartment(entry: Entry, read: Repository['read']): Department {
  const { id, title, branch, file, updated } = entry
  const base = { id, title: title ?? id }
  // `problem` und `warnings` stellt nur dieser Leser fest, nie die Datei.
  if (!branch)
    return updated
      ? { ...entry, updated, ...base, problem: undefined, warnings: [] }
      : { ...base, problem: TEXT.problems.empty }
  if (!file) return { ...base, problem: TEXT.problems.noFile }
  const text = read(branch, file)
  if (text === undefined) return { ...base, problem: TEXT.problems.missing(branch) }
  const json = parse(text)
  if (json === undefined)
    return { ...base, problem: TEXT.problems.broken(branch, `${basename(file)}: kein gültiges JSON`) }
  const { value, warnings } = readLenient(departmentSchema, json, basename(file))
  if (!value) return { ...base, problem: TEXT.problems.broken(branch, warnings.at(-1) ?? '') }
  return { ...value, ...base, problem: undefined, warnings: few(warnings) }
}
