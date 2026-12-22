// npm run wertstrom:spur -- .scratch/<bereich>/specs/<plan>.md [--json] [--streng]
// Zeigt je Anforderung Tickets und Belege und nennt jede Lücke. Schreibt nichts.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, posix, relative, resolve, sep } from 'node:path'
import { readPlan, readTicket, report, trace } from '../lib/wertstrom.mjs'

const args = process.argv.slice(2)
const wanted = args.find((a) => !a.startsWith('--'))
const root = process.cwd()

if (!wanted || !existsSync(wanted)) {
  console.error(
    wanted ? `Plan nicht gefunden: ${wanted}` : 'Aufruf: npm run wertstrom:spur -- <plan.md> [--json] [--streng]'
  )
  process.exit(2)
}

const planFile = posix.normalize(relative(root, resolve(wanted)).split(sep).join('/'))
const tickets = readdirSync('.scratch', { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join('.scratch', d.name, 'issues')))
  .flatMap((d) =>
    readdirSync(join('.scratch', d.name, 'issues'))
      .filter((name) => name.endsWith('.md'))
      .map((name) => `.scratch/${d.name}/issues/${name}`)
  )
  .map((file) => readTicket(readFileSync(file, 'utf8'), file))

const result = trace(readPlan(readFileSync(wanted, 'utf8')), planFile, tickets)
console.log(args.includes('--json') ? JSON.stringify(result, null, 2) : report(result))
if (args.includes('--streng') && result.gaps.length) process.exitCode = 1
