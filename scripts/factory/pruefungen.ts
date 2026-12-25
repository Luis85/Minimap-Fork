/**
 * Welche Prüfungen ein Branch vor der Übergabe braucht. Jede gibt es schon: Format, Lint und Regeltests aus `check:push`, die
 * betroffenen Tests aus der Prüfung eines Entwurfs in der CI, Typen aus `npm run typecheck`, dazu fallow. Hier steht nur,
 * was davon die Änderung trifft und was ein kleiner Rechner auslässt.
 */
import { existsSync, realpathSync } from 'node:fs'
import { join, posix, relative, sep } from 'node:path'
import { touchesCode } from '../lib/change-scope.mjs'
import { batches, checkPushLanes, RULE_TESTS } from '../lib/check-push.mjs'
import { docReaders, namedReaders, testSources } from '../lib/doc-readers.mjs'
import { draftTestParts, draftTestSteps } from '../lib/draft-tests.mjs'
import { FAST_PROJECTS, SKIPPED_WHEN_SMALL, type Step, typecheckSteps } from '../lib/parallel-steps.mjs'
import { type Check, runStep } from './ausfuehren.ts'
import { type Git, GitProblem } from './git.ts'

interface Planned extends Step {
  /** Statt zu laufen: warum nicht. */
  skip?: Pick<Check, 'state' | 'why'>
  /** Mit diesem Exit-Code meldet das Programm, dass es selbst nicht lief. */
  toolError?: number
}

interface Scope {
  root: string
  git: Git
  /** Voller Hash der Basis: Vitest und fallow geben ihn an Git weiter. */
  base: string
  /** Alle geänderten Dateien, auch gelöschte. */
  files: readonly string[]
  npmCli: string
  small: boolean
}

/** Diese Dateien ändern jede Typprüfung, ohne in ihrer Liste zu stehen. */
const EVERY_PROJECT = /^(?:package(?:-lock)?\.json|(?:.*\/)?tsconfig[^/]*\.json)$/
const NOT_TOUCHED = { state: 'nicht nötig', why: 'liest keine der geänderten Dateien' } as const

/**
 * Ob eine Typprüfung eine geänderte Datei liest. TypeScript nennt seine Dateien selbst, in Sekunden statt Minuten; eine
 * eigene Tabelle der Ordner veraltete. Eine gelöschte Datei steht in keiner Liste, dann läuft die Prüfung.
 */
