/**
 * Der Abschnitt `## Release Notes` im Text einer Release-Datei (Festlegung 11): ersetzen oder am Ende anlegen, ohne den
 * übrigen Text anzufassen. Er reicht bis zur nächsten Überschrift derselben oder einer höheren Ebene; Überschriften in
 * Code-Blöcken zählen nicht. Rein.
 */

const FENCE = /^[ \t]*(?:```|~~~)/
const HEADING = /^#{1,2}(?:[ \t]|\r?$)/
const NOTES_HEADING = /^##[ \t]+Release Notes[ \t]*#*[ \t]*\r?$/

/** Die Überschriften der Ebenen 1 und 2 (`to`: hinter dem Zeilenende); `open`: Ein Code-Block ist nicht geschlossen. */
function headingsOf(text: string) {
  const headings: { from: number; to: number; notes: boolean }[] = []
  let open = false
  let from = 0
  for (const line of text.split('\n')) {
    const to = Math.min(from + line.length + 1, text.length)
    if (FENCE.test(line)) open = !open
    else if (!open && HEADING.test(line)) headings.push({ from, to, notes: NOTES_HEADING.test(line) })
    from = to
  }
  return { headings, open }
}

/** Ob `notes` ganz im Abschnitt bliebe: ohne Überschrift, die ihn beendet, und ohne offenen Code-Block. */
export function fitsReleaseNotes(notes: string): boolean {
  const { headings, open } = headingsOf(notes)
  return headings.length === 0 && !open
}

/** Leere Zeilen am Anfang und Leerraum am Ende gehören nicht zum Text des Abschnitts. */
const LEAD = /^(?:[ \t]*\r?\n)*/
const coreOf = (text: string): string => text.replace(LEAD, '').trimEnd()

/** Der Abschnitt mit neuem Text; die Leerzeilen um den alten bleiben. */
function replaced(section: string, core: string, eol: string, last: boolean): string {
  const old = coreOf(section)
  if (old.replace(/\r\n/g, '\n') === core.replace(/\r\n/g, '\n')) return section
  const gap = last ? '' : eol
  if (core === '') return gap
  if (old === '') return eol + core + eol + gap
  const at = LEAD.exec(section)?.[0].length ?? 0
  return section.slice(0, at) + core + section.slice(at + old.length)
}

/** `text` mit einem Zeilenende am Schluss. */
const ended = (text: string, eol: string): string => (text === '' || text.endsWith('\n') ? text : text + eol)

/**
 * Der Text der Datei mit `notes` im Abschnitt. Ohne Text legt es keinen Abschnitt an.
 * @param source - Die ganze Datei; ihre Frontmatter endet bei `bodyAt`.
 */
export function withReleaseNotes(source: string, bodyAt: number, notes: string, eol: string): string {
  const core = coreOf(notes).replace(/\r?\n/g, eol)
  const body = source.slice(bodyAt)
  const { headings } = headingsOf(body)
  const at = headings.findIndex((heading) => heading.notes)
  const heading = headings[at]
  if (!heading) {
    if (core === '') return source
    const before = ended(source, eol)
    const blank = /\n\r?\n$/.test(before) ? '' : eol
    return `${before}${blank}## Release Notes${eol}${eol}${core}${eol}`
  }
  const end = headings[at + 1]?.from ?? body.length
  const section = body.slice(heading.to, end)
  const next = replaced(section, core, eol, end === body.length)
  if (next === section) return source
  return ended(source.slice(0, bodyAt + heading.to), eol) + next + body.slice(end)
}
