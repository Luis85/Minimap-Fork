/**
 * Adapter für den Port `TextSearch` mit ripgrep aus `@vscode/ripgrep` (suche/06,
 * ADR 0021). Die einzige Stelle, die das Paket kennt. Das Programm liegt im
 * Paket der App außerhalb des asar-Archivs (`asar.unpack` in
 * electron-builder.yml); `rgPath` zeigt dort aber in das Archiv.
 */
import { spawn, type ChildProcessByStdio } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, sep } from 'node:path'
import type { Readable } from 'node:stream'
import type { TextLineMatch, TextSearchFailure } from '../../../shared/text-search'
import type { TextSearch, TextSearchEnd, TextSearchRun } from '../../ports/text-search'
import { readRipgrepLine } from './ripgrep-lines'

/** Größere Dateien durchsucht ripgrep nicht. */
const MAX_FILE_SIZE = '4M'
/** Eine Zeile der Ausgabe, die länger ist, fällt weg (etwa eine Fundstelle in einer gebündelten Datei). */
const MAX_OUTPUT_LINE = 1_000_000

/**
 * Die Tickets: ripgrep sucht sie auch, wenn `.gitignore` sie ausschließt (Q23).
 * Als eigener Pfad genannt, gilt die Regel für ihn nicht. Die Folge der Treffer
 * ordnet erst die Oberfläche: ripgrep sucht parallel.
 */
const TICKETS = '.scratch'

/** Die Nachrichten der Agent Inbox, nur im Wurzelordner (Muster mit `/`: vom Wurzelordner aus). */
const CHATS = '.minimap/chats'

/** Unter `.` gefunden statt unter `.scratch`: Die Datei kam schon über den eigenen Pfad. */
const UNDER_WALKED_TICKETS = /^\.[\\/]\.scratch[\\/]/

/** Der Pfad zum Programm im Paket: aus `app.asar` wird `app.asar.unpacked`. */
export function unpackedPath(path: string): string {
  return path.replace(`${sep}app.asar${sep}`, `${sep}app.asar.unpacked${sep}`)
}

/**
 * Die Argumente für ripgrep: feste Zeichenkette, Groß/klein egal, JSON, `.gitignore`
 * auch außerhalb von Git; `.scratch` zuerst, wenn es den Ordner gibt.
 */
function ripgrepArgs({ query, perFile }: Pick<TextSearchRun, 'query' | 'perFile'>, tickets: boolean): string[] {
  return [
    '--json',
    '--no-config',
    '--hidden',
    '--no-require-git',
    '--fixed-strings',
    '--ignore-case',
    '--glob',
    '!.git',
    '--glob',
    '!node_modules',
    // Die Chats der Inbox sucht die Oberfläche selbst (suche/08); seit V2 können sie im Repository liegen.
    '--glob',
    `!${CHATS}`,
    '--max-count',
    String(perFile),
    '--max-filesize',
    MAX_FILE_SIZE,
    '--regexp',
    query,
    '--',
    ...(tickets ? [TICKETS] : []),
    '.'
  ]
}

/** Wo das Programm liegt; nichts, wenn das Paket für dieses System fehlt. */
async function ripgrepPath(): Promise<string | undefined> {
  try {
    const { rgPath } = await import('@vscode/ripgrep')
    return unpackedPath(rgPath)
  } catch {
    return undefined
  }
}

/** Teilt die Ausgabe in Zeilen; eine überlange fällt weg, statt den Speicher zu füllen. */
function lineSplitter(line: (text: string) => void): (text: string) => void {
  let rest = ''
  let skipping = false
  return (text) => {
    const parts = (rest + text).split('\n')
    rest = parts.pop() ?? ''
    for (const part of parts) {
      if (!skipping) line(part)
      skipping = false
    }
    if (rest.length > MAX_OUTPUT_LINE) {
      rest = ''
      skipping = true
    }
  }
}

/**
 * Warum ripgrep nicht startete: Fehlt der Ordner der Suche, meldet Node dasselbe
 * `ENOENT` wie für ein fehlendes Programm; dann lief die Suche und scheiterte.
 */
function spawnFailure(error: NodeJS.ErrnoException, program: string, root: string): TextSearchFailure {
  if (error.code !== 'ENOENT' && error.code !== 'EACCES') return 'failed'
  return existsSync(program) && !existsSync(root) ? 'failed' : 'rg-missing'
}

/** Startet ripgrep in `run.root` und liest seine Ausgabe, bis es endet oder abgebrochen wird. */
export function runRipgrep(
  program: string,
  run: TextSearchRun,
  found: (matches: readonly TextLineMatch[]) => void
): Promise<TextSearchEnd> {
  const { signal } = run
  if (signal.aborted) return Promise.resolve({ complete: false })
  return new Promise((resolve) => {
    let child: ChildProcessByStdio<null, Readable, Readable>
    try {
      child = spawn(program, ripgrepArgs(run, existsSync(join(run.root, TICKETS))), {
        cwd: run.root,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe']
      })
    } catch {
      resolve({ reason: 'rg-missing' })
      return
    }
    let summary = false
    let settled = false
    const finish = (end: TextSearchEnd): void => {
      if (settled) return
      settled = true
      signal.removeEventListener('abort', stop)
      resolve(end)
    }
    const stop = (): void => {
      child.kill()
      finish({ complete: false })
    }
    const split = lineSplitter((text) => {
      const message = readRipgrepLine(text, run.lineLength)
      if (message?.kind === 'summary') summary = true
      else if (message && !UNDER_WALKED_TICKETS.test(message.rawPath) && !signal.aborted && !settled) {
        found([message.match])
      }
    })
    child.stdout.setEncoding('utf8').on('data', (text: string) => {
      if (!settled) split(text)
    })
    // Fehler einzelner Dateien (etwa ohne Leserecht) stehen hier; sie beenden die Suche nicht.
    child.stderr.resume()
    child.once('error', (error: NodeJS.ErrnoException) => finish({ reason: spawnFailure(error, program, run.root) }))
    // 0: Treffer, 1: keine Treffer, 2: Fehler; mit `summary` lief die Suche trotzdem durch.
    child.once('close', (code) =>
      finish(code === 0 || code === 1 || summary ? { complete: true } : { reason: 'failed' })
    )
    signal.addEventListener('abort', stop, { once: true })
  })
}

/** Der Adapter: sucht das Programm bei jeder Suche, damit ein fehlendes Paket nur die Textsuche trifft. */
export const ripgrepTextSearch: TextSearch = {
  async search(run, found) {
    const program = await ripgrepPath()
    if (program === undefined) return { reason: 'rg-missing' }
    return runRipgrep(program, run, found)
  }
}
