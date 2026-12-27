/** Der Inhalt einer PR-Beschreibung unmittelbar nach der eigenen Ticketwahl (REL-154). */
import type { PullRequest } from './pull-requests'
import { ticketList } from './record-ticket-list'

const ticketRow = (path: string) => '- `' + path + '`'

interface TicketBlock {
  paths: string[]
  text: string
}

type TicketList = ReturnType<typeof ticketList>

interface TicketSpan {
  start: number
  after: number
  entries: { line: number; at: number; path: string; link: boolean }[]
}

// Beim Suchen der Fortsetzung zählt der Inhalt, auch nach wechselnden Listen- und Zitatzeichen.
const linkContent = (line: string) => line.trimStart().replace(/^(?:(?:[-*+]|\d{1,9}[.)])[ \t]+|>[ \t]*)+/, '')

/** Ein Linktitel kann sich über mehrere Zeilen erstrecken, aber keine Leerzeile enthalten. */
function titleEnd(lines: string[], end: number, row: number, text: string) {
  const close = text[0] === '(' ? ')' : text[0]
  for (let at = 1; row < end && text.trim(); row++, at = 0) {
    for (; at < text.length; at++) {
      if (text[at] === '\\') at++
      else if (text[at] === close) return { row, rest: text.slice(at + 1).trimStart() }
    }
    text = linkContent(lines[row + 1] ?? '')
  }
}

/** Erst hinter dem Titel und der schließenden Klammer darf wieder eine Ticketzeile stehen. */
function afterLink(lines: string[], end: number, row: number, tail: string, inline: boolean) {
  let at = row
  let rest = tail.trimStart()
  if (!rest && at + 1 < end) rest = linkContent(lines[++at]!)
  if (/^["'(]/.test(rest)) {
    const title = titleEnd(lines, end, at, rest)
    if (!title) return row + 1
    at = title.row
    rest = title.rest
    if (!inline && !rest) return at + 1
    if (!rest && at + 1 < end) rest = linkContent(lines[++at]!)
  }
  return inline && rest.startsWith(')') ? at + 1 : row + 1
}

/** Eine umgebrochene Linkbeschriftung gehört mit zum Listeneintrag. Der Name einer Definition
 * beginnt am Absatzanfang. Eine leere Zeile trennt in beiden Fällen die Absätze. */
function labelStart(lines: string[], first: number, row: number, opener: string, inline: boolean) {
  let start = row
  let label = opener.slice(0, -2)
  while (start > first && !/[[\]]/.test(label)) {
    label = linkContent(lines[--start]!)
    if (!label) break
  }
  if (inline) return label.includes('[') ? start : row
  if (/^(?:(?:[-*+]|\d{1,9}[.)])[ \t]+)?\[(?:\\.|[^\]\\])*$/.test(label)) return start
}

/** Die Zeile vor dem Pfad kann den Link eröffnen oder den Namen der Definition tragen. */
function linkSpan(lines: string[], list: TicketList, row: number, { at, path }: { at: number; path: string }) {
  const before = linkContent(lines[row]!.slice(0, at))
  const tail = lines[row]!.slice(at + path.length)
  if (tail && !/^[)\s]/.test(tail)) return
  const previous = !before && row > list.start!
  const opener = (previous ? linkContent(lines[row - 1]!) : before).trimEnd()
  const inline = opener.endsWith('](')
  if (!inline && !opener.endsWith(']:')) return
  // Ein eingerücktes Beispiel kann mit einem Wort in Anführungszeichen beginnen.
  // Nur der Parser weiß, ob diese Zeile noch zum Titel der Definition gehört.
  const definition = list.definitions.get(row)
  if (definition && !inline) return definition
  const start = labelStart(lines, list.start!, previous ? row - 1 : row, opener, inline)
  if (start !== undefined) return { start, after: afterLink(lines, list.end, row, tail, inline) }
}

/** Teilen sich zwei Verweise eine Zeile, gehören sie beim Verschieben zum selben Satz. */
function ticketSpans(lines: string[], list: TicketList) {
  const spans = new Map<number, TicketSpan>()
  let span: TicketSpan | undefined
  for (const [row, entries] of list.rows) {
    for (const entry of entries) {
      const link = linkSpan(lines, list, row, entry)
      // Auch eine Zeile ohne weiteres Zitatzeichen kann noch zum selben Zitat gehören.
      const quote = list.quotes.get(row)
      const start = quote?.start ?? link?.start ?? row
      if (!span || start >= span.after) {
        span = { start, after: row + 1, entries: [] }
        spans.set(start, span)
      }
      span.after = Math.max(span.after, quote?.after ?? link?.after ?? row + 1)
      span.entries.push({ ...entry, line: row - span.start, link: Boolean(link) })
    }
  }
  return spans
}

/** Ein eingerückter Prüfvermerk gehört zum Listeneintrag davor, auch über eine Leerzeile hinweg. */
function afterItem(
  lines: string[],
  { start, after, entries }: TicketSpan,
  end: number,
  spans: Map<number, TicketSpan>
) {
  const marker = /^([ \t]*)(?:[-*+]|\d{1,9}[.)])[ \t]+/.exec(lines[start]!)
  if (!marker) return after
  for (let i = after; i < end; i++) {
    const next = lines[i]!
    if (!next.trim()) continue
    if (next.search(/\S/) <= marker[1]!.length) break
    // Ein gewählter Unterpunkt braucht auch nach der Abwahl des Elternpunkts
    // dessen Einrückung. Sonst kann der Unterpunkt zum Codebeispiel werden.
    const nested = spans.get(i)
    for (const entry of nested?.entries ?? []) entries.push({ ...entry, line: entry.line + i - start })
    after = nested?.after ?? i + 1
    i = after - 1
  }
  return after
}

