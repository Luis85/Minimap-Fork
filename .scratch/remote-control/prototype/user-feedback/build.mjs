/** Baut den Clickdummy mit der Minimap-Werkbank und isoliertem Nuxt UI, ohne die Desktop-App zu verändern. */
import { build } from 'vite'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { statSync } from 'node:fs'
import { budgetVerdict } from '../../../../scripts/clickdummy/budget.ts'

const folder = import.meta.dirname
const deps = resolve(folder, '../../../../artifacts/tmp/feedback-ui')
const { default: ui } = await import(pathToFileURL(resolve(deps, 'node_modules/@nuxt/ui/dist/vite.mjs')).href)
process.env.MINIMAP_CLICKDUMMY_ENTRY = resolve(folder, 'main.ts')
const { default: workbench } = await import('../../../../scripts/clickdummy/vite.config.ts')
const config = workbench({ command: 'build', mode: 'production' })
const outDir = resolve(folder, 'dist')
const started = Date.now()
await build({
  ...config,
  configFile: false,
  plugins: [
    ...config.plugins,
    ui({ root: deps, router: false, dts: false, autoImport: false, components: { dirs: [] } })
  ],
  resolve: { ...config.resolve, dedupe: ['vue'] },
  build: { outDir, emptyOutDir: true },
  logLevel: 'warn'
})
const verdict = budgetVerdict({
  bytes: statSync(resolve(outDir, 'clickdummy.html')).size,
  seconds: (Date.now() - started) / 1000,
  parts: [],
  app: false
})
console.log(verdict.message)
if (!verdict.ok) process.exitCode = 1
