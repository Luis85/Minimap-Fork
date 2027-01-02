/**
 * Was zu einem Auftrag gehört: die Tickets mit Blockern und Kriterien und zu den berührten Pfaden die Regeln, Rezepte
 * und Tests, die gelten. Rein: Text und Pfade kommen von `lesen.ts`.
 */
import { ticketAus, type Ticket } from '../lieferweg/weg.ts'

interface Blocker {
  id: string
  /** `undefined`: Das Ticket liegt nicht auf diesem Branch. */
  fertig?: boolean
}
export interface AuftragsTicket extends Ticket {
  titel: string
  pfad: string
  blocker: Blocker[]
}

/** Pfad im Projekt und was man davor liest; mehrere können zutreffen. Ein Test hält die Liste an den Dateien fest. */
export const LEKTUERE: readonly (readonly [bereich: string, lies: readonly string[]])[] = [
  ['src/', ['docs/coding-guidelines.md', 'docs/howto/architektur-einstieg.md']],
  ['src/main/sessions/', ['src/main/sessions/CLAUDE.md', 'src/main/terminal/CLAUDE.md']],
  ['src/main/terminal/', ['src/main/sessions/CLAUDE.md', 'src/main/terminal/CLAUDE.md']],
  ['src/shared/contract/', ['src/shared/contract/CLAUDE.md', 'docs/howto/anfrage-oder-ereignis.md']],
  ['src/main/ports/', ['docs/howto/port-mit-adapter.md']],
  ['src/main/adapters/', ['docs/howto/port-mit-adapter.md']],
  ['src/shared/agent-api/', ['docs/howto/neue-operation-der-agenten-api.md']],
  ['src/main/agent-api/', ['docs/howto/neue-operation-der-agenten-api.md']],
  ['src/main/settings/', ['docs/howto/gespeicherte-einstellung.md']],
  ['src/shared/plugins/', ['docs/howto/neue-kern-erweiterung.md']],
  ['src/shared/diagrams/', ['docs/howto/neuer-diagrammtyp.md']],
  ['src/renderer/', ['DESIGN.md', 'docs/howto/live-pruefung.md']],
  ['tests/e2e/', ['docs/e2e-teststrategie.md', 'docs/howto/e2e-journey.md']]
]

const PFAD = /\b(?:src|tests|scripts|packages)\/[\w./-]*\w/g
/** Pfade, die ein Ticket nennt. */
export const pfadeIn = (text: string): string[] => [...new Set([...text.matchAll(PFAD)].map(([pfad]) => pfad))]

export const lektuereZu = (pfade: readonly string[]): string[] => [
  ...new Set(LEKTUERE.flatMap(([bereich, lies]) => (pfade.some((pfad) => pfad.startsWith(bereich)) ? lies : [])))
]

/** Wo die Unit-Tests zu einer Quelle liegen: `tests/unit/` spiegelt `src/`. */
export const testfilter = (pfade: readonly string[]): string[] => [
  ...new Set(
    pfade.flatMap((pfad) => {
      const treffer = /^(?:src|scripts)\/.*(?=\.[cm]?[jt]s$|\.vue$)/.exec(pfad)
      return treffer ? [`tests/unit/${treffer[0].replace(/^src\//, '')}`] : []
    })
  )
]

/** Kennungen aus `**Blocked by:**`: `03`, `sessions/28` oder ein Verweis auf die Datei. */
export function blockerIn(bereich: string, text: string): string[] {
  const zeile = /^\*\*Blocked by:\*\*(.*)$/m.exec(text)?.[1] ?? ''
  return zeile
    .replaceAll(/\]\([^)]*\)/g, ']')
    .split(',')
    .flatMap((teil) => {
      const treffer = /(?:([\w-]+)\/)?(\d+)/.exec(teil)
      return treffer ? [`${treffer[1] ?? bereich}/${treffer[2]?.padStart(2, '0')}`] : []
    })
}

export function auftragsTicket(pfad: string, text: string, blocker: Blocker[]): AuftragsTicket {
  const titel = /^# (?:\d+\s*[:.·–-]\s*)?(.+)$/m.exec(text)?.[1] ?? pfad
  return { ...ticketAus(pfad, text), titel, pfad, blocker }
}
