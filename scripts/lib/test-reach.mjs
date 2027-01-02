// Wie viele Unit-Tests eine Änderung trifft, ohne Vitest und ohne node_modules (testarchitektur/131): Der Job „Umfang“ der CI
// legt damit fest, auf wie viele Rechner er die Tests eines Entwurfs verteilt. Gelesen werden nur die Importe im Text.
// Das ist eine Schätzung für die Verteilung; welche Tests laufen, entscheidet weiter `vitest --changed`.
import { readFileSync } from 'node:fs'
import { join, posix } from 'node:path'

const CODE = /^(src|tests|packages|scripts)\/.+\.([cm]?[jt]s|vue)$/
const TYPES_ONLY = /\.d\.[cm]?ts$/
const UNIT_TEST = /^tests\/unit\/.+\.test\.ts$/

/** Statische und dynamische Importe und Re-Exporte; reine Typ-Importe zählen nicht, sie fehlen auch zur Laufzeit. */
const IMPORT = /(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/g

/** Die Pfadkürzel aus tsconfig.base.json, die auf Code im Repository zeigen. */
const ALIASES = { '@src/': 'src/', '@tests/': 'tests/', '@scripts/': 'scripts/', '@clickdummy/': 'scripts/clickdummy/' }

/** Der Pfad im Repository ohne Endung, den ein Import in `from` meint, oder nichts bei einem Paket. */
function pathOf(from, specifier) {
  const [plain] = specifier.split('?')
  if (plain.startsWith('.')) return posix.join(posix.dirname(from), plain)
  const alias = Object.keys(ALIASES).find((start) => plain.startsWith(start))
  return alias && ALIASES[alias] + plain.slice(alias.length)
}

const candidates = (path) => [path, `${path}.ts`, `${path}.mjs`, `${path}.vue`, `${path}/index.ts`]

/** Je Datei die Dateien, die sie importieren. */
function importersByFile(sources) {
  const known = new Set(sources.map(({ path }) => path))
  const importers = new Map()
  for (const { path, text } of sources)
    for (const [, typeOnly, fixed, dynamic] of text.matchAll(IMPORT)) {
      const wanted = typeOnly ? undefined : pathOf(path, fixed ?? dynamic)
      const target = wanted && candidates(wanted).find((one) => known.has(one))
      if (target) importers.set(target, [...(importers.get(target) ?? []), path])
    }
  return importers
}

/** Die Unit-Tests unter `sources`, die eine der Dateien `files` selbst sind oder sie mittelbar importieren. */
export function reachedTests(files, sources) {
  const importers = importersByFile(sources)
  const seen = new Set(files)
  for (const file of seen) for (const importer of importers.get(file) ?? []) seen.add(importer)
  return sources.map(({ path }) => path).filter((path) => seen.has(path) && UNIT_TEST.test(path))
}

/** Pfad und Text des Codes im Arbeitsbaum, oder `null`, wenn git nicht antwortet. */
export function codeSources(git, root) {
  const { status, stdout } = git(['ls-files', '--', 'src', 'tests', 'packages', 'scripts'])
  if (status !== 0) return null
  return stdout
    .split(/\r?\n/)
    .filter((path) => CODE.test(path) && !TYPES_ONLY.test(path))
    .flatMap((path) => {
      try {
        return [{ path, text: readFileSync(join(root, path), 'utf8') }]
      } catch {
        // Im Arbeitsbaum gelöscht: Niemand importiert sie mehr.
        return []
      }
    })
}
