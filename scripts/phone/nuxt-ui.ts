/**
 * Nuxt UI für die Handyseite (remote-control/132), für den Bau und für die Tests. Die Richtlinie der Seite erlaubt nur
 * eigene Dateien; Nuxt UI und vaul-vue fügen ihre Stile aber erst zur Laufzeit ein und holten fehlende Zeichen aus dem
 * Netz. Beides geschieht darum beim Bauen: `virtual:phone-ui` bringt Farbreihen, Stile und Zeichen mit.
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import ui from '@nuxt/ui/vite'
import type { Plugin, PluginOption } from 'vite'
import { themeColors, themeComponents } from './theme.ts'

/**
 * Hierhin schreibt Nuxt UI seine Vorlagen, in den Unterordner `node_modules/.nuxt-ui`. Nicht in die Wurzel: Worktrees
 * teilen sich deren `node_modules`, und jeder hat sein eigenes Theme.
 */
const root = fileURLToPath(new URL('../../artifacts/phone-ui', import.meta.url))
const packages = createRequire(import.meta.url)
/** Was Nuxt UI selbst mitbringt. */
const nuxtPackages = createRequire(import.meta.resolve('@nuxt/ui/vite'))
const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
/** Die Zeichen, die Nuxt UI von sich aus zeigt; eigene kommen als Komponente aus `@lucide/vue`. */
const ownIcons = ['arrow-left', 'check', 'chevron-down', 'chevron-right', 'loader-circle', 'minus', 'x']

const setup = 'virtual:phone-ui'
const styles = 'virtual:phone-ui.css'

/** Was sonst `plugins/colors.js` von Nuxt UI in ein `style`-Element schreibt. */
function palette(): string {
  const entries = Object.entries(themeColors)
  const rows = entries.flatMap(([role, row]) =>
    shades.map((shade) => `--ui-color-${role}-${shade}: var(--color-${row}-${shade});`)
  )
  const roles = entries
    .filter(([role]) => role !== 'neutral')
    .map(([role]) => `--ui-${role}: var(--ui-color-${role}-400);`)
  return `@layer theme { :root { ${[...rows, ...roles].join(' ')} } }`
}

/** Der Teil von vaul-vue, der seine Stile (Gruppe 1) als `style`-Element einfügt. */
const vaulInsert = /^\(function\(\)\{.*?createTextNode\('(.*?)'\)\).*?\}\)\(\);/s
function vaulStyles(): string {
  const found = readFileSync(nuxtPackages.resolve('vaul-vue'), 'utf8').match(vaulInsert)?.[1]
  if (found === undefined) throw new Error('vaul-vue fügt seine Stile anders ein als erwartet')
  // Eine Regel des Pakets hat einen Doppelpunkt zu viel und gilt auch im Browser nicht.
  return found.replace(/\[data-vaul-handle-hitarea\]:\{[^}]*\}/, '')
}

function icons(): string {
  const all = packages('@iconify-json/lucide/icons.json') as { icons: Record<string, object | undefined> }
  const picked = ownIcons.map((name) => {
    if (!all.icons[name]) throw new Error(`Kein Zeichen „${name}“ in Lucide`)
    return [name, all.icons[name]]
  })
  return JSON.stringify({ prefix: 'lucide', width: 24, height: 24, icons: Object.fromEntries(picked) })
}

function builtIn(): Plugin {
  const own = [setup, styles]
  return {
    name: 'minimap-phone-ui',
    enforce: 'pre',
    resolveId: (id) => (own.includes(id) ? `\0${id}` : undefined),
    load(id) {
      if (id === `\0${styles}`) return palette() + vaulStyles()
      if (id !== `\0${setup}`) return undefined
      return `import { addCollection } from '@iconify/vue'\nimport '${styles}'\naddCollection(${icons()})`
    },
    transform(code, id) {
      if (/@nuxt\/ui\/dist\/runtime\/plugins\/colors\.js/.test(id))
        return { code: 'export default () => {}', map: null }
      if (/vaul-vue\/dist\/index\.js/.test(id)) return { code: code.replace(vaulInsert, ''), map: null }
      return undefined
    }
  }
}

/** Komponenten kommen über ihren Import (`@nuxt/ui/components/…`), nie über den Namen in der Vorlage. */
export function phoneUi(): PluginOption[] {
  return [
    builtIn(),
    ui({
      root,
      router: false,
      dts: false,
      autoImport: false,
      colorMode: false,
      components: false,
      ui: { colors: themeColors, ...themeComponents }
    })
  ]
}
