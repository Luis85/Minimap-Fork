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
  /** Ein einziger nachträglicher Einschub. Er bleibt an Ort und Stelle, solange die Beschreibung dieselbe ist. */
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

// `$` und `^` gälten mit `m` auch an anderen Zeichen als `\n`; hier zählt eine ganze Zeile.
/** Hier endet die Beschreibung einer Akte ohne Endezeile. */
const OWN_SECTION = /(?<![^\n]) {0,3}##[ \t]+(?:Kommentare|Übergaben|Mitarbeit)(?![^ \t\n])/
const BEGIN = /(?<![^\n])<!-- minimap: Beschreibung (\d+-[0-9a-f]{8}) (\d+-[0-9a-f]{8}) (\d+-[0-9a-f]{8}) -->(?![^\n])/
const SECTION = /(?<![^\n]) {0,3}##(?=[ \t\n]|$)/
const END = /(?<![^\n])<!-- minimap: Ende der Beschreibung (\d+-[0-9a-f]{8})( auch lokal(?: (\d+))?)? -->(?![^\n])/g
/** So viele Endezeilen prüft der Leser; Minimap schreibt eine, weitere kommen nur mit kopiertem Text hinein. */
const MAX_ENDS = 16
/** An so vielen Zeilen sucht der Leser eigenen Text, den jemand in die Beschreibung schrieb. */
const MAX_PLACES = 2000

function cutAt(text: string, heading: RegExp): number {
  const at = text.search(heading)
  return at < 0 ? text.length : at
}

/** Ohne äußere Leerzeilen. Einrückung und Leerzeichen am Zeilenende bleiben, etwa für Markdown-Umbrüche. */
const stripped = (text: string): string => text.replace(/^(?:[ \t]*\n)+/, '').replace(/\n+$/, '')
const joined = (...parts: readonly string[]): string => parts.filter(Boolean).join('\n\n')

/** Der Teil der Beschreibung, der sich ohne Endezeile wie eigene Abschnitte läse. */
const ambiguous = (text: string): string => text.slice(cutAt(text, OWN_SECTION))

/** Länge und FNV-1a: Sie erkennt einen geänderten Text wieder, sie schützt nichts. */
function checksum(text: string): string {
  let hash = 0x811c9dc5
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193)
  return `${text.length}-${(hash >>> 0).toString(16).padStart(8, '0')}`
}

/** Gibt es keine verlässliche Grenze, bleiben die fraglichen Abschnitte privat, auch eine kopierte Endezeile. */
function unmarked(content: string, suspect?: number): RecordBody {
  let at = cutAt(content, OWN_SECTION)
  if (suspect !== undefined) {
    const first = cutAt(content, SECTION)
    at = first < suspect ? first : 0
  }
  return { description: content.slice(0, at).trimEnd(), rest: stripped(content.slice(at)) }
}

/** Eine einzelne Ergänzung ist erkennbar, wenn der übrige Text wieder genau zur Endezeile passt. */
function recovered(body: RecordBody): RecordBody | undefined {
  const { description, mark } = body
  const tail = ambiguous(description)
  if (!mark || !tail) return
  const extra = insertedIn(tail, mark)
  if (!extra) return
  const { before, heading, text } = extra
  return {
    ...body,
    description: description.slice(0, -tail.length) + before,
    edit: { original: description, heading, text }
  }
}

/** Nur der nachgewiesene Anfang bleibt öffentlich, auch wenn die Rauten der Überschrift fehlen. */
function uncertain(content: string, prefix: string, end?: RegExpMatchArray): RecordBody {
  const part = content.slice(prefix.length, end?.index)
  const rest = end ? content.slice(end.index! + end[0].length) : ''
  return { description: prefix.trimEnd(), rest: joined(stripped(part), stripped(rest)) }
}

function marked(content: string, prefix: string, mark: string): RecordBody {
  const matches = Array.from(content.matchAll(END)).filter((match) => match[1] === mark)
  const ends = matches.slice(-MAX_ENDS).map((match) => {
    const above = content.slice(0, match.index)
    return {
      description: above.trimEnd(),
      mark,
      alsoLocal: Boolean(match[2]),
      localLength: match[3] ? Number(match[3]) : undefined,
      localBreak: match[2] ? above.slice(above.trimEnd().length) : undefined,
      rest: stripped(content.slice(match.index + match[0].length))
    }
  })
  const exact = ends.findLast(
    ({ description }) => description.startsWith(prefix) && checksum(description.slice(prefix.length)) === mark
  )
  if (exact) return exact
  const last = ends.at(-1)
  const edited = last && recovered(last)
  if (edited?.description.startsWith(prefix) && checksum(edited.description.slice(prefix.length)) === mark)
    return edited
  return uncertain(content, prefix, matches.at(-1))
}

