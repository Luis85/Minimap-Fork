/**
 * Adapter für den Port `TextSearch` mit ripgrep aus `@vscode/ripgrep` (suche/06,
 * ADR 0020). Die einzige Stelle, die das Paket kennt. Das Programm liegt im
 * Paket der App außerhalb des asar-Archivs (`asar.unpack` in
 * electron-builder.yml); `rgPath` zeigt dort aber in das Archiv.
 */
import { spawn, type ChildProcessByStdio } from 'node:child_process'
import { sep } from 'node:path'
import type { Readable } from 'node:stream'
import type { TextLineMatch } from '../../../shared/text-search'
import type { TextSearch, TextSearchEnd, TextSearchRun } from '../../ports/text-search'
import { readRipgrepLine } from './ripgrep-lines'

/** Größere Dateien durchsucht ripgrep nicht. */
const MAX_FILE_SIZE = '4M'
/** Eine Zeile der Ausgabe, die länger ist, fällt weg (etwa eine Fundstelle in einer gebündelten Datei). */
const MAX_OUTPUT_LINE = 1_000_000

/** Der Pfad zum Programm im Paket: aus `app.asar` wird `app.asar.unpacked`. */
export function unpackedPath(path: string): string {
  return path.replace(`${sep}app.asar${sep}`, `${sep}app.asar.unpacked${sep}`)
}

/** Die Argumente für ripgrep: feste Zeichenkette, Groß/klein egal, JSON, `.gitignore` auch außerhalb von Git. */
export function ripgrepArgs({ query, perFile }: Pick<TextSearchRun, 'query' | 'perFile'>): string[] {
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
    '--max-count',
    String(perFile),
    '--max-filesize',
    MAX_FILE_SIZE,
    '--regexp',
    query,
    '--',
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
      child = spawn(program, ripgrepArgs(run), {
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
      else if (message && !signal.aborted && !settled) found([message.match])
    })
    child.stdout.setEncoding('utf8').on('data', (text: string) => {
      if (!settled) split(text)
    })
    // Fehler einzelner Dateien (etwa ohne Leserecht) stehen hier; sie beenden die Suche nicht.
    child.stderr.resume()
    child.once('error', (error: NodeJS.ErrnoException) =>
      finish(error.code === 'ENOENT' || error.code === 'EACCES' ? { reason: 'rg-missing' } : { reason: 'failed' })
    )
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