async function reads(step: Step, { root, files }: Scope): Promise<boolean> {
  if (files.some((file) => EVERY_PROJECT.test(file) || (touchesCode([file]) && !existsSync(join(root, file)))))
    return true
  // Die Schritte enden mit `-p <projekt>`; vor `--noEmit` steht das Programm.
  const program = step.args.slice(0, step.args.indexOf('--noEmit'))
  const { code, out } = await runStep(root, {
    file: step.file,
    args: [...program, '--listFilesOnly', ...step.args.slice(-2)]
  })
  if (code !== 0) return true
  const real = realpathSync(root)
  const read = new Set(out.split(/\r?\n/).map((path) => relative(real, path).split(sep).join('/')))
  // Nennt sie keine Datei des Projekts, passen die Pfade nicht zusammen; daraus folgt nicht, dass sie nichts liest.
  return (
    ![...read].some((file) => /^(?:src|scripts|tests|packages)\//.test(file)) || files.some((file) => read.has(file))
  )
}

async function typeSteps(scope: Scope): Promise<Planned[]> {
  const planned: Planned[] = []
  for (const step of typecheckSteps(process.execPath, scope.root)) {
    if (!(await reads(step, scope))) planned.push({ ...step, skip: NOT_TOUCHED })
    else if (scope.small && SKIPPED_WHEN_SMALL.includes(step.name))
      planned.push({
        ...step,
        skip: { state: 'ausgelassen', why: 'zu wenig Speicher auf diesem Rechner, prüft die CI' }
      })
    else planned.push(step)
  }
  return planned
}

/** Format, oxlint und ESLint der geänderten Dateien; die Regeltests daraus laufen mit den Tests. */
function lintSteps({ root, files, npmCli }: Scope): Planned[] {
  const lanes = checkPushLanes(process.execPath, root, npmCli, [...files], (file) => existsSync(join(root, file)))
  return lanes.flat(2).filter(({ name }) => !name.startsWith('Regeltests'))
}

/**
 * `quality:static` läuft, `quality:change` steht nur als ausgelassen da: Eine Lieferung braucht auf frischem Arbeitsbaum schon
 * ohne es mehr als fünf Minuten (gemessen 5:09 und 6:45), darum fährt es das Paket einmal.
 */
function qualitySteps({ root, base }: Scope): Planned[] {
  const script = join(root, 'scripts', 'quality', 'quality.mjs')
  const why = `läuft einmal je Paket: npm run quality:change -- --base ${base}`
  return [
    { name: 'quality:static', file: process.execPath, args: [script, '--static'], toolError: 2 },
    { name: 'quality:change', file: process.execPath, args: [], skip: { state: 'ausgelassen', why } }
  ]
}

const bare = (file: string): string => file.replace(/(?:\/index)?\.(?:[cm]?[jt]s|vue)$/, '')

/** Dateien, die ein Test importiert; alle übrigen liest er höchstens als Text oder startet sie. */
const MODULE = /^(?:src|tests|packages)\//

/** Die geänderten Tests und alle, die eine geänderte Datei selbst importieren, als Text lesen oder starten. */
function directTests(files: readonly string[], sources: { path: string; text: string }[]): string[] {
  const changed = new Set(files)
  const modules = new Set(files.map((file) => `@${bare(file)}`))
  const imports = (text: string): boolean =>
    [...text.matchAll(/['"](@[^'"\s]+)['"]/g)].some(([, name = '']) => modules.has(bare(name)))
  const importers = sources
    .filter(({ path, text }) => /^tests\/unit\/.*\.test\.ts$/.test(path) && (changed.has(path) || imports(text)))
    .map(({ path }) => path)
  const readers = [
    ...docReaders([...files], sources),
    ...namedReaders(
      files.filter((file) => !MODULE.test(file)),
      sources
    )
  ]
  return [...new Set([...importers, ...readers])].toSorted()
}

/**
 * Die Tests eines Entwurfs. Trifft die Änderung fast die ganze Suite (`draftTestParts`: `src/shared`, Abhängigkeiten, sehr
 * viele Dateien), laufen hier nur die direkt betroffenen: Mit einem Worker brauchte die Auswahl über eine Viertelstunde.
 */
function testSteps({ root, base, files }: Scope, sources: { path: string; text: string }[]): Planned[] {
  const steps = draftTestSteps(process.execPath, root, {
    files: [...files],
    sources,
    base,
    part: '1/1'
  })
  const [affected] = steps
  const rules = steps.at(-1)
  if (!affected || !rules || draftTestParts([...files]) === 1) return steps
  const vitest = [join(root, 'node_modules', 'vitest', 'vitest.mjs'), 'run', '--passWithNoTests']
  const projects = FAST_PROJECTS.flatMap((name) => ['--project', name])
  const direct = batches(directTests(files, sources)).map((group) => ({
    name: 'Direkt betroffene Unit-Tests',
    file: process.execPath,
    args: [...vitest, ...group, ...projects]
  }))
  const skip = { state: 'ausgelassen', why: 'die Änderung trifft fast die ganze Suite, die fährt die CI' } as const
  return [{ ...affected, name: 'Übrige betroffene Unit-Tests', skip }, ...direct, rules]
}

const LINT_TEST = /^tests\/lint\/.+\.test\.ts$/
/** Tests, die kein Schritt hier startet: im Browser, in Electron, am echten Terminal. */
const ELSEWHERE = /^tests\/.+(?:\.(?:e2e|web)\.[cm]?js|\.pty\.test\.ts)$/

/**
 * Die geänderten Regeltests und jene, die eine geänderte Hilfe oder Liste neben sich importieren: Kein Projekt der betroffenen
 * Tests enthält sie, ein roter bliebe sonst unbemerkt.
 */
function changedRuleTests({ root, files }: Scope, sources: { path: string; text: string }[]): Planned[] {
  const helpers = files
    .filter((file) => file.startsWith('tests/lint/'))
    .map((file) => `'./${posix.basename(bare(file))}`)
  const tests = sources
    .filter(({ path }) => LINT_TEST.test(path) && !RULE_TESTS.includes(path))
    .filter(
      ({ path, text }) =>
        files.includes(path) || helpers.some((name) => text.includes(`${name}'`) || text.includes(`${name}.ts'`))
    )
    .map(({ path }) => path)
  if (!tests.length) return []
  const args = [join(root, 'node_modules', 'vitest', 'vitest.mjs'), 'run', '--project', 'lint', ...tests]
  return [{ name: 'Geänderte Regeltests', file: process.execPath, args }]
}

/** Was erst der bereite Pull Request ganz fährt, steht im Zettel, damit Grün nicht mehr sagt, als geprüft ist. */
function leftToCi(files: readonly string[]): Planned {
  const own = files.filter((file) => ELSEWHERE.test(file))
  const why = `fährt die CI${own.length ? `, auch die hier geänderten: ${own.slice(0, MOST_NAMED).join(', ')}${own.length > MOST_NAMED ? ' …' : ''}` : ''}`
  return {
    name: 'übrige Regeltests, Browser, E2E',
    file: process.execPath,
    args: [],
    skip: { state: 'ausgelassen', why }
  }
}
const MOST_NAMED = 5

/** Alle Prüfungen, die leichten zuerst. Ändert der Branch nur Text und Bilder, bleiben die Tests, die sie lesen. */
export async function plan(scope: Scope): Promise<Planned[]> {
  const code = touchesCode([...scope.files])
  const sources = testSources((args) => scope.git.run(args), scope.root)
  if (!sources) throw new GitProblem('Die Testdateien ließen sich nicht auflisten.')
  return [
    ...(code ? [...lintSteps(scope), ...qualitySteps(scope), ...(await typeSteps(scope))] : []),
    ...testSteps(scope, sources),
    ...changedRuleTests(scope, sources),
    ...(code ? [leftToCi(scope.files)] : [])
  ]
}
