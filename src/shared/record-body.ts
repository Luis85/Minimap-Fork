/**
 * Der Rumpf einer PR-Akte unter ihrem Kopf (native-pull-requests/36): die Beschreibung, darunter die eigenen Abschnitte
 * und der Spiegel der Kommentare auf GitHub. App und Skripte nutzen diese eine Regel, damit eine Beschreibung sich beim
 * Übernehmen nicht vermehrt und eigener Text darunter stehen bleibt.
 *
 * Eine Beschreibung kann selbst Überschriften wie `## Kommentare` enthalten. Dann stehen zwei Marken um sie.
 * Die erste verbindet die Akte, den Text vor der ersten solchen Überschrift und den Teil ab dort mit der
 * Endezeile. Eine kopierte Endezeile allein macht keinen eigenen Abschnitt öffentlich. Ist der Text
 * dort derselbe wie in einer neu geholten Beschreibung, steht er nur einmal da. Der Zusatz `auch lokal` gibt
 * ihn beim nächsten Austausch der Beschreibung an die eigenen Abschnitte zurück.
 *
 * Rein, ohne Node und ohne Importe: Die Skripte laden das Modul direkt.
 */

export interface RecordBody {
  /** Die Kennung der Akte, zu der die Marken gehören. */
  id?: string | undefined
  /** Die ganze Beschreibung, wie sie in der Akte steht. */
  description: string
  /** Alles darunter, auch der Spiegel. */
  rest: string
  /** Die Prüfsumme aus der Zeile am Ende der Beschreibung; stimmt sie nicht, hat jemand darin von Hand geändert. */
  mark?: string | undefined
  /** Der Teil ab der ersten mehrdeutigen Überschrift stand zuvor auch bei den eigenen Abschnitten. */
  alsoLocal?: boolean | undefined
  /** Wenn der erneuerte Spiegel nun früher abweicht, bleibt nur dieser Anfang gemeinsam. */
  localLength?: number | undefined
  /** Der ursprüngliche Abstand zur nächsten eigenen Zeile, solange die Beschreibung den Teil davor mitbenutzt. */
  localBreak?: string | undefined
  /** Ein nachträglicher Einschub, gegebenenfalls neben einer erneuerten Liste. Er bleibt an Ort und Stelle, solange die Beschreibung dieselbe ist. */
  edit?: { original: string; heading: string; text: string } | undefined
  /** Alles vor der Kennung einschließlich der ersten Überschrift. */
  intro?: string | undefined
  /** Der Titel, zu dem die Überschrift beim Lesen gehörte. */
  title?: string | undefined
}

/** Die Überschrift des Spiegels; schreiben kann ihn nur das Skript (`scripts/lib/pr-record.mjs`). */
export const MIRROR = '## Kommentare auf GitHub'
/** Steht unter der Beschreibung, wenn es darunter noch nichts gibt. */
export const EMPTY_REST = '## Kommentare'

/** Ein leerer Listenpunkt setzt den Einzug um genau eine Spalte hinter die Marke, auch ohne Leerzeichen.
 * Er unterbricht keinen Absatz und endet bereits vor einer Leerzeile. */
function listContent(line: string, at: number, indents: number[], paragraph: boolean, next?: string) {
  const sibling = at < indents.at(-1)!
  while (at < indents.at(-1)!) indents.pop()
  while (at < indents.at(-1)! + 4) {
    const marker = /^([-+*]|\d{1,9}[.)])( +|$)/.exec(line.slice(at))
    if (!marker) break
    const empty = at + marker[0].length === line.length
    if (empty && ((!sibling && paragraph) || !next?.trim())) break
    const spaces = marker[2]!.length
    at += marker[1]!.length + (empty || spaces > 4 ? 1 : spaces)
    indents.push(at)
  }
  return at
}

