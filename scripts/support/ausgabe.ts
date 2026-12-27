/** Die Lage des Supports als Markdown: zuerst, wer auf eine Antwort wartet. */
import type { SupportLage } from './meldungen.ts'

const zahl = (anzahl: number): string => (anzahl === 1 ? 'eine Meldung' : `${anzahl} Meldungen`)

export function alsMarkdown(lage: SupportLage): string {
  const { offen, probleme, neueIssues, zurueckmelden, freigeben, ohneProblem, faq, fehler, luecken } = lage
  const teile: [string, string[]][] = [
    ['Fehler in den Dateien', fehler],
    ['Wartet auf Antwort', offen.map(({ id, eingang, art, kurz }) => `${id} (${art}, seit ${eingang}): ${kurz}`)],
    ['Neue Issues ohne Meldung', neueIssues.map(({ nummer, titel, seit }) => `#${nummer} vom ${seit}: ${titel}`)],
    ['Antwort entworfen, wartet auf das Ja des Menschen', freigeben],
    [
      'Produktmanagement hat geantwortet, Nutzer weiß es noch nicht',
      zurueckmelden.map(({ id, antwort, grund }) => `${id} ${antwort}${grund ? `: ${grund}` : ''}`)
    ],
    [
      'Nutzerprobleme',
      probleme.map(
        ({ id, titel, wirkung, meldungen, stand }) =>
          `${id} ${titel}: ${wirkung}, ${zahl(meldungen.length)}, ${stand === 'neu' ? 'noch nicht gemeldet' : stand}`
      )
    ],
    ['Beantwortet, aber keinem Nutzerproblem zugeordnet', ohneProblem],
    [
      'FAQ',
      [
        ...(faq.eintraege > 0 ? [`${faq.eintraege} Einträge`] : []),
        ...faq.pruefen.map((frage) => `Neu prüfen: ${frage}`)
      ]
    ],
    ['Nicht gelesen', luecken]
  ]
  return [
    '# Support',
    ...teile
      .filter(([, inhalt]) => inhalt.length > 0)
      .map(([titel, inhalt]) => `## ${titel}\n\n${inhalt.map((zeile) => `- ${zeile}`).join('\n')}`)
  ].join('\n\n')
}
