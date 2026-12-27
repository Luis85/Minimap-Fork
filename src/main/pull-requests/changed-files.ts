/**
 * Die Dateien eines Pull Requests aus dem Text der Prüfung (`PrInspection.diff`), je Datei Pfad, Zeilenzahlen und Patch
 * ab dem ersten Abschnitt. GitHub liefert Pfad und Patch mit einer Dateiliste, Git einen `git diff` mit Kopfzeilen.
 */
import { unquoted } from '../../shared/git/quoted-path'
import type { PrFile, PrInspection } from '../../shared/pull-requests'
import type { OpenRows } from '../ports/repository-view'

export interface ChangedFile extends Omit<PrFile, 'lines' | 'from'> {
  /** Leer bei einer Datei ohne Diff: Bild, zu groß oder nur umbenannt. */
  patch: string
}

/** `files`: die Liste aus GitHub; ohne sie ist `diff` ein `git diff`. */
export function changedFiles(diff: string, files?: readonly PrFile[]): ChangedFile[] {
  return files ? fromList(diff.split('\n'), files) : fromGit(diff)
}

/** Je Datei der Liste ihr Stück aus `rows`, ab dem Pfad. */
function partsOf(rows: string[], files: readonly PrFile[]): { file: PrFile; name: number; part: string[] }[] {
  let at = 0
  return files.map((file) => {
    const start = at
    const name = file.path.split('\n').length
    at = start + name + file.lines
    return { file, name, part: rows.slice(start, at) }
  })
}

const fromList = (rows: string[], files: readonly PrFile[]): ChangedFile[] =>
  partsOf(rows, files).map(({ file: { lines: _lines, from: _from, ...file }, name, part }) => ({
    ...file,
    patch: part.slice(name).join('\n')
  }))

/** Die Stücke eines `git diff`, je Datei eines; Inhalt beginnt immer mit einem Zeichen davor, `diff --git` ist ein Kopf. */
const gitParts = (diff: string): string[] =>
  diff.split(/^(?=diff --git )/m).filter((part) => part.startsWith('diff --git '))

/**
 * Lässt aus dem Diff und der Liste die Dateien weg, die `open` nicht lässt, unter dem neuen und dem alten Namen (git/14).
 * Was sich keiner Datei zuordnen lässt, fehlt ebenfalls.
 */
export async function cutDiff(
  { diff, files }: Pick<PrInspection, 'diff' | 'files'>,
  open: OpenRows
): Promise<{ diff: string; files?: PrFile[] }> {
  if (files) {
    const rows = partsOf(diff.split('\n'), files).map(({ file, part }) => ({
      path: file.path,
      from: file.from ?? null,
      file,
      part
    }))
    const left = await open(rows)
    return { diff: left.map(({ part }) => part.join('\n')).join('\n'), files: left.map(({ file }) => file) }
  }
  const rows = gitParts(diff).map((part) => {
    const [head] = split(part)
    return { path: pathIn(head), from: formerIn(head), part }
  })
  return { diff: (await open(rows)).map(({ part }) => part).join('') }
}

/** Kopfzeilen und Abschnitte eines Stücks. */
function split(part: string): [head: string[], body: string[]] {
  const rows = part.replace(/\n$/, '').split('\n')
  const first = rows.findIndex((row) => row.startsWith('@@ '))
  return first < 0 ? [rows, []] : [rows.slice(0, first), rows.slice(first)]
}

function fromGit(diff: string): ChangedFile[] {
  return gitParts(diff).map((part) => {
    const [head, body] = split(part)
    const count = (sign: string) => body.filter((row) => row.startsWith(sign)).length
    return {
      path: pathIn(head),
      added: count('+'),
      removed: count('-'),
      patch: body.join('\n'),
      complete: !head.some((row) => row.startsWith('Binary files ') || row === 'GIT binary patch')
    }
  })
}

/** Der alte Name einer umbenannten oder kopierten Datei. */
function formerIn(head: string[]): string | null {
  const row = head.find((one) => /^(?:rename|copy) from /.test(one))
  return row === undefined ? null : unquoted(row.replace(/^\w+ from /, ''))
}

function pathIn(head: string[]): string {
  const field = (name: string) => head.find((row) => row.startsWith(name))?.slice(name.length)
  const renamed = field('rename to ')
  if (renamed) return unquoted(renamed)
  for (const name of ['+++ ', '--- ']) {
    const path = field(name)
    if (path && path !== '/dev/null') return unquoted(path).slice(2)
  }
  // Ohne Abschnitt, etwa bei einem Bild, steht der Pfad nur im Kopf, zweimal derselbe.
  const both = field('diff --git ') ?? ''
  return unquoted(both.slice(Math.ceil(both.length / 2))).slice(2)
}