/** Eine abgewählte reine Ticketzeile entfällt. Bei eigener Erklärung bleibt der Dateiname zur Zuordnung stehen. */
function selectedBlock(lines: string[], { entries }: TicketSpan, selected: Set<string>): TicketBlock {
  for (const { line, path, at, link } of entries.toReversed()) {
    if (selected.has(path)) continue
    const before = lines[line]!.slice(0, at)
    const after = lines[line]!.slice(at + path.length)
    // Ein Linkziel darf durch die Abwahl nicht kaputtgehen. Der geklammerte Markdown-Verweis
    // bleibt erreichbar, zählt aber wie andere geklammerte Ziele nicht zur Liste der freien Pfade.
    if (link) {
      lines[line] = before + '<' + path + '>' + after
      continue
    }
    const simple = lines.length === 1 && /^\s*(?:[-*+]\s+)?`?$/.test(before) && /^`?\s*$/.test(after)
    lines[line] = simple ? '' : before + path.slice(path.lastIndexOf('/') + 1) + after
  }
  const paths = entries.map(({ path }) => path).filter((path) => selected.has(path))
  return { paths, text: lines.join('\n') }
}

/** Nur unmittelbar benachbarte Listeneinträge dürfen zusammen umziehen, jeder mit seinem Prüfvermerk. */
function ticketBlocks(lines: string[], list: TicketList, order: Map<string, number>) {
  const blocks: TicketBlock[] = []
  const group: TicketBlock[] = []
  const gaps: string[] = []
  function flush() {
    group.sort((a, b) => order.get(a.paths[0]!)! - order.get(b.paths[0]!)!)
    for (const [i, block] of group.entries()) {
      blocks.push(block)
      if (gaps[i]) blocks.push({ text: gaps[i]!.slice(1), paths: [] })
    }
    group.length = 0
    gaps.length = 0
  }
  const selected = new Set(order.keys())
  const spans = ticketSpans(lines, list)
  for (let i = 0; i < lines.length;) {
    const span = spans.get(i)
    if (!span) {
      // Leerzeilen trennen die Einträge einer lockeren Liste, bleiben beim Sortieren aber am Platz.
      if (group.length && !lines[i]!.trim()) {
        const last = group.length - 1
        gaps[last] = (gaps[last] ?? '') + '\n' + lines[i++]!
        continue
      }
      flush()
      blocks.push({ text: lines[i++]!, paths: [] })
      continue
    }
    const itemEnd = afterItem(lines, span, list.end, spans)
    const after = list.following.get(itemEnd) ?? itemEnd
    const block = selectedBlock(lines.slice(i, after), span, selected)
    i = after
    if (block.paths.length && /^\s*(?:[-+*]|\d{1,9}[.)])\s+/.test(block.text)) group.push(block)
    else {
      flush()
      if (block.text) blocks.push(block)
    }
  }
  flush()
  return blocks
}

/**
 * Jeder Verweis zählt beim ersten Vorkommen. Fehlt vor einem Satz ein Ticket oder nennt der Satz
 * mehrere in anderer Folge, setzen wir die nötigen Zeilen davor. Die Aussage „A hängt von B ab“
 * bleibt in ihrem Abschnitt, auch wenn der Nutzer B zuerst auswählt.
 */
function inOrder(blocks: TicketBlock[], tickets: string[], order: Map<string, number>, start: number) {
  const result: string[] = []
  let insert = start
  const added = new Set<string>()
  let next = 0
  function include(until: number, upcoming = '') {
    const missing = tickets.slice(next, until).map(ticketRow)
    for (const row of missing) added.add(row)
    // Ein Absatz oder eine Definition unmittelbar hinter einem neuen Listenpunkt
    // würde in Markdown zu dessen Text gehören.
    const following = result[insert] ?? upcoming
    if (missing.length && following.trim() && !/^ {0,3}(?:[-+*][ \t]|>|#{1,6}[ \t]|~{3,}|`{3,})/.test(following)) {
      missing.push('')
    }
    result.splice(insert, 0, ...missing)
  }
  for (const { text, paths } of blocks) {
    if (!paths.length) {
      result.push(text)
      continue
    }
    let before = next
    let after = next
    for (const path of paths) {
      const index = order.get(path)!
      if (index > after) before = index
      after = Math.max(index + 1, after)
    }
    include(before, text)
    next = after
    if (!added.has(text)) result.push(text)
    insert = result.length
  }
  include(tickets.length)
  return result.join('\n')
}

/** Nur die Auswahl ändern. Andere Absätze, Beispiele und die Überschrift bleiben stehen. */
export function withTickets({ description, tickets }: Pick<PullRequest, 'description' | 'tickets'>): string {
  const list = ticketList(description)
  if (tickets.length === list.paths.length && tickets.every((path, i) => path === list.paths[i])) return description
  const lines = description.replaceAll('\r\n', '\n').split('\n')
  if (list.start === undefined) {
    const before = lines.slice(0, list.end).join('\n').trimEnd()
    const after = lines.slice(list.end).join('\n')
    return [before, '## Tickets', tickets.map(ticketRow).join('\n'), after].filter(Boolean).join('\n\n')
  }

  const order = new Map(tickets.map((path, i) => [path, i]))
  return inOrder(ticketBlocks(lines, list, order), tickets, order, list.insert)
}
