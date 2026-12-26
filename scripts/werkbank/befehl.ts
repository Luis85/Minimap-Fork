// npm run werkbank [-- <bereich/nn> …] [--basis <ref>] [--json]
// Kann hier gebaut werden, was beweist dieser Rechner nicht, und was gehört zum Auftrag? Liest nur.
// Exit 0, 1 wenn etwas das Bauen verhindert oder ein Ticket fehlt, 2 bei falschem Aufruf.
import { alsMarkdown } from './ausgabe.ts'
import { aufrufAus } from './aufruf.ts'
import { lektuereZu } from './auftrag.ts'
import { leseAuftrag, messeRechner } from './lesen.ts'
import { befundeAus, schreiber, ungeprueft } from './rechner.ts'

const gewuenscht = aufrufAus(process.argv.slice(2))
if (!gewuenscht) {
  console.error('Aufruf: npm run werkbank -- [<bereich/nn> …] [--basis <ref>] [--json]')
  process.exitCode = 2
} else {
  const [rechner, auftrag] = await Promise.all([messeRechner(), leseAuftrag(gewuenscht.ids, gewuenscht.basis)])
  const befunde = befundeAus(rechner)
  if (gewuenscht.json) {
    const lektuere = lektuereZu(auftrag.pfade)
    const grenzen = { schreiber: schreiber(rechner), ungeprueft: ungeprueft(rechner.system) }
    console.log(JSON.stringify({ rechner, befunde, ...grenzen, auftrag, lektuere }, undefined, 2))
  } else console.log(alsMarkdown(rechner, auftrag))
  process.exitCode = auftrag.fehlend.length > 0 || befunde.some(({ art }) => art === 'halt') ? 1 : 0
}
