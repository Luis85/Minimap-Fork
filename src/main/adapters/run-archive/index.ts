/**
 * Adapter des Ports `RunArchive` (checks/07): `workflow-runs/<Hash der Umgebung>/<Tag>.jsonl` in den Nutzerdaten, je Zeile
 * eine Familie als `{"ids":[…],"runs":[…]}`. `ids` steht vorn, damit die Suche nach einem Lauf keine Zeile ganz liest.
 *
 * - **Anhängen:** Ein halb geschriebenes Ende bleibt eine eigene, unlesbare Zeile. Steht ein Lauf zweimal da, gilt die
 *   letzte Zeile: So schadet ein Absturz zwischen Ablegen und Kürzen des Journals nicht.
 * - **Frist:** Einmal am Tag fallen in allen Umgebungen die Dateien vor der Frist weg. Den Ordner einer Umgebung räumt
 *   `app-data/folder-data.ts` mit ihr ab.
 */
import {
  closeSync,
  fstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { workflowRunSchema, type WorkflowRun } from '../../../shared/workflows/journal'
import { ARCHIVE_DAYS, type EndedFamily, type RunArchive } from '../../ports/run-archive'
import type { Logger } from '../../ports/logger'
import { replaceWith } from '../app-data/json-file'
import { sha256OfText } from '../node-hash'

const DAY_MS = 24 * 60 * 60 * 1000
const NAME = /^(\d{4}-\d{2}-\d{2})\.jsonl$/
const IDS = /^\{"ids":(\[(?:"(?:[^"\\]|\\.)*",?)*\])/
const NEWLINE = 10
const idList = v.array(v.string())
const line = v.object({ runs: v.array(workflowRunSchema) })

const dayOf = (at: number): string => new Date(at).toISOString().slice(0, 10)
const endOf = (run: WorkflowRun): number => run.checkpoints.at(-1)?.at ?? 0

function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function idsOf(text: string): readonly string[] {
  const read = v.safeParse(idList, parsed(IDS.exec(text)?.[1] ?? ''))
  return read.success ? read.output : []
}

function runsOf(text: string): WorkflowRun[] {
  const read = v.safeParse(line, parsed(text))
  return read.success ? read.output.runs : []
}

/** Hängt ganze Zeilen an; nach einem halb geschriebenen Ende beginnt eine neue. */
function append(path: string, text: string): void {
  const fd = openSync(path, 'a+', 0o600)
  try {
    const { size } = fstatSync(fd)
    const last = Buffer.alloc(1)
    if (size > 0) readSync(fd, last, 0, 1, size - 1)
    writeFileSync(fd, size > 0 && last[0] !== NEWLINE ? '\n' + text : text)
  } finally {
    closeSync(fd)
  }
}

/** Ersetzt eine Datei ganz oder gar nicht; ein Entwurf bleibt auch dann nicht liegen, wenn es scheitert. */
function replace(path: string, text: string, retryBusy: boolean): void {
  const draft = path + '.new'
  try {
    writeFileSync(draft, text, { mode: 0o600, flush: true })
    replaceWith(draft, path, retryBusy)
  } finally {
    rmSync(draft, { force: true })
  }
}

interface ArchiveOptions {
  folder: string
  log: Pick<Logger, 'error'>
  now?: () => number
  /** Unter Windows wartet das Ersetzen, solange ein anderer Prozess die Datei hält. */
  retryBusy?: boolean
}

export function fileRunArchive({ folder, log, now = Date.now, retryBusy = false }: ArchiveOptions): RunArchive {
  /** Welche Läufe eine Datei nennt, solange sie sich nicht ändert. */
  const known = new Map<string, { stamp: string; ids: ReadonlySet<string> }>()
  let cleaned = ''

  const firstDay = () => dayOf(now() - (ARCHIVE_DAYS - 1) * DAY_MS)
  const placeOf = (environment: string) => join(folder, sha256OfText(environment))
  const fileOf = (environment: string, day: string) => join(placeOf(environment), `${day}.jsonl`)

  function attempt<T>(operation: string, run: () => T, otherwise: T): T {
    try {
      return run()
    } catch (error) {
      log.error(operation, error)
      return otherwise
    }
  }
  const names = (path: string): string[] => {
    try {
      return readdirSync(path)
    } catch {
      return []
    }
  }
  const linesOf = (path: string): string[] => {
    try {
      return readFileSync(path, 'utf8').split('\n').filter(Boolean)
    } catch {
      return []
    }
  }

  function clean(): void {
    const first = firstDay()
    if (cleaned === first) return
    cleaned = first
    for (const place of names(folder))
      for (const name of names(join(folder, place))) {
        const day = NAME.exec(name)?.[1]
        const path = join(folder, place, name)
        if (day && day < first) attempt('run-archive.clean', () => rmSync(path, { force: true }), undefined)
      }
  }

  function idsIn(path: string): ReadonlySet<string> {
    try {
      const { size, mtimeMs } = statSync(path)
      const stamp = `${size}:${mtimeMs}`
      const before = known.get(path)
      if (before?.stamp === stamp) return before.ids
      const ids = new Set(linesOf(path).flatMap(idsOf))
      known.set(path, { stamp, ids })
      return ids
    } catch {
      known.delete(path)
      return new Set()
    }
  }

  function days(environment: string): string[] {
    clean()
    const first = firstDay()
    return names(placeOf(environment))
      .flatMap((name) => NAME.exec(name)?.[1] ?? [])
      .filter((day) => day >= first)
      .toSorted()
      .toReversed()
  }
  const holds: RunArchive['holds'] = (environment, day, runId) => idsIn(fileOf(environment, day)).has(runId)
  const dayWith = (environment: string, runId: string) =>
    days(environment).find((day) => holds(environment, day, runId))

  return {
    days,
    holds,
    add(environment, families) {
      clean()
      const first = firstDay()
      const byDay = new Map<string, EndedFamily[]>()
      for (const family of families) {
        const day = dayOf(family.at)
        if (day >= first) byDay.set(day, [...(byDay.get(day) ?? []), family])
      }
      const write = () => {
        if (byDay.size) mkdirSync(placeOf(environment), { recursive: true, mode: 0o700 })
        for (const [day, ended] of byDay) {
          const text = ended.map(({ runs }) => JSON.stringify({ ids: runs.map(({ runId }) => runId), runs }) + '\n')
          append(fileOf(environment, day), text.join(''))
        }
        return true
      }
      return attempt('run-archive.add', write, false)
    },
    read(environment, day) {
      const runs = new Map(
        linesOf(fileOf(environment, day))
          .flatMap(runsOf)
          .map((run) => [run.runId, run])
      )
      return [...runs.values()].toSorted((a, b) => endOf(b) - endOf(a))
    },
    find(environment, runId) {
      const day = dayWith(environment, runId)
      const text = day && linesOf(fileOf(environment, day)).findLast((one) => idsOf(one).includes(runId))
      const runs = text ? runsOf(text) : []
      return runs.length ? runs : undefined
    },
    drop(environment, runId) {
      const day = dayWith(environment, runId)
      if (!day) return
      const path = fileOf(environment, day)
      const rest = linesOf(path).filter((one) => !idsOf(one).includes(runId))
      const write = () => {
        if (!rest.length) return rmSync(path, { force: true })
        replace(path, rest.join('\n') + '\n', retryBusy)
      }
      attempt('run-archive.drop', write, undefined)
    }
  }
}
