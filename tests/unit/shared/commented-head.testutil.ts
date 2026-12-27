/**
 * Köpfe mit Kommentaren an jeder Stelle und die Gegenprobe (native-pull-requests/32): Jeder Kommentar nennt Lage und
 * Eintrag, zu dem er gehört. Die Gegenprobe geht Zeile für Zeile über den Text, ohne den Schreiber und ohne `yaml`.
 */

/** Eine Zeile mit einem Eintrag: seine Wege (Eintrag der Liste, dann sein erstes Feld) und der Kommentar dahinter. */
interface EntryLine {
  line: string
  indent: number
  paths: string[]
  /** Die Wege, in denen die Zeile steht, von außen nach innen. */
  around: { indent: number; path: string }[]
  above: string[]
  behind: string | undefined
}

const FIELD = /^("(?:[^"\\]|\\.)*"|[^\s"'#][^:#]*):(?: (.*))?$/
const plain = (text: string) => {
  if (text.startsWith('"')) return String(JSON.parse(text))
  return text.startsWith("'") ? text.slice(1, -1).replaceAll("''", "'") : text
}
/** Ein Listeneintrag heißt nach seinem Inhalt, ein Abschnitt darin nach seinem ersten Wert. */
const labelOf = (rest: string) => plain(FIELD.exec(rest)?.[2] ?? rest)

/** Eine Zeile mit einem Eintrag, unter allem, was sie umgibt; `literal` ist die Tiefe, unter der ein Textblock folgt. */
function entryOf(line: string, indent: number, outside: EntryLine['around'], above: string[]) {
  const [, bare = '', behind] = /^(.*?)(?: (# @.*))?$/.exec(line)!
  let around = outside
  let rest = bare.trimStart()
  let at = indent
  const paths: string[] = []
  const enter = (part: string) => {
    const path = `${around.at(-1)?.path ?? ''}${part}`
    around = [...around, { indent: at, path }]
    paths.push(path)
  }
  if (rest.startsWith('- ')) {
    rest = rest.slice(2)
    enter(`[${labelOf(rest)}]`)
    at += 2
  }
  const field = FIELD.exec(rest)
  if (field) enter(`/${plain(field[1]!)}`)
  const entry: EntryLine = { line: bare, indent, paths, around, above, behind }
  return { entry, literal: /^[|>][-+\d]*$/.test(field?.[2] ?? rest) ? at : undefined }
}

/** Die Zeilen eines Kopfs in Blockschreibweise; `below` nennt je Kommentar darunter seinen Eintrag. */
function linesOf(head: string) {
  const entries: EntryLine[] = []
  const below: [comment: string, path: string][] = []
  let around: EntryLine['around'] = []
  let above: string[] = []
  let literal: number | undefined
  for (const line of head.replace(/\n$/, '').split('\n')) {
    const indent = /^ */.exec(line)![0].length
    if (literal !== undefined && (!line.trim() || indent > literal)) {
      entries.at(-1)!.line += `\n${line}`
      continue
    }
    literal = undefined
    if (/^\s*# @unter/.test(line)) {
      below.push([line.trim(), around.findLast((one) => one.indent < indent)?.path ?? ''])
      continue
    }
    if (/^\s*#/.test(line)) {
      above.push(line.trim())
      continue
    }
    const outside = around.filter((one) => one.indent < indent)
    const read = entryOf(line, indent, outside, above)
    entries.push(read.entry)
    around = read.entry.around
    literal = read.literal
    above = []
  }
  return { entries, below, last: above }
}

/** Der Kopf mit Kommentaren über und hinter jedem Eintrag und nach dem letzten jeder Sammlung, dazu am Anfang und Ende. */
export function withComments(head: string): string {
  const { entries } = linesOf(head)
  const lines = entries.flatMap(({ line, indent, paths, around }, at) => {
    const next = entries[at + 1]?.around ?? []
    // Was hier endet und etwas enthielt, von innen nach außen.
    const closed = around.filter(({ path }) => !paths.includes(path) && !next.some((one) => one.path === path))
    const [first, ...rest] = line.split('\n')
    const pad = ' '.repeat(indent)
    return [
      `${pad}# @über ${paths[0]}`,
      `${pad}#   zweite Zeile: @über ${paths[0]}`,
      [`${first} # @hinter ${paths.at(-1)}`, ...rest].join('\n'),
      ...closed.toReversed().map((one) => `${' '.repeat(one.indent + 2)}# @unter ${one.path}`)
    ]
  })
  return `${[...lines, '# @unter '].join('\n')}\n`
}

/** Jeder Kommentar mit der Stelle, an der er steht, in der Schreibweise des Kommentars selbst. */
export function commentPlaces(head: string): { comment: string; place: string }[] {
  const { entries, below, last } = linesOf(head)
  return [
    ...entries.flatMap(({ paths, above, behind }) => [
      ...above.map((comment) => ({ comment, place: `# @über ${paths[0]}` })),
      ...(behind === undefined ? [] : [{ comment: behind, place: `# @hinter ${paths.at(-1)}` }])
    ]),
    ...below.map(([comment, path]) => ({ comment, place: `# @unter ${path}` })),
    ...last.map((comment) => ({ comment, place: 'am Ende' }))
  ]
}

/** Die Wege aller Einträge. */
export const pathsIn = (head: string): string[] => linesOf(head).entries.flatMap(({ paths }) => paths)

/** Der Kopf einer Datei samt letztem Umbruch. */
export const headOf = (text: string): string => /^---\n([\s\S]*?\n)---\n/.exec(text)![1]!

const inHead = (text: string, change: (head: string) => string) => {
  const head = headOf(text)
  return `---\n${change(head)}${text.slice(4 + head.length)}`
}

/** Die Datei mit Kommentaren an jeder Stelle ihres Kopfs. */
export const commented = (text: string): string => inHead(text, withComments)

/** Die Datei ohne die Kommentare aus `commented`. */
export const uncommented = (text: string): string =>
  inHead(text, (head) => head.replace(/^ *#.*@.*\n/gm, '').replace(/ # @.*$/gm, ''))
