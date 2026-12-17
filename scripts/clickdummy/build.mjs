// `npm run clickdummy:build -- <bereich>/<thema>` (Clickdummy-Werkbank, technik/251): baut den Clickdummy in eine
// einzige Datei .scratch/<bereich>/prototype/<thema>/dist/clickdummy.html (`beispiel`:
// scripts/clickdummy/beispiel/dist/clickdummy.html), die ohne Server über file:/// öffnet (single-file.ts).
// Dieselben Ziele und Meldungen wie serve.mjs; ein Fehler im Build endet mit Exit 1.
import { existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { build } from 'vite'
import { clickdummyTarget } from '../lib/clickdummy-target.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const target = clickdummyTarget(process.argv.slice(2), root, existsSync)
if (!target.ok) {
  console.error(target.message)
  process.exit(1)
}
process.env['MINIMAP_CLICKDUMMY_ENTRY'] = target.entry
const outDir = join(target.folder, 'dist')
await build({ configFile: resolve(import.meta.dirname, 'vite.config.ts'), build: { outDir, emptyOutDir: true } })
console.log(`Geschrieben: ${relative(root, join(outDir, 'clickdummy.html'))}`)
