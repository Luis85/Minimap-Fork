/** Die Werkbank als Markdown: erst, was am Bauen hindert, dann Einstellungen und was zum Auftrag zu lesen ist. */
import { lektuereZu, type AuftragsTicket } from './auftrag.ts'
import type { Auftrag } from './lesen.ts'
import { befundeAus, schreiber, systemName, ungeprueft, type Rechner } from './rechner.ts'

const gb = (bytes: number): string => `${Math.round(bytes / 1024 ** 3)} GB`

function blockerSatz({ blocker }: AuftragsTicket): string {
  const offen = blocker.filter(({ fertig }) => fertig === false).map(({ id }) => id)
  const unbekannt = blocker.filter(({ fertig }) => fertig === undefined).map(({ id }) => id)
  if (offen.length + unbekannt.length === 0) return 'frei'
  return [
    ...(offen.length > 0 ? [`wartet auf ${offen.join(', ')}`] : []),
    ...(unbekannt.length > 0 ? [`Blocker nicht auf diesem Branch: ${unbekannt.join(', ')}`] : [])
  ].join('; ')
}

const ticketZeile = (ticket: AuftragsTicket): string =>
  `- **${ticket.id}** ${ticket.titel}: ${ticket.fertig ? 'schon in der Prüfspalte' : `${blockerSatz(ticket)}, ${ticket.offeneKriterien} offene Kriterien`} (\`${ticket.pfad}\`)`

function bereit(halt: boolean, schreibrecht: boolean): string {
  if (halt) return '**Noch nicht bereit.**'
  return schreibrecht ? '**Bereit.**' : '**Bereit zum Bauen, nicht zum Liefern.**'
}

export function alsMarkdown(rechner: Rechner, auftrag: Auftrag): string {
  const befunde = befundeAus(rechner)
  const halt = befunde.filter(({ art }) => art === 'halt')
  const { tests } = auftrag
  const teile: [string, string[]][] = [
    ['Erst beheben', halt.map(({ text }) => `- ${text}`)],
    [
      'Rechner',
      [
        `- ${systemName(rechner.system)}, ${rechner.kerne} Kerne, ${gb(rechner.speicherFrei)} von ${gb(rechner.speicher)} frei: höchstens ${schreiber(rechner)} Schreiber nebeneinander, schwere Läufe nacheinander.`,
        `- In jede Lieferung: nicht geprüft unter ${ungeprueft(rechner.system).join(' und ')}.`,
        ...befunde.filter(({ art }) => art !== 'halt').map(({ text }) => `- ${text}`)
      ]
    ],
    ['Tickets', [...auftrag.tickets.map(ticketZeile), ...auftrag.fehlend.map((id) => `- **${id}** nicht gefunden.`)]],
    ['Vorher lesen', lektuereZu(auftrag.pfade).map((pfad) => `- \`${pfad}\``)],
    [
      'Zugehörige Unit-Tests',
      tests.length > 0
        ? [
            ...tests.slice(0, 12).map((pfad) => `- \`npx vitest run ${pfad}\``),
            ...(tests.length > 12 ? [`- … und ${tests.length - 12} weitere, siehe \`--json\``] : [])
          ]
        : []
    ]
  ]
  return [
    '# Werkbank',
    bereit(halt.length > 0, rechner.schreibrecht),
    ...teile.filter(([, inhalt]) => inhalt.length > 0).map(([titel, inhalt]) => `## ${titel}\n\n${inhalt.join('\n')}`)
  ].join('\n\n')
}
