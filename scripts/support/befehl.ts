// npm run support [-- --json]
// Welche Rückmeldungen warten, welche Probleme haben Nutzer, was wissen sie noch nicht, und stimmt die FAQ noch?
// Liest nur. Exit 0, 1 wenn Kanal oder FAQ Fehler haben, 2 bei falschem Aufruf.
import { alsMarkdown } from './ausgabe.ts'
import { leseSupport } from './lesen.ts'
import { supportLageAus } from './meldungen.ts'

const args = process.argv.slice(2)
if (args.length > 1 || (args[0] !== undefined && args[0] !== '--json')) {
  console.error('Aufruf: npm run support [-- --json]')
  process.exitCode = 2
} else {
  const lage = supportLageAus(await leseSupport(new Date()))
  console.log(args[0] === '--json' ? JSON.stringify(lage, undefined, 2) : alsMarkdown(lage))
  process.exitCode = lage.fehler.length > 0 ? 1 : 0
}
