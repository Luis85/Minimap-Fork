// Lenkt im Lauf `kern` jeden Import von `electron` auf electron-stub.mjs um (`node --import`). Die Namen kommen aus dem
// Importeur: Ein neuer Import für ein Fenster bricht den Lauf nicht, erst eine Berührung ohne Fenster.
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

const stub = new URL('./electron-stub.mjs', import.meta.url).href
const IMPORT = /import\s*\{([^}]*)\}\s*from\s*["']electron(?:\/[a-z]+)?["']/g

/** Die Namen, die eine Datei aus `electron` importiert, ohne ihre Umbenennung. */
function importedNames(file) {
  const text = readFileSync(file, 'utf8')
  const names = [...text.matchAll(IMPORT)].flatMap(([, list]) => list.split(','))
  return new Set(names.map((name) => name.trim().split(/\s+as\s+/)[0]).filter(Boolean))
}

registerHooks({
  resolve(specifier, context, next) {
    if (!/^electron(\/[a-z]+)?$/.test(specifier)) return next(specifier, context)
    const names = importedNames(fileURLToPath(context.parentURL))
    return { url: `${stub}?names=${[...names].join(',')}`, format: 'module', shortCircuit: true }
  },
  load(url, context, next) {
    if (!url.startsWith(`${stub}?`)) return next(url, context)
    const names = new URL(url).searchParams.get('names')?.split(',').filter(Boolean) ?? []
    const source = [
      `import { member, note } from ${JSON.stringify(stub)}`,
      // Ein Import des ganzen Moduls: Was er berührt, sieht der Ersatz nicht, darum scheitert der Lauf.
      ...(names.length === 0 ? [`note('electron als ganzes Modul')`] : []),
      `export default member('default')`,
      ...names.map((name) => `export const ${name} = member('${name}')`)
    ].join('\n')
    return { format: 'module', source, shortCircuit: true }
  }
})
