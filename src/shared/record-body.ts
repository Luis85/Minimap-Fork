/**
 * Der Rumpf einer PR-Akte unter ihrem Kopf (native-pull-requests/36): die Beschreibung, darunter die eigenen Abschnitte
 * und der Spiegel der Kommentare auf GitHub. App und Skripte nutzen diese eine Regel, damit eine Beschreibung sich beim
 * Übernehmen nicht vermehrt und eigener Text darunter stehen bleibt.
 *
 * Eine Beschreibung kann selbst Überschriften wie `## Kommentare` enthalten. Dann sagt eine Zeile
 * `<!-- minimap: Ende der Beschreibung … -->`, wo sie aufhört; ihre Prüfsumme gilt dem Teil ab der ersten solchen
 * Überschrift. Ohne diese Zeile endet sie wie bisher vor der ersten.
 *
 * Rein, ohne Node und ohne Importe: Die Skripte laden das Modul direkt.
 */

export interface RecordBody {
  /** Die ganze Beschreibung, wie sie in der Akte steht. */
  description: string
  /** Alles darunter, auch der Spiegel. */
  rest: string
  /** Die Prüfsumme aus der Zeile am Ende der Beschreibung; stimmt sie nicht, hat jemand darin von Hand geändert. */
  mark?: string | undefined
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
const OWN_SECTION = /(?<![^\n])## (?:Kommentare(?: auf GitHub)?|Übergaben|Mitarbeit)[ \t]*(?![^\n])/
const END = /(?<![^\n])<!-- minimap: Ende der Beschreibung (\d+-[0-9a-f]{8}) -->(?![^\n])/g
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

/** Die Endezeile, die zum Text davor passt; hat jemand ihn geändert, die letzte. */
function endIn(content: string): { description: string; mark: string; rest: string } | undefined {
  const ends = Array.from(content.matchAll(END))
    .slice(-MAX_ENDS)
    .map((match) => ({
      description: content.slice(0, match.index).trim(),
      mark: match[1]!,
      rest: stripped(content.slice(match.index + match[0].length))
    }))
  return ends.findLast(({ description, mark }) => checksum(ambiguous(description)) === mark) ?? ends.at(-1)
}

function readContent(content: string): RecordBody {
  const marked = endIn(content)
  if (marked) return marked
  const at = cutAt(content, OWN_SECTION)
  return {
    description: content.slice(0, at).trim(),
    rest: stripped(content.slice(at))
  }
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
  if (!at) return readContent(source)
  const end = at.index + at[0].length
  const intro = stripped(source.slice(0, at === label ? at.index : end))
  return { ...readContent(stripped(source.slice(end))), intro, title }
}

/** Nur eine Überschrift, die dem bisherigen Titel gleicht, folgt dem neuen Titel (E306). */
export function bodyHeading({ intro = '', title: previous }: RecordBody, title: string): string {
  const heading = HEADING.exec(intro)
  if (!heading) return joined(intro, titleLine(title))
  if (previous === undefined || heading[0] !== titleLine(previous)) return intro
  return intro.replace(HEADING, () => titleLine(title))
}

/** Der Rumpf als Text; ohne `mark` mit Endezeile nur, wenn er sich ohne sie anders läse. */
export function bodyText({ description, rest, mark }: RecordBody): string {
  const below = rest || EMPTY_REST
  const plain = joined(description, below)
  const read = mark === undefined ? readContent(plain) : undefined
  if (read && !read.mark && read.description === description && read.rest === below) return plain
  const sum = mark ?? checksum(ambiguous(description))
  return joined(description, `<!-- minimap: Ende der Beschreibung ${sum} -->`, below)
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
  const starts = [0]
  for (let at = text.indexOf('\n'); at >= 0 && starts.length < MAX_PLACES; at = text.indexOf('\n', at + 1))
    starts.push(at + 1)
  return starts
}

/**
 * Der zusammenhängende Text, den jemand in den Teil mit der Prüfsumme `mark` geschrieben hat, mit der Überschrift
 * darüber; `undefined`, wenn mehr als das geändert ist.
 */
function insertedIn(tail: string, mark: string): { heading: string; text: string } | undefined {
  const length = Number.parseInt(mark, 10)
  const extra = tail.length - length
  if (extra <= 0) return undefined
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
    heading: !heading || MIRROR.test(heading) ? EMPTY_REST : heading,
    text: stripped(tail.slice(at, at + extra))
  }
}

/** Alles unter der Beschreibung, dazu, was jemand von Hand in sie hineinschrieb: Beides kommt nicht aus ihr. */
function ownText({ description, rest, mark }: RecordBody): string {
  const tail = ambiguous(description)
  if (mark === undefined || mark === checksum(tail)) return rest
  const inserted = insertedIn(tail, mark)
  // Lässt sich Eigenes nicht trennen, bleibt alles stehen: Doppelt ist besser als verloren.
  return inserted ? appendUnder(rest, inserted.heading, inserted.text) : joined(tail, rest)
}

const startsWithLines = (text: string, start: string): boolean =>
  text.startsWith(start) && (text.length === start.length || text[start.length] === '\n')

/**
 * Der Rumpf mit dieser Beschreibung statt der bisherigen. Dieselbe noch einmal ändert nichts, eine andere ersetzt die
 * alte ganz; eigene Abschnitte bleiben einmal stehen.
 */
export function withDescription(body: RecordBody, next: string): RecordBody {
  const description = next.replaceAll('\r\n', '\n').trim()
  const tail = ambiguous(description)
  const before = ambiguous(body.description)
  if (tail && (tail === before || checksum(tail) === body.mark))
    return { ...body, description: description.slice(0, description.length - tail.length) + before }
  // Ohne Endezeile übernehmen wir nur eine vollständig wiedererkannte Beschreibung. Den unklaren Rest behalten wir.
  const prefix = description.slice(0, description.length - tail.length).trimEnd()
  const known = !body.mark && tail.includes('\n') && body.description === prefix && startsWithLines(body.rest, tail)
  const rest = known ? stripped(body.rest.slice(tail.length)) : ownText(body)
  return { ...body, description, rest, mark: tail ? checksum(tail) : undefined }
}