/**
 * Ein eingerücktes Beispiel kann keinen Absatz unterbrechen. Ein Zaun in einer Liste endet spätestens
 * beim Ausrücken. Ein sonst offener Zaun darf die eigenen Abschnitte darunter nicht verschlucken.
 * Beim Maskieren bleiben alle Zeilen- und Zeichenpositionen erhalten.
 */
function outsideCode(text: string) {
  const lines = text.split('\n')
  const indents = [0]
  let open: { row: number; fence: string; indent: number } | undefined
  let paragraph = false
  function hide(start: number, end: number) {
    for (let i = start; i < end; i++) lines[i] = ' '.repeat(lines[i]!.length)
    paragraph = false
    open = undefined
  }
  for (const [row, line] of lines.entries()) {
    const expanded = line.split('\t').reduce((s, part) => s + ' '.repeat(4 - (s.length % 4)) + part)
    let at = expanded.search(/[^ ]/)
    if (at < 0) {
      paragraph = false
      continue
    }
    if (open && at < open.indent) hide(open.row, row)
    if (!open) at = listContent(expanded, at, indents, paragraph, lines[row + 1])
    const indent = indents.at(-1)!
    if (at >= indent + 4) {
      if (!open && !paragraph) hide(row, row + 1)
      continue
    }
    const content = expanded.slice(at)
    const match = /^(`{3,}|~{3,})([^\n]*)$/.exec(content)
    if (!match) {
      paragraph = !/^#{1,6}(?: |$)/.test(content)
      continue
    }
    const fence = match[1]!
    const info = match[2]!
    if (!open) {
      if (fence[0] !== '`' || !info.includes('`')) open = { row, fence, indent }
    } else if (fence.startsWith(open.fence) && /^ *$/.test(info)) hide(open.row, row + 1)
  }
  const openFrom = open && lines.slice(0, open.row).reduce((sum, line) => sum + line.length + 1, 0)
  return { visible: lines.join('\n'), lines, openFrom }
}

const ATX = /^( {0,3}(#{1,2})(?:\s+|$))([^\n]*)$/u
const UNDERLINE = /^ {0,3}(=+|-+)[ \t]*$/
const OWN = /^## (Kommentare|Übergaben|Mitarbeit)\b/iu

/** ATX- und unterstrichene Überschriften. Nur die Suche nutzt die vereinheitlichte Schreibweise. */
function headingAt(lines: string[], at: number) {
  const line = lines[at]!
  const atx = ATX.exec(line)
  if (atx) {
    const name = atx[3]!.trimEnd().replace(/(?<![ \t])[ \t]+#+$/, '')
    return { level: atx[2]!.length, name, indent: atx[1]!.length, rows: 1 }
  }
  const bar = UNDERLINE.exec(lines[at + 1] ?? '')
  if (!bar || !line.trim() || /^(?: {4}| {0,3}\t| {0,3}(?:#|>|[-+*] |<!--))/.test(line)) return
  const indent = line.length - line.trimStart().length
  return { level: bar[1]![0] === '=' ? 1 : 2, name: line.trim(), indent, rows: 2 }
}

const reference = (label: string) => label.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase()

type Section = { name: string; start: number; content: number; end: number; offset: number }

/** Klammern im Ziel bilden Paare, in einem zitierten Linktitel sind sie Text. Wie MarkdownIt
 * höchstens 32 Ebenen suchen. Auch ein unklarer Titel darf einen alten Abschnitt nicht freigeben. */
function linkEnd(line: string, at: number) {
  const title = /(?<=[ \t])(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')[ \t]*\)/y
  let depth = 0
  for (; at < line.length; at++) {
    const c = line[at]
    title.lastIndex = at
    if (!depth && title.test(line)) return title.lastIndex
    if (c === '\\') at++
    else if (c === '(' && ++depth > 32) return
    else if (c === ')' && depth-- === 0) return at + 1
  }
}

/** Nur der verlinkte Text zählt. Adresse, Titel und Referenz bleiben wie die Hervorhebung in der Akte. */
function sectionName(line: string, references: Set<string>) {
  const links = /\[([^[\]]+)\](\[[^[\]]*\]|\([ \t]*(?:<(?:\\.|[^<>\\])*>)?)?/g
  let text = ''
  let start = 0
  for (let match; (match = links.exec(line));) {
    const label = match[1]!
    if (!match[2] && !references.has(reference(label))) continue
    let end = match[2]?.startsWith('(') ? linkEnd(line, links.lastIndex) : links.lastIndex
    if (!end && references.has(reference(label))) end = match.index + label.length + 2
    if (!end) break
    text += line.slice(start, match.index) + label
    start = links.lastIndex = end
  }
  const visible = (text + line.slice(start)).replace(/<\/?a(?:[ \t][^<>]*)?>/gi, '')
  const name = visible.normalize('NFC').replace(/[*_`~]/g, '')
  return '## ' + name.trim().replace(/\s+/gu, ' ')
}

