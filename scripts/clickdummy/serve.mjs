// `npm run clickdummy -- <bereich>/<thema>` (Clickdummy-Werkbank, technik/249): startet den Vite-Dev-Server mit
// Neuladen für .scratch/<bereich>/prototype/<thema>/main.ts (`beispiel`: scripts/clickdummy/beispiel/main.ts).
// Ein fehlendes Ziel, ein fehlender Ordner oder Einstieg endet mit einer Meldung und Exit 1.
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import { clickdummyTarget } from '../lib/clickdummy-target.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const target = clickdummyTarget(process.argv.slice(2), root, existsSync)
if (!target.ok) {
  console.error(target.message)
  process.exit(1)
}
process.env['MINIMAP_CLICKDUMMY_ENTRY'] = target.entry
const server = await createServer({ configFile: resolve(import.meta.dirname, 'vite.config.ts') })
await server.listen()
server.printUrls()
server.bindCLIShortcuts({ print: true })
