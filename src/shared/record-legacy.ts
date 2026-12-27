/** Schutz eigener Linkzeilen beim Wechsel der Beschreibung. App und Befehlszeile lesen dieselbe alte Kommentarform. */
import type { RecordSection } from './record-parts'
import type { mirrorStamps, recordLayout } from './record-body'

type Layout = ReturnType<typeof recordLayout>
type Source = { url: string; number: number }
type Renewal = { start: number; comments: ReadonlySet<number>; markers: ReadonlySet<number> }

const LEGACY =
  /^- \d{4}-\d{2}-\d{2} · [^·]+ · .* \(\[Link\]\((https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/(\d+))#issuecomment-\d+\)\)$/

/** Nur die alte Form mit Verweis auf diesen Pull Request käme als unmarkierter Kommentar infrage. */
export function linksHere(line: string, pr: Source): boolean {
  const match = LEGACY.exec(line)
  return !!match && match[1] === pr.url && Number(match[2]) === pr.number
}

interface Mirror {
  pr: Source
  stamps: typeof mirrorStamps
  updating?: Renewal
}

/** Die letzte eigene Zeile in der alten Linkform, die nach dem Erneuern keine Marke mehr schützen würde. */
export function unmarkedLink(visible: string[], { content, end }: RecordSection, { pr, stamps, updating }: Mirror) {
  let link: number | undefined
  for (let i = content; i < end; i++) {
    if (!updating?.markers.has(i) && stamps(visible[i]!)) return
    if (!updating?.comments.has(i) && linksHere(visible[i]!, pr)) link = i
  }
  return link
}

/**
 * Erst die neue Beschreibung kann eine Klammerüberschrift zum Spiegel machen. Der nächste Abgleich
 * darf die dort bisher eigenen Zeilen nicht als alte GitHub-Liste lesen. Auch außerhalb einer
 * gerade erneuerten Liste kann es geteilte, von Hand bearbeitete Kommentarzeilen geben.
 */
export function protectQuotes(lines: string[], before: Layout, after: Layout, label: string, mirror: Mirror): void {
  for (const [index, section] of before.sections.entries()) {
    if (section.start === mirror.updating?.start) continue
    const newlyLinked = section.unresolvedMirror && after.sections[index]?.name === label
    if (!newlyLinked && !(mirror.updating && section.name === label)) continue
    const at = unmarkedLink(before.lines, section, mirror)
    if (at !== undefined) lines[at] += '\n<!-- minimap: GitHub -->'
  }
}
