import { recordLayout } from './record-body'

/** Eine zusammenhängende Gruppe von Zitatzeilen. Nur ihre gemeinsamen Ebenen abnehmen:
 * Ein weiteres Zitatzeichen zwischen den Zäunen ist wörtlicher Inhalt des Beispiels. */
function quoteBlock(lines: string[], start: number) {
  const marker = /[ \t]{0,3}(?:(?:[-+*]|\d{1,9}[.)])[ \t]+)*>[ \t]?/y
  const offsets: number[][] = []
  let depth = Infinity
  for (let i = start; i < lines.length; i++) {
    const row: number[] = []
    // Der äußere Listeneinzug kann mehr als drei Spalten belegen. Eigene Codezeilen
    // sind im Layout bereits maskiert. Im Zitat bleibt der weitere Einzug erhalten.
    marker.lastIndex = Math.max(0, lines[i]!.search(/\S/))
    while (marker.test(lines[i]!)) row.push(marker.lastIndex)
    if (!row.length) break
    offsets.push(row)
    depth = Math.min(row.length, depth)
  }
  return offsets.map((row, i) => lines[start + i]!.slice(row[depth - 1]))
}

/** Die Zeichen nur zur Codeerkennung abnehmen. Die Position eines echten Verweises zählt ab dem
 * Zeilenanfang. Wie im Haupttext gilt ein nicht geschlossener Zaun bis zum Ende seines Blocks. */
function quotedCode(lines: string[], start: number, end: number) {
  const work = lines.slice(start, end)
  const hidden = new Set<number>()
  for (let i = 0; i < work.length;) {
    const content = quoteBlock(work, i)
    if (!content.length) {
      i++
      continue
    }
    const { lines: visible, openFrom } = recordLayout(content.join('\n'))
    let at = 0
    for (const [index, line] of content.entries()) {
      const code = line !== visible[index] || (openFrom !== undefined && at >= openFrom)
      if (code) hidden.add(start + i + index)
      work[i + index] = code ? '' : line
      at += line.length + 1
    }
  }
  return hidden
}

/** Pfade und Zeilen der Ticketliste. Die Grenzen sind dieselben wie für die lokalen Abschnitte, auch bei Codebeispielen. */
export function ticketList(body: string) {
  const text = body.replaceAll('\r\n', '\n')
  const { lines, sections, openFrom } = recordLayout(text)
  // Die Beschreibung ist hier schon von der Akte getrennt. Bis zum Ende offene Beispiele gehören zum Code.
  const before = openFrom === undefined ? lines.length : text.slice(0, openFrom).split('\n').length - 1
  const section = sections.find(({ name, content }) => name === '## Tickets' && content <= before)
  const end = Math.min(before, section?.end ?? before)
  const rows = new Map<number, { path: string; at: number }[]>()
  const paths = new Set<string>()
  if (section) {
    const hidden = quotedCode(lines, section.content, end)
    for (let i = section.content; i < end; i++) {
      if (hidden.has(i)) continue
      const entries = lines[i]!.matchAll(/(?:^|[\s(`])([\w.\-/]+\/issues\/[^\s`/]+\.md)(?=[\s)`]|$)/g)
      for (const match of entries) {
        const path = match[1]!
        paths.add(path)
        const row = rows.get(i) ?? []
        row.push({ path, at: match.index + match[0].length - path.length })
        rows.set(i, row)
      }
    }
  }
  // Vorne maskierte Beispiele brauchen ihren eigenen Absatz. Eine vorangestellte
  // Liste könnte vier Leerzeichen plötzlich zur Einrückung eines Unterpunkts machen.
  let insert = section?.content ?? end
  while (insert < end && !lines[insert]!.trim()) insert++
  return { paths: [...paths], rows, start: section?.content, end, insert }
}