function readContent(content: string, id = ''): RecordBody {
  const start = BEGIN.exec(content)
  if (!start) {
    const end = content.search(END)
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

/** Eine ATX-Überschrift darf bis zu drei Leerzeichen vor den Rauten haben. Vier leiten Code ein. */
const HEADING = /(?<![^\n])( {0,3}#(?:[ \t]+|(?=\n|$)))([^\n]*)/

/** Der Name einer Überschrift zweiter Ebene, einschließlich der Rauten wie bei `EMPTY_REST`. */
export function sectionHeading(line: string): string | undefined {
  if (!SECTION.test(line)) return
  const name = line
    .trimEnd()
    .replace(/(?<![ \t])[ \t]+#+$/, '')
    .replace(/^ {0,3}##[ \t]*/, '')
  return '## ' + name
}

const LABEL = /(?<![^\n])`([a-zA-Z0-9._-]+)` · (?:[^\n]* · )?Stufe: [^\n]*/
const titleLine = (title: string) => '# ' + String(title).replace(/[\r\n]+/g, ' ')

/**
 * Alles vor der Kennung bleibt bei der Akte, auch ein Vorwort. In alten Akten ohne Kennung übernimmt diese Rolle
 * die erste Überschrift. Eine Überschrift in der Beschreibung hinter der Kennung gehört dagegen zur Beschreibung.
 */
export function readBody(text: string, title?: string, id?: string): RecordBody {
  const source = stripped(text.replaceAll('\r\n', '\n'))
  const start = source.slice(0, cutAt(source, OWN_SECTION))
  const label = LABEL.exec(start)
  const heading = HEADING.exec(start)
  const at = label && (!id || id === label[1]) ? label : heading
  const owner = id ?? label?.[1]
  if (!at) return { ...readContent(source, id), id }
  const end = at.index + at[0].length
  const intro = stripped(source.slice(0, at === label ? at.index : end))
  return { ...readContent(stripped(source.slice(end)), owner), id: owner, intro, title }
}

/** Nur eine Überschrift, die dem bisherigen Titel gleicht, folgt dem neuen Titel (E306). */
export function bodyHeading({ intro = '', title: previous }: RecordBody, title: string): string {
  const heading = HEADING.exec(intro)
  if (!heading) return joined(intro, titleLine(title))
  const name = heading[2]!.trimEnd().replace(/(?<![ \t])[ \t]+#+$/, '')
  if (previous === undefined || !name || name !== previous) return intro
  return intro.replace(HEADING, () => heading[1] + titleLine(title).slice(2) + heading[2]!.slice(name.length))
}

/** Der Rumpf als Text; ohne `mark` mit Endezeile nur, wenn er sich ohne sie anders läse. */
export function bodyText({
  description,
  rest,
  mark,
  alsoLocal,
  localLength,
  localBreak,
  edit,
  id = ''
}: RecordBody): string {
  const below = rest || (alsoLocal ? '' : EMPTY_REST)
  const plain = joined(description, below)
  const read = mark === undefined ? readContent(plain, id) : undefined
  if (read && !read.mark && read.description === description && read.rest === below) return plain
  const tail = ambiguous(description)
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
  const lines = sections.split('\n')
  const name = sectionHeading(heading)
  const at = lines.findIndex((line) => sectionHeading(line) === name)
  if (at < 0) return joined(sections, `${heading}\n${text}`)
  const end = lines.findIndex((line, index) => index > at && SECTION.test(line))
  lines.splice(end < 0 ? lines.length : end, 0, text)
  return lines.join('\n')
}

/** Alles unter der Beschreibung ohne den Spiegel der GitHub-Kommentare; sein Abschnitt reicht bis zur nächsten Überschrift. */
export function withoutMirror(rest: string): string {
  let isKept = true
  const kept = rest.split('\n').filter((line) => {
    const heading = sectionHeading(line)
    if (heading) isKept = heading !== MIRROR
    return isKept
  })
  return stripped(kept.join('\n'))
}

/** Wo in `text` eine Zeile beginnt, höchstens `MAX_PLACES`. */
function lineStarts(text: string): number[] {
  // Beim Lesen fremder Akten begrenzen wir auch die insgesamt geprüfte Textmenge.
  const limit = Math.min(MAX_PLACES, Math.floor(8_000_000 / text.length))
  const starts = [0]
  for (let at = text.indexOf('\n'); at >= 0 && starts.length < limit; at = text.indexOf('\n', at + 1))
    starts.push(at + 1)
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
  const at = [length, ...lineStarts(tail)].find(
    (start) =>
      (start === length || tail[start + extra - 1] === '\n') &&
      checksum(tail.slice(0, start) + tail.slice(start + extra)) === mark
  )
  if (at === undefined) return undefined
  const heading = tail
    .slice(0, at)
    .split('\n')
    .findLast((line) => SECTION.test(line))
  // Ein Einschub unter einem Spiegel der Beschreibung gehört zu den eigenen Kommentaren.
  return {
    before: tail.slice(0, at) + tail.slice(at + extra),
    heading: !heading || sectionHeading(heading) === MIRROR ? EMPTY_REST : heading,
    text: stripped(tail.slice(at, at + extra))
  }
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

/** Eine neu gespiegelte Liste kann zwischen zwei mitbenutzten Abschnitten stehen.
 * Sie bleibt an Ort und Stelle, wenn die Leseregel sie eindeutig als Einschub erkennt. */
function sharedWithMirror(kept: string, description: string) {
  const tail = ambiguous(description)
  const plain = sharedLines(kept, tail)
  if (plain || !tail || !kept) return plain && { ...plain, edit: undefined }
  let at = 0
  while (at < tail.length && tail[at] === kept[at]) at++
  const start = kept.lastIndexOf('\n', at - 1) + 1
  const mark = kept.indexOf('\n<!-- minimap: GitHub ', start)
  if (mark < 0 || !start) return
  const end = kept.indexOf('\n', mark + 1)
  if (end < 0 || !kept.startsWith(tail.slice(start), end + 1)) return
  const raw = kept.slice(0, tail.length + end + 1 - start)
  const split = sharedLines(kept, raw)
  if (!split) return
  const original = description.slice(0, -tail.length) + raw
  const part = recovered({ description: original, mark: checksum(tail), rest: split.rest })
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
  const shared = sharedWithMirror(changed, body.description)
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
  const shared = sharedWithMirror(kept, description)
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
