// Welche Unit-Tests ein Entwurf in der CI fährt (testarchitektur/99): die von der Änderung gegen die Basis betroffenen. `vitest
// --changed` folgt den Importen. Was kein Modul ist (CSS, JSON, Fixtures) oder ein Test als Programm startet
// (scripts/), findet es nicht; dafür zählen die Tests, deren Text die Datei nennt, und für Doku,
// Skills, Tickets und Workflows die Tests aus doc-readers.mjs. Einen Test, der Quelltext unter src/ als Text liest,
// findet nichts davon: Er läuft im bereiten Pull Request, wie die Regeltests außer den sechs aus check:push.
import { join } from 'node:path'
import { RULE_TESTS } from './check-push.mjs'
import { docReaders, namedReaders } from './doc-readers.mjs'
import { FAST_PROJECTS } from './parallel-steps.mjs'
import { reachedTests } from './test-reach.mjs'

/**
 * Abhängigkeiten und Testkonfiguration: Sie ändern jeden Test. Bei jeder package.json und jeder Vite- oder
 * Vitest-Konfiguration fährt `vitest --changed` von sich aus alles (`forceRerunTriggers`), auch in Unterordnern.
 */
const EVERY_TEST = [
  /(^|\/)package\.json$/,
  /(^|\/)(vitest|vite)\.config\.[^/]+$/,
  /^package-lock\.json$/,
  /^\.(nvmrc|npmrc)$/,
  /^tsconfig[^/]*\.json$/,
  /^tests\/skipped-reporter\.ts$/,
  // Die Setups und was sie laden; sie stehen nicht im Modulgraph der Testdateien.
  /^tests\/unit\/(setup-[^/]+|dom-reset|garbage-collector|api-module|fake-api)\.ts$/
]

/** Über Importe erreichbar, also Sache von `vitest --changed`. */
const MODULE = /^(src|tests|packages|\.scratch)\/.+\.([cm]?[jt]s|vue)$/
/** Doku und Workflows: Sache von `docReaders`. */
const DOCS = /^(docs|\.claude|\.scratch|\.minimap|\.github)\/|^[^/]+\.md$/

/**
 * So viele Testdateien fährt ein Runner höchstens, bis alle Teile vergeben sind (testarchitektur/131): 1.087 Dateien brauchten
 * auf einem langsamen Runner mit Lesern und Regeltests über 20 Minuten, die Grenze des Jobs; 700 lassen auch dort Luft.
 */
const TESTS_PER_PART = 700
/** Mehr Runner belegt ein Entwurf nie; die ganze Suite sind dann rund 1.250 Dateien je Teil. */
const MOST_PARTS = 4

/** Laufen alle Unit-Tests? Auch bei leerer Liste: Dann ist der Umfang unbekannt. */
const runsEveryTest = (files) =>
  files.length === 0 || files.some((file) => EVERY_TEST.some((pattern) => pattern.test(file)))

/**
 * In wie vielen Teilen die Unit-Tests eines Entwurfs laufen: nach der Zahl der Tests, die seine Dateien erreichen.
 * `sources`: der Code des Repositorys; ohne ihn ist der Umfang unbekannt, dann so viele Teile wie bei allen Tests.
 */
export function draftTestParts(files, sources) {
  if (runsEveryTest(files) || !sources) return MOST_PARTS
  const modules = files.filter((file) => MODULE.test(file))
  return Math.min(MOST_PARTS, Math.max(1, Math.ceil(reachedTests(modules, sources).length / TESTS_PER_PART)))
}

/** Die Zeile `unit_teile=…` für GITHUB_OUTPUT aus der Dateiliste, eine Datei je Zeile. */
export function draftTestOutput(text, sources) {
  const files = text.split(/\r?\n/).filter(Boolean)
  return `unit_teile=${JSON.stringify(Array.from({ length: draftTestParts(files, sources) }, (_, index) => index + 1))}\n`
}

/**
 * Die Vitest-Aufrufe eines Teils (`part`, etwa `1/2`) für die geänderten Dateien `files`, verglichen mit `base`.
 * `sources`: Pfad und Text der Dateien unter tests/. Die Tests, die eine Datei als Daten lesen, verteilen sich auf alle
 * Teile: Zusammen brauchen sie so lang wie ein Teil der betroffenen. Die Regeltests laufen einmal, im letzten Teil.
 */
export function draftTestSteps(node, root, { files, sources, base, part }) {
  const every = runsEveryTest(files)
  const step = (name, args) => ({
    name,
    file: node,
    args: [join(root, 'node_modules', 'vitest', 'vitest.mjs'), 'run', '--passWithNoTests', ...args]
  })
  const projects = FAST_PROJECTS.flatMap((name) => ['--project', name])
  const main = step(every ? 'Alle Unit-Tests' : 'Betroffene Unit-Tests', [
    ...(every ? [] : ['--changed', base]),
    `--shard=${part}`,
    ...projects
  ])
  const [index, count] = part.split('/').map(Number)
  const others = files.filter((file) => !MODULE.test(file) && !DOCS.test(file))
  const readers = every ? [] : [...new Set([...docReaders(files, sources), ...namedReaders(others, sources)])].sort()
  // Selbst geteilt statt mit --shard: Vitest weist mehr Teile als Dateien ab.
  const own = readers.filter((_, position) => position % count === index - 1)
  return [
    main,
    ...(own.length > 0 ? [step('Tests, die geänderte Dateien als Daten lesen', [...own, ...projects])] : []),
    ...(index === count ? [step('Regeltests', ['--project', 'lint', ...RULE_TESTS])] : [])
  ]
}
