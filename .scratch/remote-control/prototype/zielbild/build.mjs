/**
 * Baut den Clickdummy des Zielbilds (#386) als eine Datei: Vite-Konfiguration der Werkbank, dazu das Plugin von Nuxt UI
 * aus dem ignorierten Ordner `artifacts/tmp/zielbild-ui`. Anders als sonst ohne Kit und ohne `styles.css` der App: Deren
 * Regeln ohne Ebene überschrieben das Theme von Nuxt UI, um das es hier geht.
 *
 * `node build.mjs` baut `dist/clickdummy.html`, `node build.mjs --watch` startet den Server mit Neuladen.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build, createServer } from 'vite'
import { themeColors, themeComponents } from './theme.mjs'

const folder = import.meta.dirname
const repo = resolve(folder, '../../../..')
const deps = resolve(repo, 'artifacts/tmp/zielbild-ui')
const modules = resolve(deps, 'node_modules')
const { default: ui } = await import(pathToFileURL(resolve(modules, '@nuxt/ui/dist/vite.mjs')).href)
process.env.MINIMAP_CLICKDUMMY_ENTRY = resolve(folder, 'main.ts')
const { default: workbench } = await import('../../../../scripts/clickdummy/vite.config.ts')

/** Nur die Zeichen, die der Entwurf nennt, dazu die von Nuxt UI: Sonst holte Iconify sie aus dem Netz. */
function icons() {
  const all = createRequire(resolve(deps, 'package.json'))('@iconify-json/lucide/icons.json')
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => /\.(vue|ts)$/.test(name))
  const sources = files.map((name) => readFileSync(resolve(folder, name), 'utf8')).join('\n')
  const own = ['arrow-left', 'check', 'chevron-down', 'chevron-right', 'loader-circle', 'minus', 'x', 'eye', 'search']
  const named = [...sources.matchAll(/i-lucide-([a-z0-9-]+)/g)].map(([, name]) => name)
  const picked = [...new Set([...own, ...named])].map((name) => {
    const icon = all.icons[name] ?? all.icons[all.aliases?.[name]?.parent]
    if (!icon) throw new Error(`Kein Zeichen „${name}“ in Lucide`)
    return [name, icon]
  })
  return { prefix: 'lucide', width: 24, height: 24, icons: Object.fromEntries(picked) }
}

const own = {
  name: 'minimap-zielbild',
  enforce: 'pre',
  resolveId: (id) => (id === 'virtual:icons' ? '\0virtual:icons' : undefined),
  load: (id) => (id === '\0virtual:icons' ? `export default ${JSON.stringify(icons())}` : undefined),
  transformIndexHtml: (html) =>
    html
      .replace('<title>Clickdummy</title>', '<title>Clickdummy Remote Control</title>')
      .replace('<html lang="de">', '<html lang="de" class="dark">')
      // Die komprimierte Einzeldatei meldet ihr Symbol vor dem verzögerten Start. Die Werkbank erlaubt Bilder als Blob.
      .replace(
        '</head>',
        (watching ? '' : '<link rel="icon" href="data:," />') +
          '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" /></head>'
      )
}

// Das ältere Feld und Nuxt UI bringen eigene Druck- und Hoverregeln mit. Nur im
// Prototyp entfernen, auch beim lokalen Start. Geteilte Fokusregeln bleiben stehen (259).
const touchStates = {
  postcssPlugin: 'minimap-touch-states',
  OnceExit(root) {
    root.walkRules((rule) => {
      const selectors = rule.selectors
      const keep = selectors.filter((selector) => !/(?<!\\):(?:active|hover)\b/.test(selector))
      if (keep.length === selectors.length) return
      if (keep.length) rule.selectors = keep
      else rule.remove()
    })
  }
}

const watching = process.argv.includes('--watch')
const config = workbench({ command: watching ? 'serve' : 'build', mode: 'production' })
const outDir = resolve(folder, 'dist')
// Der deutsche Sprachkatalog liegt wie die Symbole nur im Installationsordner des Clickdummys.
const { default: de } = await import(pathToFileURL(resolve(modules, '@nuxt/ui/dist/runtime/locale/de.js')).href)
const settings = {
  ...config,
  css: { ...config.css, postcss: { plugins: [touchStates] } },
  define: { ...config.define, __ZIELBILD_DE__: JSON.stringify(de) },
  configFile: false,
  plugins: [
    own,
    ...config.plugins.filter((plugin) => plugin?.name !== 'minimap-clickdummy-shiki-languages'),
    ui({
      root: deps,
      router: false,
      dts: false,
      autoImport: false,
      colorMode: false,
      components: { dirs: [] },
      ui: { colors: themeColors, ...themeComponents }
    })
  ],
  resolve: {
    // Die Pakete liegen neben dem Entwurf: ihre Einstiege genau, der Rest wie in der Werkbank.
    alias: [
      ...Object.entries(config.resolve.alias).map(([find, replacement]) => ({ find, replacement })),
      { find: /^@nuxt\/ui$/, replacement: resolve(modules, '@nuxt/ui/dist/runtime/index.css') },
      { find: /^@iconify\/vue$/, replacement: resolve(modules, '@iconify/vue/dist/iconify.mjs') },
      { find: /^tailwindcss$/, replacement: resolve(modules, 'tailwindcss/index.css') }
    ],
    dedupe: ['vue']
  },
  build: { outDir, emptyOutDir: true },
  // printUrls nutzt den Info-Kanal. Die lokale Adresse muss auch bei einem anderen Port zu sehen sein.
  logLevel: watching ? 'info' : 'warn'
}

if (watching) {
  const server = await createServer(settings)
  await server.listen()
  server.printUrls()
} else {
  await build(settings)
  // Ausschließlich das eigene, komprimierte Modul und das eigene Stylesheet dürfen in eine Fassung.
  const path = resolve(outDir, 'clickdummy.html')
  const bundle = readFileSync(path, 'utf8')
  if (!bundle.includes('<script type="module">') || !bundle.includes('<style>'))
    throw new Error('Das Format der Einzeldatei hat sich geändert.')
  writeFileSync(
    path,
    bundle.replace('<script type="module">', '<script type="module" data-zielbild>').replace('<style>', '<style data-zielbild>')
  )
  const size = statSync(path).size
  console.log(`dist/clickdummy.html, ${(size / 1e6).toFixed(2)} MB`)
}
