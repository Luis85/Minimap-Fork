/** Der Stapel als Markdown für Chat und Handy: zuerst der nächste Schritt, dann die Glieder von unten nach oben. */
import type { Glied, Stapel } from './stapel.ts'

function unterbau({ hinterBasis, konflikte, wartetAuf }: Glied): string {
  if (hinterBasis === undefined || konflikte === undefined) return 'nicht gelesen'
  const stand =
    konflikte.length > 0
      ? `Konflikt in ${konflikte.length} ${konflikte.length === 1 ? 'Datei' : 'Dateien'}, ${hinterBasis} zurück`
      : hinterBasis > 0
        ? `${hinterBasis} zurück`
        : 'aktuell'
  return wartetAuf === undefined ? stand : `${stand}, wartet auf #${wartetAuf}`
}

const zeile = (glied: Glied): string =>
  `| #${glied.pr.nummer} \`${glied.pr.kopf.slice(0, 10)}\` | ${glied.basisNummer === undefined ? `\`${glied.pr.basis}\`` : `#${glied.basisNummer}`} | ${glied.ci} | ${unterbau(glied)} |`

export function alsMarkdown({ wurzel, glieder, schritte, hinweise, luecken }: Stapel): string {
  const [erster] = schritte
  const ruhig =
    luecken.length > 0
      ? 'Nichts zu tun gefunden, aber nicht alles gelesen.'
      : 'Der Stapel ist auf dem Stand seiner Basen.'
  const teile: [string, string[]][] = [
    ['Nächste Schritte', schritte.map(({ amZug, text }, i) => `${i + 1}. **${amZug}:** ${text}`)],
    ['Stapel', ['| Pull Request | Basis | CI | Zur Basis |', '| --- | --- | --- | --- |', ...glieder.map(zeile)]],
    ['Achtung', hinweise.map((hinweis) => `- ${hinweis}`)],
    ['Nicht gelesen', luecken.map((luecke) => `- ${luecke}`)]
  ]
  return [
    `# PR-Stapel ab #${wurzel.nummer} ${wurzel.titel}`,
    erster ? `**Am Zug: ${erster.amZug}.** ${erster.text}` : `**${ruhig}**`,
    ...teile.filter(([, inhalt]) => inhalt.length > 0).map(([titel, inhalt]) => `## ${titel}\n\n${inhalt.join('\n')}`)
  ].join('\n\n')
}
