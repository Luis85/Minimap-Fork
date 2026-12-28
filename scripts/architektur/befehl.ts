// npm run architektur [-- --json]
// Ist eine Konformitätsprüfung fällig, welche Ziele haben kein Ticket oder sind gebaut, und welche Regel prüft niemand?
// Liest nur. Exit 0, 1 ohne Abschnitt „Zielarchitektur“, 2 bei falschem Aufruf.
import { alsMarkdown } from './ausgabe.ts'
import { leseArchitektur } from './lesen.ts'
import { lageAus } from './stand.ts'

const args = process.argv.slice(2)
if (args.length > 1 || (args[0] !== undefined && args[0] !== '--json')) {
  console.error('Aufruf: npm run architektur [-- --json]')
  process.exitCode = 2
} else {
  const angaben = await leseArchitektur(new Date())
  if (angaben) {
    const lage = lageAus(angaben)
    console.log(args[0] === '--json' ? JSON.stringify(lage, undefined, 2) : alsMarkdown(lage))
  } else {
    console.error(
      'Kein Abschnitt „Zielarchitektur“ in docs/architecture.md. Ihn legt der Skill target-architecture an.'
    )
    process.exitCode = 1
  }
}
