/**
 * Die Dateien eines Pull Requests aus dem Text der Prüfung (`PrInspection.diff`), je Datei Pfad, Zeilenzahlen und Patch
 * ab dem ersten Abschnitt. GitHub liefert Pfad und Patch mit einer Dateiliste, Git einen `git diff` mit Kopfzeilen.
 */
import { unquoted } from '../../shared/git/quoted-path'
import type { PrFile } from '../../shared/pull-requests'

export interface ChangedFile extends Omit<PrFile, 'lines'> {
  /** Leer bei einer Datei ohne Diff: Bild, zu groß oder nur umbenannt. */
  patch: string
}

/** `files`: die Liste aus GitHub; ohne sie ist `diff` ein `git diff`. */
export function changedFiles(diff: string, files?: readonly PrFile[]): ChangedFile[] {
  return files ? fromList(diff.split('\n'), files) : fromGit(diff)
}

function fromList(rows: string[], files: readonly PrFile[]): ChangedFile[] {
  let at = 0
  return files.map(({ lines, ...file }) => {
    const start = at + file.path.split('\n').length
    at = start + lines
    return { ...file, patch: rows.slice(start, at).join('\n') }
  })
}

function fromGit(diff: string): ChangedFile[] {
  // Inhalt beginnt im Diff immer mit einem Zeichen davor; am Zeilenanfang ist `diff --git` ein Kopf.
  return diff
    .split(/^(?=diff --git )/m)
    .filter((part) => part.startsWith('diff --git '))
    .map((part) => {
      const rows = part.replace(/\n$/, '').split('\n')
      const first = rows.findIndex((row) => row.startsWith('@@ '))
      const head = first < 0 ? rows : rows.slice(0, first)
      const body = first < 0 ? [] : rows.slice(first)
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
