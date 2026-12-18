// Die IDs der Kern-Erweiterungen aus dem Text von `src/shared/plugins/index.ts` (erweiterungen/22), ohne Abhängigkeit:
// Der CI-Job „Probe Entfernen“ liest damit seine Matrix vor `npm ci` (`plugin-removal.mjs --list`).

/** Der Pfad der Liste `corePlugins` ab der Wurzel. */
export const SHARED_LIST = 'src/shared/plugins/index.ts'

/** Die drei Listen der Kern-Erweiterungen ab der Wurzel: Daten, Haupt-Teile, Renderer-Teile. */
export const PLUGIN_LISTS = [SHARED_LIST, 'src/main/ipc/plugins/index.ts', 'src/renderer/src/plugins/index.ts']

/** Der Text zwischen `[` an `open` und der passenden `]`, ohne Kommentare. */
function bracketed(text, open) {
  let depth = 0
  for (let at = open; at < text.length; at += 1) {
    if (text[at] === '[') depth += 1
    if (text[at] === ']') depth -= 1
    if (depth === 0) return text.slice(open + 1, at)
  }
  return undefined
}

/**
 * Die IDs aus `corePlugins` in ihrer Folge: Bindungen aus `import { x } from './<id>'`, deren Name im Array steht,
 * auch innerhalb eines Aufrufs (`checkedPlugins([...])`). `undefined`, wenn das Array fehlt.
 */
export function listedIds(sharedListText) {
  const start = sharedListText.search(/export const corePlugins\b/)
  if (start < 0) return undefined
  const open = sharedListText.indexOf('[', start)
  const body = open < 0 ? undefined : bracketed(sharedListText, open)
  if (body === undefined) return undefined
  const idOf = new Map()
  for (const [, names, id] of sharedListText.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/([a-z0-9-]+)'/g))
    for (const name of names.split(',').map((part) => part.trim()))
      if (name && !name.startsWith('type ')) idOf.set(name, id)
  const entries = body
    .replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')
    .split(',')
    .map((part) => part.trim())
  return entries.flatMap((name) => (idOf.has(name) ? [idOf.get(name)] : []))
}
