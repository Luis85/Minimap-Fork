// npm run architektur [-- --json] [--metriken]
// Ist eine Konformitätsprüfung fällig, welche Ziele haben kein Ticket oder sind gebaut, und welche Regel prüft niemand?
// Mit `--metriken` dazu Kennzahlen der Struktur im Vergleich zum letzten Bericht. Liest nur. Exit 0, 1 ohne Abschnitt
// „Zielarchitektur“ oder ohne lesbare Messung, 2 bei falschem Aufruf.
import { alsMarkdown } from './ausgabe.ts'
import { kennzahlenAlsMarkdown } from './kennzahlen.ts'
import { leseArchitektur } from './lesen.ts'
import { messeKennzahlen } from './messen.ts'
import { lageAus } from './stand.ts'

const args = new Set(process.argv.slice(2))
const json = args.delete('--json')
const metriken = args.delete('--metriken')
if (args.size > 0) {
  console.error('Aufruf: npm run architektur [-- --json] [--metriken]')
  process.exitCode = 2
} else {
  const angaben = await leseArchitektur(new Date())
  if (angaben) {
    const lage = lageAus(angaben)
    const kennzahlen = metriken ? await messeKennzahlen() : undefined
    if (metriken && !kennzahlen) {
      lage.luecken.push('Kennzahlen: fallow antwortete nicht, oder sein Bericht hat eine unbekannte Form')
      process.exitCode = 1
    }
    const vorher = angaben.bericht?.werte
    if (json) console.log(JSON.stringify({ ...lage, ...(kennzahlen && { kennzahlen, vorher }) }, undefined, 2))
    else
      console.log([alsMarkdown(lage), ...(kennzahlen ? [kennzahlenAlsMarkdown(kennzahlen, vorher)] : [])].join('\n\n'))
  } else {
    console.error(
      'Kein Abschnitt „Zielarchitektur“ in docs/architecture.md. Ihn legt der Skill target-architecture an.'
    )
    process.exitCode = 1
  }
}
