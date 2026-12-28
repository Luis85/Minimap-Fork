// Probe „Entfernen“ (erweiterungen/22): `npm run probe:remove -- <id>` nimmt die Kern-Erweiterung `<id>` in einer
// Wegwerf-Kopie des letzten Commits heraus und lässt die Typprüfungen der drei Projekte laufen (scripts/lib/plugin-removal-run.mjs).
// Exit 0, wenn keine fremde Datei bricht, sonst 1. `--list` gibt die IDs aus `corePlugins`, auch die festen außer Git,
// als JSON-Array aus, ohne Abhängigkeit (die Matrix des CI-Jobs „Probe Entfernen“, vor `npm ci`).
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { listedIds, probedIds, SHARED_LIST } from '../lib/plugin-removal-ids.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const [arg] = process.argv.slice(2)

if (arg === '--list') {
  const ids = listedIds(readFileSync(join(root, SHARED_LIST), 'utf8'))
  if (!ids) {
    console.error(`corePlugins nicht gefunden in ${SHARED_LIST}.`)
    process.exit(1)
  }
  // Auch die festen, außer den begründeten Ausnahmen (Git, `NOT_PROBED`).
  const probed = probedIds(ids, (id) => readFileSync(join(root, 'src/shared/plugins', id, 'index.ts'), 'utf8'))
  process.stdout.write(`${JSON.stringify(probed)}\n`)
  process.exit(0)
}

if (!arg || arg.startsWith('-')) {
  console.error('Aufruf: npm run probe:remove -- <id>   oder   node scripts/quality/plugin-removal.mjs --list')
  process.exit(1)
}

const { probeRemoval, reportLines } = await import('../lib/plugin-removal-run.mjs')
const result = await probeRemoval({ root, tools: root, id: arg, log: (text) => process.stdout.write(text) })
process.stdout.write(`${reportLines(arg, result).join('\n')}\n`)
process.exit('ok' in result ? 0 : 1)
