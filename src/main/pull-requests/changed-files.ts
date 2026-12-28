/**
 * Die Dateien eines Pull Requests aus dem Text der Prüfung (`PrInspection.diff`), je Datei Pfad, Zeilenzahlen und Patch
 * ab dem ersten Abschnitt. GitHub liefert Pfad und Patch mit einer Dateiliste, Git einen `git diff` mit Kopfzeilen.
 */
import { diffParts, fileOfHead, splitPart, withoutContent } from '../../shared/git/diff-parts'
import type { PrFile, PrInspection } from '../../shared/pull-requests'
import type { CheckoutView, NamedFile } from '../ports/repository-view'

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

/**
 * Lässt aus dem Diff und der Liste die Dateien weg, die `open` nicht lässt, unter dem neuen und dem alten Namen (git/14).
 * Was sich keiner Datei zuordnen lässt, fehlt ebenfalls. Eine Datei mit Zugangsdaten (agenten-zugriff/73) behält ihren
 * Namen und verliert ihren Inhalt; `credentialFiles` nennt sie.
 */
export async function cutDiff(
  { diff, files }: Pick<PrInspection, 'diff' | 'files'>,
  { open, credentials }: Pick<CheckoutView, 'open' | 'credentials'>
): Promise<Pick<PrInspection, 'diff' | 'files' | 'credentialFiles'>> {
  /** Die offenen Stücke, die mit Zugangsdaten durch `empty` geleert. */
  async function seen<T extends NamedFile>(rows: readonly T[], empty: (row: T) => T) {
    const left = await open(rows)
    const listed = new Set(await credentials(left))
    const named = [...listed].map(({ path }) => path)
    return {
      left: left.map((row) => (listed.has(row) ? empty(row) : row)),
      ...(named.length > 0 && { credentialFiles: named })
    }
  }
  if (files) {
    const rows = partsOf(diff.split('\n'), files).map(({ file, name, part }) => ({
      path: file.path,
      from: file.from ?? null,
      file,
      name,
      part
    }))
    const { left, ...rest } = await seen(rows, (row) => ({
      ...row,
      file: { ...row.file, lines: 0, complete: false },
      part: row.part.slice(0, row.name)
    }))
    return {
      diff: left.map(({ part }) => part.join('\n')).join('\n'),
      files: left.map(({ file }) => file),
      ...rest
    }
  }
  const rows = diffParts(diff).map((part) => ({ ...fileOfHead(splitPart(part)[0]), part }))
  const { left, ...rest } = await seen(rows, (row) => ({ ...row, part: withoutContent(row.part) }))
  return { diff: left.map(({ part }) => part).join(''), ...rest }
}

function fromGit(diff: string): ChangedFile[] {
  return diffParts(diff).map((part) => {
    const [head, body] = splitPart(part)
    const count = (sign: string) => body.filter((row) => row.startsWith(sign)).length
    return {
      path: fileOfHead(head).path,
      added: count('+'),
      removed: count('-'),
      patch: body.join('\n'),
      complete: !head.some((row) => row.startsWith('Binary files ') || row === 'GIT binary patch')
    }
  })
}