/** Die Abschnitte der Akte mit Zeilennummern für das Skript und Textpositionen für den gemeinsamen Leser.
 * `openFrom` ist der Zeilenanfang eines nicht geschlossenen Codebeispiels. */
export function recordLayout(text: string) {
  const { visible, lines, openFrom } = outsideCode(text)
  const definitions = visible.matchAll(/(?<![^\n]) {0,3}\[([^[\]]+)\]:[ \t]*(?:\n[ \t]*(?!#{1,6}[ \t]))?(?=\S)/g)
  const references = new Set(Array.from(definitions, ([, key]) => (/\n[ \t]*\n/.test(key!) ? '' : reference(key!))))
  const sections: Section[] = []
  let title: { offset: number; end: number; name: string; at: number } | undefined
  let next = 0
  let own = text.length
  for (let row = 0; row < lines.length; row++) {
    const start = row
    const offset = next
    const heading = headingAt(lines, row)
    next += lines[row]!.length + 1
    if (!heading) continue
    const { level, name, indent, rows } = heading
    if (rows === 2) next += lines[++row]!.length + 1
    if (level === 1) {
      title ??= { offset, end: next - 1, name, at: offset + indent }
      continue
    }
    const normalized = sectionName(name, references)
    const previous = sections.at(-1)
    if (previous) previous.end = start
    sections.push({ name: normalized, start, content: row + 1, end: lines.length, offset })
    if (own === text.length && OWN.test(normalized)) own = offset
  }
  return { visible, lines, title, sections, own, open: openFrom !== undefined, openFrom }
}

const BEGIN = /(?<![^\n])<!-- minimap: Beschreibung (\d+-[0-9a-f]{8}) (\d+-[0-9a-f]{8}) (\d+-[0-9a-f]{8}) -->(?![^\n])/
const END = /(?<![^\n])<!-- minimap: Ende der Beschreibung (\d+-[0-9a-f]{8})( auch lokal(?: (\d+))?)? -->(?![^\n])/g
/** An so vielen Zeilen sucht der Leser eigenen Text, den jemand in die Beschreibung schrieb. */
const MAX_PLACES = 2000

/** Ohne äußere Leerzeilen. Einrückung und Leerzeichen am Zeilenende bleiben, etwa für Markdown-Umbrüche. */
const stripped = (text: string): string => text.replace(/^(?:[ \t]*\n)+/, '').replace(/(?<!\n)\n+$/, '')
const joined = (...parts: readonly string[]): string => parts.filter(Boolean).join('\n\n')

/** Der Teil der Beschreibung, der sich ohne Endezeile wie eigene Abschnitte läse. */
const ambiguous = (text: string): string => text.slice(recordLayout(text).own)

/** Länge und FNV-1a: Sie erkennt einen geänderten Text wieder, sie schützt nichts. */
function checksum(text: string): string {
  let hash = 0x811c9dc5
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193)
  return `${text.length}-${(hash >>> 0).toString(16).padStart(8, '0')}`
}

/** Gibt es keine verlässliche Grenze, bleiben die fraglichen Abschnitte privat, auch eine kopierte Endezeile. */
function unmarked(content: string, suspect?: number): RecordBody {
  const layout = recordLayout(content)
  let at = layout.own
  if (suspect !== undefined) {
    const first = layout.sections[0]?.offset ?? content.length
    at = first < suspect ? first : 0
  }
  return { description: content.slice(0, at).trimEnd(), rest: stripped(content.slice(at)) }
}

/** Nur wenn der übrige Text genau zur Endezeile passt, lässt sich eine Ergänzung vom PR-Text trennen. */
function recovered(body: RecordBody): RecordBody | undefined {
  const { description, mark } = body
  const tail = ambiguous(description)
  if (!mark || !tail) return
  const shared = body.alsoLocal && body.localLength === undefined
  const extra = insertedIn(tail, mark) ?? (shared && insertedBesideMirror(tail, mark))
  if (!extra) return
  const { before, heading, text } = extra
  const edit = { original: description, heading, text }
  return { ...body, description: description.slice(0, -tail.length) + before, edit }
}

/** Nur der nachgewiesene Anfang bleibt öffentlich, auch wenn die Rauten der Überschrift fehlen. */
function uncertain(content: string, prefix: string, end?: RegExpMatchArray): RecordBody {
  const part = content.slice(prefix.length, end?.index)
  const rest = end ? content.slice(end.index! + end[0].length) : ''
  return { description: prefix.trimEnd(), rest: joined(stripped(part), stripped(rest)) }
}

function toEnd(content: string, match: RegExpExecArray): RecordBody {
  const above = content.slice(0, match.index)
  const description = above.trimEnd()
  return {
    description,
    mark: match[1]!,
    alsoLocal: Boolean(match[2]),
    localLength: match[3] ? Number(match[3]) : undefined,
    localBreak: match[2] ? above.slice(description.length) : undefined,
    rest: stripped(content.slice(match.index + match[0].length))
  }
}

/**
 * Auch bei vielen kopierten Endezeilen prüfen wir höchstens einen Text der richtigen Länge
 * und eine nachträgliche Ergänzung. Eine unveränderte Beschreibung mit offenem Codeblock kann
 * die echte Endezeile verdecken, aber nur sie passt in Länge und Prüfsumme zur Anfangsmarke.
 */
function marked(content: string, prefix: string, mark: string): RecordBody {
  const { visible } = outsideCode(content)
  const length = prefix.length + Number.parseInt(mark, 10)
  let last: RegExpExecArray | undefined
  for (const match of content.matchAll(END)) {
    if (match[1] !== mark) continue
    const above = content.slice(0, match.index).trimEnd()
    if (above.length === length && above.startsWith(prefix) && checksum(above.slice(prefix.length)) === mark)
      return toEnd(content, match)
    if (visible[match.index] === '<') last = match
  }
  const edited = last && recovered(toEnd(content, last))
  if (edited?.description.startsWith(prefix) && checksum(edited.description.slice(prefix.length)) === mark)
    return edited
  return uncertain(content, prefix, last)
}

function readContent(content: string, id = ''): RecordBody {
  const { visible } = outsideCode(content)
  const start = BEGIN.exec(visible)
  if (!start) {
    const end = visible.search(END)
    return unmarked(content, end === -1 ? undefined : end)
  }
  if (start.index > 0) {
    const before = unmarked(content.slice(0, start.index))
    return { ...before, rest: joined(before.rest, content.slice(start.index)) }
  }
  const body = stripped(content.slice(start[0].length))
  const prefix = body.slice(0, Number.parseInt(start[2]!, 10))
  if (checksum(id) !== start[1] || checksum(prefix) !== start[2]) return { description: '', rest: content }
  return marked(body, prefix, start[3]!)
}

const LABEL = /(?<![^\n])`([a-zA-Z0-9._-]+)` · (?:[^\n]* · )?Stufe: [^\n]*/
const titleLine = (title: string) => '# ' + String(title).replace(/[\r\n]+/g, ' ')

/**
 * Alles vor der Kennung bleibt bei der Akte, auch ein Vorwort. In alten Akten ohne Kennung übernimmt diese Rolle
 * die erste Überschrift. Eine Überschrift in der Beschreibung hinter der Kennung gehört dagegen zur Beschreibung.
 */
export function readBody(text: string, title?: string, id?: string): RecordBody {
  const source = stripped(text.replaceAll('\r\n', '\n'))
  const { visible, own, title: heading } = recordLayout(source)
  const label = LABEL.exec(visible.slice(0, own))
  const valid = label && (!id || id === label[1]) ? label : undefined
  const owner = id ?? valid?.[1]
  const end = valid ? valid.index + valid[0].length : heading && heading.offset < own ? heading.end : 0
  if (!end) return { ...readContent(source, id), id }
  const intro = stripped(source.slice(0, valid?.index ?? end))
  return { ...readContent(stripped(source.slice(end)), owner), id: owner, intro, title }
}

/** Nur eine Überschrift, die dem bisherigen Titel gleicht, folgt dem neuen Titel (E306). */
export function bodyHeading({ intro = '', title: previous }: RecordBody, title: string): string {
  const heading = recordLayout(intro).title
  if (!heading) return joined(intro, titleLine(title))
  const { name, at } = heading
  if (!name || !previous) return intro
  const wrapper = ['', '**', '__'].find((edge) => name === edge + previous + edge)
  if (wrapper === undefined) return intro
  const start = at + wrapper.length
  return intro.slice(0, start) + titleLine(title).slice(2) + intro.slice(start + previous.length)
}

/** Der Rumpf als Text; ohne `mark` mit Endezeile nur, wenn er sich ohne sie anders läse. */
export function bodyText(body: RecordBody): string {
  const { description, rest, mark, alsoLocal, localLength, localBreak, edit, id = '' } = body
  const below = rest || (alsoLocal ? '' : EMPTY_REST)
  const plain = joined(description, below)
  // Auch eine erst später lokal ergänzte Codezeile kann einen offenen Block der Beschreibung schließen.
  // Deshalb bekommt er die Grenze schon beim ersten Schreiben, solange die eigenen Abschnitte noch erkennbar sind.
  const layout = recordLayout(description)
  const read = mark === undefined && !layout.open ? readContent(plain, id) : undefined
  if (read && !read.mark && read.description === description && read.rest === below) return plain
  const tail = description.slice(layout.own)
  const prefix = description.slice(0, description.length - tail.length)
  const sum = mark ?? checksum(tail)
  const begin = `<!-- minimap: Beschreibung ${checksum(id)} ${checksum(prefix)} ${sum} -->`
  const shared = localLength === undefined ? ' auch lokal' : ` auch lokal ${localLength}`
  const end = `<!-- minimap: Ende der Beschreibung ${sum}${alsoLocal ? shared : ''} -->`
  // Der Abstand vor der Endezeile bewahrt auch einzelne Umbrüche, Leerzeilen und Markdown-Zeilenenden.
  return joined(begin, edit?.original ?? description) + (localBreak ?? '\n\n') + joined(end, below)
}

/** Fügt Text am Ende des Abschnitts `heading` an und legt ihn bei Bedarf darunter an. */
export function appendUnder(sections: string, heading: string, text: string): string {
  const name = recordLayout(heading).sections[0]?.name
  const section = recordLayout(sections).sections.find((s) => s.name === name)
  if (!section) return joined(sections, heading + '\n' + text)
  const lines = sections.split('\n')
  lines.splice(section.end, 0, text)
  return lines.join('\n')
}

/** Alles unter der Beschreibung ohne den Spiegel der GitHub-Kommentare. */
export function withoutMirror(rest: string): string {
  const sections = recordLayout(rest).sections
  let at = 0
  let skip = false
  const kept = rest.split('\n').filter((_, row) => {
    if (sections[at]?.start === row) skip = sections[at++]!.name === MIRROR
    return !skip
  })
  return stripped(kept.join('\n'))
}

/** Kandidaten für einen Einschub. Er beginnt an einer Zeile oder endet vor einem Umbruch,
 * etwa wenn jemand Leerzeichen für den Markdown-Umbruch an die vorige Zeile gesetzt hat. */
function lineStarts(text: string, extra: number): number[] {
  // Beim Lesen fremder Akten begrenzen wir auch die insgesamt geprüfte Textmenge.
  const limit = Math.min(MAX_PLACES, Math.floor(8_000_000 / text.length))
  const starts = [0]
  for (let at = text.indexOf('\n'); at >= 0 && starts.length < limit; at = text.indexOf('\n', at + 1)) {
    if (text[at + extra] === '\n') starts.push(at + 1)
    if (at >= extra && /[ \t]/.test(text[at - extra]!)) starts.push(at - extra)
  }
  return starts
}

/**
 * Der zusammenhängende Text, den jemand in den Teil mit der Prüfsumme `mark` geschrieben hat, mit der Überschrift
 * darüber; `undefined`, wenn mehr als das geändert ist.
 */
function insertedIn(tail: string, mark: string) {
  const length = Number.parseInt(mark, 10)
  const extra = tail.length - length
  if (extra <= 0 || !length) return undefined
  const at = [length, ...lineStarts(tail, extra)].find(
    (start) => checksum(tail.slice(0, start) + tail.slice(start + extra)) === mark
  )
  if (at === undefined) return undefined
  const heading = recordLayout(tail).sections.findLast((s) => s.offset < at)
  const local =
    heading && heading.name !== MIRROR
      ? tail
          .slice(heading.offset)
          .split('\n', heading.content - heading.start)
          .join('\n')
      : EMPTY_REST
  // Ein Einschub unter einem Spiegel der Beschreibung gehört zu den eigenen Kommentaren.
  return {
    before: tail.slice(0, at) + tail.slice(at + extra),
    heading: local,
    text: stripped(tail.slice(at, at + extra))
  }
}

/** Eine Marke für die Kommentarzeilen. Ihre Zuordnung zur Akte und zum Pull Request prüft das Skript. */
export function mirrorStamps(line: string): string[] | undefined {
  return /^ {0,3}<!-- minimap: GitHub((?: [0-9a-f]{24})*) -->[ \t]*$/.exec(line)?.[1]?.split(' ').slice(1)
}

/** Nur in einer ohnehin mitbenutzten Passage kann neben der Liste eine zweite, eigene Ergänzung stehen.
 * Die Liste ist ein Kandidat, kein Beleg. Erst die Prüfsumme über den Text ohne beide Einschübe zählt.
 */
function insertedBesideMirror(tail: string, mark: string) {
  const { lines } = recordLayout(tail)
  const end = lines.findIndex((line) => mirrorStamps(line)?.length)
  if (end < 0) return
  const start = end - mirrorStamps(lines[end]!)!.length
  if (start < 1 || !lines.slice(start, end).every((line) => line.startsWith('- '))) return
  const raw = tail.split('\n')
  raw.splice(start, end - start + 1)
  return insertedIn(raw.join('\n'), mark)
}

/** Die Zeilen der Beschreibung, die zugleich zur Akte gehören. */
export function sharedPart(body: RecordBody): string {
  if (!body.alsoLocal) return ''
  if (body.localLength === undefined && body.edit) return ambiguous(body.edit.original)
  return ambiguous(body.description).slice(0, body.localLength)
}

/** Die eigenen Zeilen wieder zusammenfügen, bevor jemand einen Abschnitt sucht oder darin schreibt. */
function localSections(body: RecordBody): string {
  const local = sharedPart(body)
  if (!local) return body.rest
  return stripped(local + (body.localBreak ?? '\n\n') + body.rest)
}

/** Nur ganze Zeilen können zugleich lokal und in der Beschreibung stehen. */
function sharedLines(kept: string, tail: string) {
  if (!tail.includes('\n') || !kept.startsWith(tail)) return
  const suffix = kept.slice(tail.length)
  const localBreak = /^(?:[ \t]*\n)+/.exec(suffix)?.[0]
  if (suffix && !localBreak) {
    if (suffix.trim()) return
    return { localBreak: suffix + '\n', rest: '' }
  }
  return { localBreak, rest: suffix.slice(localBreak?.length) }
}

/** Ein eigener Einschub und eine erneuerte Liste dürfen die gemeinsamen Zeilen trennen.
 * Nur wenn der Leser aus dem Ergebnis genau die Beschreibung zurückgewinnt, bleiben die Zeilen geteilt.
 */
function sharedWithInsertions(kept: string, description: string) {
  const tail = ambiguous(description)
  const plain = sharedLines(kept, tail)
  if (plain || !tail.includes('\n') || !kept) return plain && { ...plain, edit: undefined }
  const lines = kept.split('\n')
  let end = 0
  for (const needed of tail.split('\n')) {
    const name = needed.trimEnd()
    while (end < lines.length && lines[end]!.trimEnd() !== name) end++
    if (end >= lines.length) return
    end++
  }
  const raw = lines.slice(0, end).join('\n').trimEnd()
  const split = sharedLines(kept, raw)
  if (!split) return
  const original = description.slice(0, -tail.length) + raw
  const part = recovered({ description: original, mark: checksum(tail), rest: split.rest, alsoLocal: true })
  if (part?.description === description) return { ...split, edit: part.edit }
}

/**
 * Ändert auch einen Abschnitt, den die Grenze der Beschreibung mitten im Absatz teilt.
 * Der Abgleich kann dabei einen mitbenutzten Kommentar ersetzen. Dann bleibt nur der unveränderte
 * Anfang bis zur letzten gemeinsamen Zeile lokal und der alte Kommentar allein in der Beschreibung.
 */
export function changeSections(body: RecordBody, update: (sections: string) => string): RecordBody {
  const local = localSections(body)
  const changed = update(local)
  if (local === changed) return body
  if (!body.alsoLocal) return { ...body, rest: changed }
  const tail = ambiguous(body.description)
  const shared = sharedWithInsertions(changed, body.description)
  if (shared) return { ...body, ...shared, localLength: undefined }
  let at = 0
  while (at < tail.length && tail[at] === changed[at]) at++
  const length = at === changed.length && tail[at] === '\n' ? at : tail.lastIndexOf('\n', at - 1)
  const part = length > 0 ? sharedLines(changed, tail.slice(0, length)) : undefined
  return {
    ...body,
    edit: body.localLength === undefined ? undefined : body.edit,
    alsoLocal: Boolean(part),
    localLength: part ? length : undefined,
    localBreak: part?.localBreak,
    rest: part?.rest ?? changed
  }
}

/**
 * Der Rumpf mit dieser Beschreibung statt der bisherigen. Dieselbe noch einmal ändert nichts, eine andere ersetzt die
 * alte ganz; eigene Abschnitte bleiben einmal stehen.
 */
export function withDescription(body: RecordBody, next: string): RecordBody {
  const description = stripped(next.replaceAll('\r\n', '\n')).trimEnd()
  if (body.description === description) return body
  const tail = ambiguous(description)
  const own = localSections(body)
  const separate = body.edit && (!body.alsoLocal || body.localLength !== undefined) ? body.edit : undefined
  const kept = separate ? appendUnder(own, separate.heading, separate.text) : own
  // Gleichlautender Text belegt keine Herkunft. Der Zusatz an der Endezeile bewahrt den lokalen Anteil.
  const shared = sharedWithInsertions(kept, description)
  return {
    ...body,
    description,
    rest: shared?.rest ?? kept,
    edit: shared?.edit,
    alsoLocal: Boolean(shared),
    localLength: undefined,
    localBreak: shared?.localBreak,
    mark: tail ? checksum(tail) : undefined
  }
}
