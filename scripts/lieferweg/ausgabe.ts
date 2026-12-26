/** Der Lieferweg als Markdown für Chat und Handy: zuerst, wer jetzt am Zug ist. */
import type { Lieferweg } from './weg.ts'

const einige = (dateien: readonly string[]): string =>
  dateien.slice(0, 3).join(', ') + (dateien.length > 3 ? ` und ${dateien.length - 3} weitere` : '')

function streit(dateien: readonly string[], konflikte: readonly string[] | undefined): string {
  if (konflikte === undefined) return `${einige(dateien)} (Zusammenführen nicht probiert)`
  return konflikte.length > 0 ? `Konflikt in ${einige(konflikte)}` : `${einige(dateien)}, ohne Konflikt`
}

export function alsMarkdown({
  pr,
  huerden,
  dahinter,
  ueberschneidungen,
  mergeArt,
  hinweise,
  luecken
}: Lieferweg): string {
  const [erste] = huerden
  // Mit Lücken gibt es kein „bereit“: Was nicht gelesen ist, kann noch im Weg stehen.
  const fertig =
    luecken.length > 0
      ? 'Keine Hürde gefunden, aber nicht alles gelesen.'
      : 'Bereit für die Entscheidung über den Merge.'
  const teile: [string, string[]][] = [
    ['Weg nach main', huerden.map(({ amZug, text }, i) => `${i + 1}. **${amZug}:** ${text}`)],
    [
      'Beim Merge',
      [
        `- ${mergeArt}`,
        ...(dahinter.length > 0
          ? [`- Danach auf \`main\` umstellen und prüfen: ${dahinter.map((nummer) => `#${nummer}`).join(', ')}`]
          : []),
        ...hinweise.map((hinweis) => `- ${hinweis}`)
      ]
    ],
    [
      'Ändert dieselben Dateien',
      ueberschneidungen
        .slice(0, 5)
        .map(({ nummer, dateien, konflikte }) => `- #${nummer}: ${streit(dateien, konflikte)}`)
    ],
    ['Nicht gelesen', luecken.map((luecke) => `- ${luecke}`)]
  ]
  return [
    `# #${pr.nummer} ${pr.titel}`,
    `Letzter Commit \`${pr.kopf}\`, Basis \`${pr.basis}\`, Stufe ${pr.stufe}`,
    erste ? `**Am Zug: ${erste.amZug}.** ${erste.text}` : `**${fertig}**`,
    ...teile.filter(([, inhalt]) => inhalt.length > 0).map(([titel, inhalt]) => `## ${titel}\n\n${inhalt.join('\n')}`)
  ].join('\n\n')
}
