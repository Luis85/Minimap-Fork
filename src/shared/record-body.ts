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
const MIRROR = /^## Kommentare auf GitHub[ \t]*$/
/** Steht unter der Beschreibung, wenn es darunter noch nichts gibt. */
export const EMPTY_REST = '## Kommentare'

// `$` und `^` gälten mit `m` auch an anderen Zeichen als `\n`; hier zählt eine ganze Zeile.
/** Hier endet die Beschreibung einer Akte ohne Endezeile. */
const OWN_SECTION = /(?<![^\n])## (?:Kommentare|Übergaben|Mitarbeit)(?![^ \t\n])/
const BEGIN = /(?<![^\n])<!-- minimap: Beschreibung (\d+-[0-9a-f]{8}) (\d+-[0-9a-f]{8}) (\d+-[0-9a-f]{8}) -->(?![^\n])/
const SECTION = /(?<![^\n])## /
const END = /(?<![^\n])<!-- minimap: Ende der Beschreibung (\d+-[0-9a-f]{8})( auch lokal)? -->(?![^\n])/g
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
  return { description: content.slice(0, at).trim(), rest: stripped(content.slice(at)) }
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
  return { description: prefix.trim(), rest: joined(stripped(part), stripped(rest)) }
}

function marked(content: string, prefix: string, mark: string): RecordBody {
  const matches = Array.from(content.matchAll(END)).filter((match) => match[1] === mark)
  const ends = matches.slice(-MAX_ENDS).map((match) => {
    const above = content.slice(0, match.index)
    return {
      description: above.trim(),
      mark,
      alsoLocal: Boolean(match[2]),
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

const HEADING = /(?<![^\n])# [^\n]*/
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
  if (previous === undefined || heading[0] !== titleLine(previous)) return intro
  return intro.replace(HEADING, () => titleLine(title))
}

/** Der Rumpf als Text; ohne `mark` mit Endezeile nur, wenn er sich ohne sie anders läse. */
export function bodyText({ description, rest, mark, alsoLocal, localBreak, edit, id = '' }: RecordBody): string {
  const below = rest || (alsoLocal ? '' : EMPTY_REST)
  const plain = joined(description, below)
  const read = mark === undefined ? readContent(plain, id) : undefined
  if (read && !read.mark && read.description === description && read.rest === below) return plain
  const tail = ambiguous(description)
  const prefix = description.slice(0, description.length - tail.length)
  const sum = mark ?? checksum(tail)
  const begin = `<!-- minimap: Beschreibung ${checksum(id)} ${checksum(prefix)} ${sum} -->`
  const end = `<!-- minimap: Ende der Beschreibung ${sum}${alsoLocal ? ' auch lokal' : ''} -->`
  // Der Abstand vor der Endezeile bewahrt auch einzelne Umbrüche, Leerzeilen und Markdown-Zeilenenden.
  return joined(begin, edit?.original ?? description) + (localBreak ?? '\n\n') + joined(end, below)
}

/** Fügt Text am Ende des Abschnitts `heading` an und legt ihn bei Bedarf darunter an. */
export function appendUnder(sections: string, heading: string, text: string): string {
  const lines = sections.split('\n')
  const at = lines.indexOf(heading)
  if (at < 0) return joined(sections, `${heading}\n${text}`)
  const end = lines.findIndex((line, index) => index > at && line.startsWith('## '))
  lines.splice(end < 0 ? lines.length : end, 0, text)
  return lines.join('\n')
}

/** Alles unter der Beschreibung ohne den Spiegel der GitHub-Kommentare; sein Abschnitt reicht bis zur nächsten Überschrift. */
export function withoutMirror(rest: string): string {
  let isKept = true
  const kept = rest.split('\n').filter((line) => {
    if (line.startsWith('## ')) isKept = !MIRROR.test(line)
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
    .findLast((line) => line.startsWith('## '))
  // Ein Einschub unter einem Spiegel der Beschreibung gehört zu den eigenen Kommentaren.
  return {
    before: tail.slice(0, at) + tail.slice(at + extra),
    heading: !heading || MIRROR.test(heading) ? EMPTY_REST : heading,
    text: stripped(tail.slice(at, at + extra))
  }
}

/** Ergänzt einen bisher doppelt belegten Spiegel um die neuen Kommentare, unter derselben Überschrift. */
function restored(local: string, rest: string, gap = '\n\n'): string {
  if (!rest) return local
  const title = /(?<![^\n])## Kommentare auf GitHub[ \t]*(?![^\n])/
  const before = title.exec(local)
  const current = title.exec(rest)
  if (!before || !current) return local + gap + rest
  const end = before.index + before[0].length
  const at = end + cutAt(local.slice(end), SECTION)
  const below = rest.slice(current.index + current[0].length)
  // Die beim Teilen ergänzte Überschrift gehört nur zum vorübergehend abgetrennten Rest.
  if (at === local.length && !current.index) return local + gap + stripped(below)
  const next = cutAt(below, SECTION)
  const front = stripped(local.slice(0, at))
  const amended = joined(front, stripped(below.slice(0, next))) + local.slice(front.length)
  const other = stripped(rest.slice(0, current.index) + below.slice(next))
  return other ? amended + gap + other : amended
}

/** Die Zeilen der Beschreibung, die zugleich zur Akte gehören. */
export function sharedPart(body: RecordBody): string {
  return body.alsoLocal ? ambiguous(body.description) : ''
}

/** Ein doppelt belegter Abschnitt gehört nach dem Austausch weiter zur Akte. Ebenso eine lokale Ergänzung. */
function ownText(body: RecordBody): string {
  const { rest, edit } = body
  const local = sharedPart(body)
  const kept = local ? restored(local, rest, body.localBreak) : rest
  return edit ? appendUnder(kept, edit.heading, edit.text) : kept
}

/** Nur ganze Zeilen können zugleich lokal und in der Beschreibung stehen. */
function sharedLines(kept: string, tail: string) {
  if (!tail.includes('\n') || !kept.startsWith(tail)) return
  const suffix = kept.slice(tail.length)
  const localBreak = /^(?:[ \t]*\n)+/.exec(suffix)?.[0]
  if (suffix && !localBreak) return
  let rest = suffix.slice(localBreak?.length)
  if (rest && !rest.startsWith('## ')) {
    const heading = tail.split('\n').findLast((line) => line.startsWith('## '))
    if (heading && MIRROR.test(heading)) rest = joined(heading, rest)
  }
  return { localBreak, rest }
}

/**
 * Der Rumpf mit dieser Beschreibung statt der bisherigen. Dieselbe noch einmal ändert nichts, eine andere ersetzt die
 * alte ganz; eigene Abschnitte bleiben einmal stehen.
 */
export function withDescription(body: RecordBody, next: string): RecordBody {
  const description = next.replaceAll('\r\n', '\n').trim()
  if (body.description === description) return body
  const tail = ambiguous(description)
  const kept = ownText(body)
  // Gleichlautender Text belegt keine Herkunft. Der Zusatz an der Endezeile bewahrt den lokalen Anteil.
  const shared = sharedLines(kept, tail)
  return {
    ...body,
    description,
    rest: shared?.rest ?? kept,
    edit: undefined,
    alsoLocal: Boolean(shared),
    localBreak: shared?.localBreak,
    mark: tail ? checksum(tail) : undefined
  }
}
