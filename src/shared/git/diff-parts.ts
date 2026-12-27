/**
 * Ein `git diff` mit mehreren Dateien, je Datei ein Stück: welche Datei es meint und, für Dateien mit Zugangsdaten
 * (agenten-zugriff/73), dasselbe Stück ohne Inhalt. Rein.
 */
import { unquoted } from './quoted-path'

/** Die Stücke eines `git diff`, je Datei eines; Inhalt beginnt immer mit einem Zeichen davor, `diff --git` ist ein Kopf. */
export const diffParts = (diff: string): string[] =>
  diff.split(/^(?=diff --git )/m).filter((part) => part.startsWith('diff --git '))

/** Kopfzeilen und Abschnitte eines Stücks. */
export function splitPart(part: string): [head: string[], body: string[]] {
  const rows = part.replace(/\n$/, '').split('\n')
  const first = rows.findIndex((row) => row.startsWith('@@ '))
  return first < 0 ? [rows, []] : [rows.slice(0, first), rows.slice(first)]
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

/** Die Datei eines Stücks aus seinen Kopfzeilen, mit ihrem alten Namen. */
export const fileOfHead = (head: string[]): { path: string; from: string | null } => ({
  path: pathIn(head),
  from: formerIn(head)
})

/** Was im Kopf eines Stücks stehen kann; ein binärer Patch (`GIT binary patch`) brächte dort sonst den Inhalt mit. */
const HEAD =
  /^(?:diff --git |index |old mode |new mode |deleted file |new file |similarity |dissimilarity |rename |copy |--- |\+\+\+ |Binary files )/

/** Das Stück ohne Inhalt: Nur die Kopfzeilen sagen noch, dass sich die Datei änderte. */
export const withoutContent = (part: string): string =>
  splitPart(part)[0]
    .filter((row) => HEAD.test(row))
    .map((row) => `${row}\n`)
    .join('')

/** Der Diff, in dem Dateien mit Zugangsdaten nur noch ihren Kopf haben. */
export const withoutCredentials = (diff: string, isListed: (path: string) => boolean): string =>
  diffParts(diff)
    .map((part) => {
      const { path, from } = fileOfHead(splitPart(part)[0])
      return isListed(path) || (from !== null && isListed(from)) ? withoutContent(part) : part
    })
    .join('')
