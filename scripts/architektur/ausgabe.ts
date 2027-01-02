/** Der Stand der Zielarchitektur als Markdown für Chat und Handy: zuerst, was fällig ist. */
import type { Lage } from './stand.ts'

const KURZ = 160
/** Nur für die Ansicht; `--json` nennt die ganze Regel. */
const kurz = (text: string): string => (text.length > KURZ ? `${text.slice(0, KURZ).trimEnd()} …` : text)
const liste = (zeilen: readonly string[]): string => zeilen.map((zeile) => `- ${zeile}`).join('\n')

export function alsMarkdown(lage: Lage): string {
  const { faellig, fertigGebaut, ohneTicket, inArbeit, ungeprueft, regeln, fragen, vorgeschlageneAdrs, luecken } = lage
  const offen = Object.values(ungeprueft).flat().length
  const teile: [string, string[]][] = [
    ['Fällig', faellig],
    ['Gebaut, Stand im Code nachsehen', fertigGebaut],
    ['Ziele ohne Ticket', ohneTicket],
    ['Ziele in Arbeit', inArbeit],
    ...Object.entries(ungeprueft).map(([ebene, texte]): [string, string[]] => [
      `Prüft niemand: ${ebene}`,
      texte.map(kurz)
    ]),
    ['Offene Fragen', fragen.map(({ frage, entscheidet }) => `${frage} Entscheidet: ${entscheidet}`)],
    ['ADRs, die auf ein Ja warten', vorgeschlageneAdrs],
    ['Nicht gelesen', luecken]
  ]
  return [
    '# Zielarchitektur',
    `**${faellig.length > 0 ? `Fällig: ${faellig.length}.` : 'Nichts fällig.'}** ${regeln} Regeln, davon ${offen} ohne vollständige Prüfung.`,
    ...teile.filter(([, inhalt]) => inhalt.length > 0).map(([titel, inhalt]) => `## ${titel}\n\n${liste(inhalt)}`)
  ].join('\n\n')
}
