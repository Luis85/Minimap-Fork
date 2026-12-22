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
 * Die Tickets: Minimap durchsucht sie immer, auch wenn `.gitignore` sie oder
 * ihre Dateien (`*.md`) ausschließt (Q23). Ein eigener Lauf von ripgrep ohne
 * Ignore-Dateien, vor dem übrigen Ordner.
 */
const TICKETS = '.scratch'

/** Die Nachrichten der Agent Inbox, nur im Wurzelordner (Muster mit `/`: vom Wurzelordner aus). */
const CHATS = '.minimap/chats'

const inTickets = (scope: string): boolean => scope === TICKETS || scope.startsWith(`${TICKETS}/`)

/** Der Pfad zum Programm im Paket: aus `app.asar` wird `app.asar.unpacked`. */
export function unpackedPath(path: string): string {
  return path.replace(`${sep}app.asar${sep}`, `${sep}app.asar.unpacked${sep}`)
}

/** Ein Lauf von ripgrep: die Tickets ohne Ignore-Dateien oder der übrige Ordner mit ihnen. */
type Part = 'tickets' | 'rest'

/**
 * Die Argumente für ripgrep: feste Zeichenkette, Groß/klein egal, JSON, versteckte
 * Dateien. Die Tickets ohne jede Ignore-Datei (`.gitignore`, `.ignore`, `.rgignore`,
 * auch aus Elternordnern); der übrige Ordner beachtet sie, auch außerhalb von Git,
 * und lässt `.scratch` im Wurzelordner aus, das der erste Lauf schon sucht.
 */
function ripgrepArgs(
  { query, perFile, scope }: Pick<TextSearchRun, 'query' | 'perFile' | 'scope'>,
  part: Part
): string[] {
  return [
    '--json',
    '--no-config',
    '--hidden',
    ...(part === 'tickets' ? ['--no-ignore'] : ['--no-require-git', '--glob', `!/${TICKETS}`]),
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
    // Einen ausdrücklich genannten Ordner sucht ripgrep ganz, auch gegen die Globs und `.gitignore` darüber.
    scope ?? (part === 'tickets' ? TICKETS : '.')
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

/** Startet einen Lauf von ripgrep in `run.root` und liest seine Ausgabe, bis er endet oder abgebrochen wird. */
function runPart(
  program: string,
  run: TextSearchRun,
  part: Part,
  found: (matches: readonly TextLineMatch[]) => void
): Promise<TextSearchEnd> {
  const { signal } = run
  if (signal.aborted) return Promise.resolve({ complete: false })
  return new Promise((resolve) => {
    let child: ChildProcessByStdio<null, Readable, Readable>
    try {
      child = spawn(program, ripgrepArgs(run, part), {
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
      else if (message && !signal.aborted && !settled) {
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

/**
 * Startet ripgrep: erst die Tickets, wenn es den Ordner gibt, dann den übrigen
 * Ordner. Nacheinander, damit die Tickets vorn stehen und ein Abbruch (auch an
 * der Grenze der Treffer) nur einen laufenden Prozess beenden muss.
 */
export async function runRipgrep(
  program: string,
  run: TextSearchRun,
  found: (matches: readonly TextLineMatch[]) => void
): Promise<TextSearchEnd> {
  // Ein Lauf unter `scope`; in den Tickets ohne Ignore-Dateien wie sonst.
  if (run.scope !== undefined) return runPart(program, run, inTickets(run.scope) ? 'tickets' : 'rest', found)
  if (existsSync(join(run.root, TICKETS))) {
    const tickets = await runPart(program, run, 'tickets', found)
    if ('reason' in tickets || !tickets.complete) return tickets
  }
  return runPart(program, run, 'rest', found)
}

/** Der Adapter: sucht das Programm bei jeder Suche, damit ein fehlendes Paket nur die Textsuche trifft. */
export const ripgrepTextSearch: TextSearch = {
  async search(run, found) {
    const program = await ripgrepPath()
    if (program === undefined) return { reason: 'rg-missing' }
    return runRipgrep(program, run, found)
  }
}
