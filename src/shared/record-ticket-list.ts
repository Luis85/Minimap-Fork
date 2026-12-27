import { recordLayout } from './record-body'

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
    for (let i = section.content; i < end; i++) {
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
  return { paths: [...paths], rows, start: section?.content, end }
}
