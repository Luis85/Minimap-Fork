// Unit-Tests, die Dateien des Repositorys lesen, die kein Modul sind (infrastructure/38): Skills, Doku, Tickets, Abläufe unter
// .minimap/ und Workflows der CI. `vitest --changed` folgt nur Importen und wählt sie nicht. Statt einer Liste, die
// veraltet, entscheidet der Text der Testdatei: Sie nennt den Wurzelordner des Repositorys oder liest über einen
// relativen Pfad, und sie nennt den Ordner der geänderten Datei. Das trifft auch Tests, die denselben Ordner nur in
// einer Wegwerf-Umgebung anlegen; ein Test zu viel kostet Sekunden, einer zu wenig bleibt bis zur CI unbemerkt.
import { posix } from 'node:path'

/** Ordner, deren Dateien Tests als Daten lesen; dazu Markdown im Wurzelordner. */
const AREA = /^(?:(docs|\.claude|\.scratch|\.minimap|\.github)\/|([^/]+\.md)$)/

/** Der Wurzelordner des Repositorys, oder ein Lesen über einen relativen Pfad (`join('.claude', …)`, `readFile('docs/…`). */
const REPO_ROOT =
  /process\.cwd\(\)|import\.meta\.(?:url|dirname|filename)|__dirname|\b(?:join|resolve|readFile|readFileSync|readdir|readdirSync)\(\s*['"`](?:docs|\.claude|\.scratch|\.minimap|\.github|[^/'"`]+\.md)\b/

const TEST = /\.test\.ts$/
// Läuft in keinem der Projekte von check:fast.
const OTHER_RUN = /\.pty\.test\.ts$|^tests\/lint\//

/** Die Bereiche der geänderten Dateien: der Ordner in der Wurzel oder der Name einer Markdown-Datei dort. */
function areasOf(files) {
  return new Set(files.map((file) => AREA.exec(file)).flatMap((match) => (match ? [match[1] ?? match[2]] : [])))
}

/** Nennt der Text den Bereich als Pfadteil in einem String (`'docs'`, `/docs/`)? */
function names(text, area) {
  return new RegExp(`['"\`/]${area.replaceAll('.', '\\.')}['"\`/]`).test(text)
}

/** Die Dateien, die `path` importiert, als Pfade ohne Endung. */
function importsOf({ path, text }) {
  return [...text.matchAll(/from '(\.[^']+|@tests\/[^']+)'/g)].map(([, target]) =>
    target.startsWith('@tests/') ? target.slice(1) : posix.join(posix.dirname(path), target)
  )
}

/**
 * Die Testdateien, die eine der geänderten Dateien `files` lesen können. `sources`: Pfad und Text der Dateien unter
 * tests/. Liest eine Testhilfe sie, zählen die Tests, die diese Hilfe importieren, auch über weitere Hilfen.
 */
export function docReaders(files, sources) {
  const areas = [...areasOf(files)]
  if (areas.length === 0) return []
  const readers = sources.filter(({ text }) => REPO_ROOT.test(text) && areas.some((area) => names(text, area)))
  const found = new Set(readers.map(({ path }) => path))
  const imports = sources.map((source) => ({ path: source.path, targets: importsOf(source) }))
  // Die Menge wächst, während die Schleife läuft; ein Set besucht auch, was dabei hinzukommt.
  for (const reader of found) {
    const module = reader.replace(/\.ts$/, '')
    for (const { path, targets } of imports) if (targets.includes(module)) found.add(path)
  }
  return [...found].filter((path) => TEST.test(path) && !OTHER_RUN.test(path)).sort()
}

/** Kann eine dieser Dateien von einem Test gelesen werden? Dann lohnt es, die Testdateien zu lesen. */
export function touchesDocs(files) {
  return areasOf(files).size > 0
}
