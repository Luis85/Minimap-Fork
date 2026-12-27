/**
 * Pfade in den Texten eines Pull Requests (git/14, agenten-zugriff/65): Titel, Beschreibung, Commits, Kommentare, Blocker
 * und Notizen nennen Dateien als freien Text, als Markdown-Link oder als Adresse. Was für den Aufrufer zu ist, fehlt dort samt seiner Zeile.
 */
import { percentDecoded } from '../../shared/util/percent-decoded'

export type Shut = (path: string) => Promise<boolean>
/** Nennt diese Zeile etwas, das zu ist? */
export type ShutRow = (row: string) => Promise<boolean>
/** Die Pfade, die eine Zeile nennt. */
type NamesIn = (row: string) => string[]

/** Ein Pfad mit mehr Teilen als hier ist keiner, den jemand meint; er gilt als zu. */
const MAX_PARTS = 64
const BRACKETS = /[()[\]<>"'|,;*]+/

/** Jedes Wort mit einem Schrägstrich, ohne Zeilennummer und Satzzeichen am Ende. */
const pathsIn: NamesIn = (row) =>
  row
    .split(/[\s`()[\]<>"'|,;*]+/)
    .map((word) => word.replace(/[.:!?]+$/, '').replace(/:\d+$/, ''))
    .filter((word) => word.includes('/'))

/** Ticketpfade in jeder Schreibweise, die `ticketsIn` kennt, auch als Adresse und mit Klammern im Dateinamen. */
function ticketPathsIn(row: string): string[] {
  if (!row.includes('/issues/')) return []
  const bracketed = row.split(/[\s`]+/).flatMap((word) => {
    const parts = word.split('/issues/')
    return parts.slice(1).flatMap((rest, index) => {
      const folder = parts[index]!.split(BRACKETS).at(-1)
      const file = /^[^/]*\.md/.exec(rest)?.[0]
      return folder && file ? [`${folder}/issues/${file}`] : []
    })
  })
  return [...new Set([...pathsIn(row).filter((path) => path.includes('/issues/')), ...bracketed])]
}

/** Ein Diff stellt dem Pfad `a/` oder `b/` voran, der Zeile `+` oder `-`. */
const withoutSide = (path: string): string[] => [path, path.replace(/^[+-]?(?:[ab]\/)?/, '')]

/** Jeder Pfad, den eine Zeile nennt, auch ein Ticket, in einem Diff und mit Prozentzeichen. */
const namesIn: NamesIn = (row) =>
  [...new Set([row, percentDecoded(row)])]
    .flatMap((text) => [...pathsIn(text), ...ticketPathsIn(text)])
    .flatMap(withoutSide)

/** Voller Pfad oder Adresse: Welcher Teil davon im Repository zählt, steht nicht da. */
const isRooted = (path: string): boolean => path.startsWith('/') || /^[a-z][a-z+.-]*:/i.test(path)
const isFullPath = (path: string): boolean => /^\/(?!\/)|^[a-z]:\//i.test(path)

/**
 * Die Frage `shut` für einen Pfad, wie ihn ein Text nennt: Ein Link aus der Akte beginnt bei ihrem Ordner, und von einem
 * vollen Pfad oder einer Adresse zählt jedes Ende. Jeder Pfad wird einmal gefragt.
 */
export function namedShut(shut: Shut, shutFolder: Shut): Shut {
  async function ask(named: string): Promise<boolean> {
    const path = named.replace(/^\.\.\/\.\.\//, '')
    if (!isRooted(path)) return shut(path)
    if (isFullPath(path) && (await shutFolder(path))) return true
    const parts = path.split(/[/:]/).filter(Boolean)
    if (parts.length > MAX_PARTS) return true
    for (const index of parts.keys()) if (await shut(parts.slice(index).join('/'))) return true
    return false
  }
  const asked = new Map<string, Promise<boolean>>()
  return (path) => {
    const answer = asked.get(path) ?? ask(path)
    asked.set(path, answer)
    return answer
  }
}

/**
 * Die Frage an eine Zeile. `named` fragt nach jedem Pfad darin; ein Pfad mit Leerzeichen zerfällt dabei, darum sucht
 * `naming` (`RepositoryView.naming`) dazu den Datenordner selbst im Text.
 */
export const shutRow =
  (named: Shut, naming: (row: string) => boolean): ShutRow =>
  async (row) =>
    naming(row) || (await Promise.all(namesIn(row).map(named))).includes(true)

/** Der Text ohne die Zeilen, die etwas nennen, das zu ist. */
export async function textSeen(text: string, shut: ShutRow): Promise<string> {
  const rows = text.split('\n')
  const closed = await Promise.all(rows.map(shut))
  return closed.includes(true) ? rows.filter((_, index) => !closed[index]).join('\n') : text
}

/** Wie `textSeen` für einen Text, dessen erste Zeile ihn benennt: Fehlt sie, fehlt er ganz. */
export async function headedSeen(text: string, shut: ShutRow): Promise<string | undefined> {
  const [head = ''] = text.split('\n', 1)
  return (await shut(head)) ? undefined : textSeen(text, shut)
}
