/** Baut den Clickdummy mit der Werkbank und dem Nuxt UI der Handyseite. Nichts davon ändert App oder Werkbank. */
import { resolve } from 'node:path'
import { build } from 'vite'
import { phoneUi } from '../../../../scripts/phone/nuxt-ui.ts'
import { stillStyles } from '../../../../scripts/phone/still-styles.ts'

process.env.MINIMAP_CLICKDUMMY_ENTRY = resolve(import.meta.dirname, 'main.ts')
const { default: workbench } = await import('../../../../scripts/clickdummy/vite.config.ts')
const config = workbench({ command: 'build', mode: 'production' })
const outDir = resolve(import.meta.dirname, 'dist')
/** Der Werkbank fehlt die Angabe zur Breite; ohne sie zeigt das iPhone die Seite verkleinert. */
const viewport = {
  name: 'roadmap-viewport',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      injectTo: 'head'
    }
  ]
}
await build({
  ...config,
  configFile: false,
  plugins: [...config.plugins, phoneUi(), viewport],
  css: { postcss: { plugins: [stillStyles] } },
  build: { outDir, emptyOutDir: true },
  logLevel: 'warn'
})
console.log('Geschrieben: dist/clickdummy.html')
