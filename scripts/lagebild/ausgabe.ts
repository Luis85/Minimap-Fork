/** Das Lagebild als Markdown für Chat und Handy und als einzelne HTML-Seite zum Weitergeben. */
import type { Lage } from './lage.ts'

export interface Teil {
  titel: string
  zeilen: string[]
}

const uhr = (iso: string): string => iso.slice(0, 16).replace('T', ' ') + ' UTC'

/** Der Inhalt einmal; beide Ausgaben setzen ihn nur anders. */
export function teile(lage: Lage): Teil[] {
  const { fakten, ci, stufen, engpass, signale, luecken } = lage
  const { prs, kanaele, nachtlauf, letzterMerge, ueberblick, speicherFreiMb } = fakten
  const fertig = ci && ci.gruen + ci.rot
  return [
    {
      titel: 'Auffällig',
      zeilen: signale.length > 0 ? signale.map(({ rang, text }) => `${rang}: ${text}`) : ['Nichts nach den Regeln.']
    },
    {
      titel: 'Lieferung',
      zeilen: [
        ...(ci
          ? [
              `CI: ${ci.gruen} von ${fertig ?? 0} abgeschlossenen Läufen grün, ${ci.offen} laufen` +
                (ci.minuten === undefined
                  ? ''
                  : `, mittlere Dauer grüner Läufe an Pull Requests ${ci.minuten} Minuten (auch reine Doku)`),
              ci.main
                ? `main: ${ci.main.ergebnis === 'gruen' ? 'grün' : 'rot'} (${ci.main.commit.slice(0, 10)})`
                : 'main: kein abgeschlossener Lauf gefunden'
            ]
          : []),
        ...(letzterMerge ? [`Letzter Merge nach main: ${uhr(letzterMerge)}`] : []),
        ...(nachtlauf ? [`Nachtlauf: ${nachtlauf.length} offene Meldungen`] : []),
        ...(speicherFreiMb === undefined ? [] : [`Rechner: ${speicherFreiMb} MB Speicher frei`])
      ]
    },
    {
      titel: 'Pull Requests',
      zeilen: [
        ...(prs && stufen
          ? [`${prs.length} offen: ${stufen.map(([name, zahl]) => `${zahl} ${name}`).join(', ')}`]
          : []),
        ...(engpass ? [`Engpass: #${engpass.nummer} ${engpass.titel}, dahinter ${engpass.dahinter} weitere`] : [])
      ]
    },
    {
      titel: 'Sessions',
      zeilen: (kanaele ?? []).flatMap(({ bereich, name, geaendert, inArbeit, fragen, reihenfolge }) => [
        `${bereich}/${name}, Stand ${uhr(geaendert)}` + (inArbeit ? `, in Arbeit: ${inArbeit}` : ''),
        ...(reihenfolge.length > 0 ? [`Als Nächstes: ${reihenfolge.slice(0, 3).join(' · ')}`] : []),
        ...fragen.map((frage) => `Frage: ${frage}`)
      ])
    },
    { titel: 'Tickets', zeilen: ueberblick ? [ueberblick] : [] },
    { titel: 'Nicht gelesen', zeilen: luecken }
  ].filter(({ zeilen }) => zeilen.length > 0)
}

export const alsMarkdown = (lage: Lage): string =>
  [
    `# Lagebild`,
    `Stand: ${uhr(lage.fakten.jetzt)}`,
    ...teile(lage).map(({ titel, zeilen }) => [`## ${titel}`, '', ...zeilen.map((zeile) => `- ${zeile}`)].join('\n'))
  ].join('\n\n')

const sicher = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

/** Titel und Kanäle schreiben andere: Alles geht durch `sicher`, und die Seite lädt und führt nichts aus. */
export const alsHtml = (lage: Lage): string => `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Lagebild</title>
<style>
:root { color-scheme: light dark }
body { font: 16px/1.5 system-ui, sans-serif; max-width: 44rem; margin: 0 auto; padding: 1.25rem }
h1 { margin: 0; font-size: 1.5rem }
h2 { margin: 1.75rem 0 .5rem; font-size: 1.05rem }
ul { margin: 0; padding: 0; list-style: none }
li { padding: .5rem 0; border-top: 1px solid color-mix(in srgb, currentColor 18%, transparent); overflow-wrap: anywhere }
</style>
</head>
<body>
<h1>Lagebild</h1>
<p>Stand: ${sicher(uhr(lage.fakten.jetzt))}</p>
${teile(lage)
  .map(
    ({ titel, zeilen }) =>
      `<h2>${sicher(titel)}</h2>\n<ul>\n${zeilen.map((zeile) => `<li>${sicher(zeile)}</li>`).join('\n')}\n</ul>`
  )
  .join('\n')}
</body>
</html>
`
