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
  /** Ohne die Zeile: alles ab der ersten Überschrift, die nicht zur gezeigten Beschreibung zählt, Zeichen für Zeichen. */
  unmarked?: string | undefined
}

/** Die Überschrift des Spiegels; schreiben kann ihn nur das Skript (`scripts/lib/pr-record.mjs`). */
const MIRROR = /^## Kommentare auf GitHub$/
/** Steht unter der Beschreibung, wenn es darunter noch nichts gibt. */
export const EMPTY_REST = '## Kommentare'

// `$` und `^` gälten mit `m` auch an anderen Zeichen als `\n`; hier zählt eine ganze Zeile.
/** Hier endet die Beschreibung einer Akte ohne Endezeile. */
const OWN_SECTION = /(?<![^\n])## (?:Kommentare(?: auf GitHub)?|Übergaben|Mitarbeit)(?![^\n])/
/** Hier endet, was Minimap als Beschreibung zeigt. */
const HIDDEN_SECTION = /(?<![^\n])## (?:Kommentare|Übergaben|Mitarbeit)(?![^ \n])/
const END = /(?<![^\n])<!-- minimap: Ende der Beschreibung (\d+-[0-9a-f]{8}) -->(?![^\n])/g
/** So viele Endezeilen prüft der Leser; Minimap schreibt eine, weitere kommen nur mit kopiertem Text hinein. */
const MAX_ENDS = 16
/** An so vielen Zeilen sucht der Leser eigenen Text, den jemand in die Beschreibung schrieb. */
const MAX_PLACES = 2000

function cutAt(text: string, heading: RegExp): number {
  const at = text.search(heading)
  return at < 0 ? text.length : at
}

/** Ohne Leerzeilen am Anfang und Leerraum am Ende; die Einrückung der ersten Zeile bleibt. */
const stripped = (text: string): string => text.replace(/^(?:[ \t]*\n)+/, '').trimEnd()
const joined = (...parts: readonly string[]): string => parts.filter(Boolean).join('\n\n')

/** Der gezeigte Teil einer Beschreibung und der ab der ersten Überschrift, die nicht mehr dazuzählt. */
export function shownPart(description: string): { shown: string; hidden: string } {
  // Eine Beschreibung von GitHub oder aus dem Formular bringt ihre eigenen Zeilenenden mit.
  const text = description.replaceAll('\r\n', '\n')
  const at = cutAt(text, HIDDEN_SECTION)
  return { shown: text.slice(0, at).trim(), hidden: text.slice(at).trimEnd() }
}

/** Länge und FNV-1a: Sie erkennt einen geänderten Text wieder, sie schützt nichts. */
function checksum(text: string): string {
  let hash = 0x811c9dc5
  for (let at = 0; at < text.length; at++) hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193)
  return `${text.length}-${(hash >>> 0).toString(16).padStart(8, '0')}`
}

/** Die Endezeile, die zum Text davor passt; hat jemand ihn geändert, die letzte. */
function endIn(content: string): { description: string; mark: string; rest: string } | undefined {
  const ends = Array.from(content.matchAll(END), (match) => ({
    description: content.slice(0, match.index).trim(),
    mark: match[1]!,
    rest: stripped(content.slice(match.index + match[0].length))
  })).slice(-MAX_ENDS)
  return ends.findLast(({ description, mark }) => checksum(shownPart(description).hidden) === mark) ?? ends.at(-1)
}

function readContent(content: string): RecordBody {
  const marked = endIn(content)
  if (marked) return marked
  const at = cutAt(content, OWN_SECTION)
  return {
    description: content.slice(0, at).trim(),
    rest: stripped(content.slice(at)),
    unmarked: shownPart(content).hidden
  }
}

/** Liest den Text unter dem Kopf, ohne die Überschrift mit dem Titel und die Zeile mit der ID, die jeder Schritt neu setzt. */
export function readBody(text: string): RecordBody {
  return readContent(
    text
      .trim()
      .replace(/^# [^\n]*(?:\n+|$)/, '')
      .replace(/^`[a-zA-Z0-9._-]+` · [^\n]*(?:\n+|$)/, '')
  )
}

/** Der Rumpf als Text; ohne `mark` mit Endezeile nur, wenn er sich ohne sie anders läse. */
export function bodyText({ description, rest, mark }: RecordBody): string {
  const below = rest || EMPTY_REST
  const plain = joined(description, below)
  const read = mark === undefined ? readContent(plain) : undefined
  if (read && !read.mark && read.description === description && read.rest === below) return plain
  const sum = mark ?? checksum(shownPart(description).hidden)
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
function insertedIn(hidden: string, mark: string): { heading: string; text: string } | undefined {
  const length = Number.parseInt(mark, 10)
  const extra = hidden.length - length
  if (extra <= 0) return undefined
  const at = [length, ...lineStarts(hidden)].find(
    (start) =>
      (start === length || hidden[start + extra - 1] === '\n') &&
      checksum(hidden.slice(0, start) + hidden.slice(start + extra)) === mark
  )
  if (at === undefined) return undefined
  const heading = hidden
    .slice(0, at)
    .split('\n')
    .findLast((line) => line.startsWith('## '))
  // Im Spiegel wäre er beim nächsten Abgleich weg.
  return {
    heading: !heading || MIRROR.test(heading) ? EMPTY_REST : heading,
    text: stripped(hidden.slice(at, at + extra))
  }
}

/** Alles unter der Beschreibung, dazu, was jemand von Hand in sie hineinschrieb: Beides kommt nicht aus ihr. */
function ownText({ description, rest, mark }: RecordBody): string {
  const { hidden } = shownPart(description)
  if (mark === undefined || mark === checksum(hidden)) return rest
  const inserted = insertedIn(hidden, mark)
  // Lässt sich Eigenes nicht trennen, bleibt alles stehen: Doppelt ist besser als verloren.
  return inserted ? appendUnder(rest, inserted.heading, inserted.text) : joined(hidden, rest)
}

const startsWithLines = (text: string, start: string): boolean =>
  text.startsWith(start) && (text.length === start.length || text[start.length] === '\n')

/**
 * Der Rumpf mit dieser Beschreibung statt der bisherigen. Dieselbe noch einmal ändert nichts, eine andere ersetzt die
 * alte ganz; eigene Abschnitte bleiben einmal stehen.
 */
export function withDescription(body: RecordBody, next: string): RecordBody {
  const description = next.replaceAll('\r\n', '\n').trim()
  const { hidden } = shownPart(description)
  const before = shownPart(body.description).hidden
  if (hidden && (hidden === before || checksum(hidden) === body.mark))
    return { ...body, description: description.slice(0, description.length - hidden.length) + before }
  // Eine Akte von früher trägt dieselbe Beschreibung noch ohne Endezeile.
  const isKnown = OWN_SECTION.test(hidden) && startsWithLines(body.unmarked ?? '', hidden)
  const rest = isKnown ? stripped(body.unmarked!.slice(hidden.length)) : ownText(body)
  return { description, rest, ...(hidden && { mark: checksum(hidden) }) }
}

/** Eine geänderte gezeigte Beschreibung samt dem Teil, den Minimap nicht zeigt; nennt sie selbst einen, gilt dieser. */
export function withHidden(body: RecordBody, shown: string): string {
  if (shownPart(shown).hidden) return shown
  return joined(shown.trimEnd(), shownPart(body.description).hidden)
}
