/**
 * Was die Laufdateien über Pakete und Befunde sagen, gelesen und gerechnet mit den Lesern des Leitstands. Ohne `--lauf` kommt
 * `lauf.json` vom Branch der Leitung, nie aus dem Arbeitsbaum: Dort liegt höchstens eine, die nicht hineingehört.
 */
import { type Closed, holding } from '../leitstand/befunde.ts'
import { misnamedInRun } from '../leitstand/feldnamen.ts'
import { readDepartment, readRun, Refusal } from '../leitstand/dateien.ts'
import { repositoryAt } from '../leitstand/git.ts'
import { parseJson } from '../leitstand/json.ts'
import { closedFindings, type Overview, overruledVerdicts, overview } from '../leitstand/rechnen.ts'
import { type Finding, readStrict, type Run, runSchema } from '../leitstand/schema.ts'
import { grouped } from '../leitstand/vereinen.ts'
import { asObject } from '../../src/shared/util/as-object.ts'
import type { Git } from './git.ts'

export interface RunState {
  state: Overview
  /** Die geschlossenen Befunde, die ein Paket aufhielten, je mit den Commits der Behebung. */
  closed: Closed[]
  /** Je Paket die Kennungen aller Befunde, die eine Datei dazu nennt, auch der erledigten; `state` kennt nur die offenen. */
  examined: ReadonlyMap<string, string[]>
  /** Wo eine Laufdatei ein „hält“ des Reviews mit „frei“ überschreibt. */
  overruled: string[]
  /** Fachbereiche, deren Datei sich nicht ganz lesen ließ: Dann fehlt vielleicht ein Befund. */
  unread: string[]
  source: string
  /** Die Branches, die die Laufdateien nennen: Stände und Fachbereiche. */
  branches: string[]
  /** Ob ein P0 oder P1, der schon in `main` steckt und ein Ticket hat, nach Vereinbarung nicht aufhält. */
  allowsInMain: boolean
}

/** Laufdateien unter `.scratch/<bereich>/factory/`; in den Branch eines Pull Requests gehört keine. */
export const RUN_FILE = /^\.scratch\/[^/]+\/factory\//

const LEADS = ['refs/heads/factory/*/art-director', 'refs/remotes/*/factory/*/art-director']

/** Der jüngste Stand je Vorhaben: Die Leitung hat ihren Branch hier, alle anderen den aus dem Fork. */
function leadBranches(git: Git): string[] {
  const refs = git.lines('for-each-ref', '--sort=-committerdate', '--format=%(refname)', ...LEADS)
  const newest = new Map<string, string>()
  for (const ref of refs) {
    const name = ref.replace(/^refs\/(?:heads|remotes\/[^/]+)\//, '')
    if (!newest.has(name)) newest.set(name, ref)
  }
  return [...newest.values()]
}

function fromBranch(root: string, git: Git): { run: Run; source: string } {
  const repository = repositoryAt(root)
  const found = leadBranches(git).flatMap((ref) =>
    repository
      .files(ref, '.scratch')
      .filter((file) => RUN_FILE.test(file) && file.endsWith('/lauf.json'))
      .map((file) => ({ ref, file }))
  )
  const [one, ...more] = found
  if (!one)
    throw new Refusal(
      'keine lauf.json auf einem Branch factory/<vorhaben>/art-director; erst git fetch oder --lauf <datei>'
    )
  if (more.length)
    throw new Refusal(`mehrere Vorhaben, nenne eines mit --lauf <datei>: ${found.map(({ ref }) => ref).join(', ')}`)
  const source = `${one.ref.replace(/^refs\/(?:heads|remotes)\//, '')}:${one.file}`
  const json = parseJson(repository.read(one.ref, one.file) ?? '')
  if (json.problem !== undefined) throw new Refusal(`${source} ist ${json.problem}`)
  const read = readStrict(runSchema, json.value, 'lauf.json')
  if ('problems' in read) throw new Refusal(read.problems.join('; '))
  return { run: read.ok, source }
}

const branchesOf = ({ stand, strands, departments }: Run): string[] => [
  ...new Set(
    [
      stand,
      ...strands.flatMap((strand) => [strand.stand, ...strand.milestones.map((one) => one.stand)]),
      ...departments.map(({ branch }) => branch)
    ].flatMap((one) => one || [])
  )
]

const findingsPerPackage = (findings: readonly Finding[]): Map<string, string[]> =>
  new Map([...grouped(findings, (one) => one.package || '')].map(([id, all]) => [id, all.map((one) => one.id)]))

/** Liest den Lauf; was daran scheitert, sagt eine `Refusal`. */
export function readState(root: string, git: Git, now: number, file?: string): RunState {
  const { run, source } = file ? { run: readRun(file).run, source: file } : fromBranch(root, git)
  const { read } = repositoryAt(root)
  const departments = run.departments.map((entry) => readDepartment(entry, read))
  return {
    state: overview(run, departments, { now }),
    closed: closedFindings(run, departments),
    examined: findingsPerPackage([run, ...departments].flatMap((file) => ('findings' in file ? file.findings : []))),
    overruled: overruledVerdicts(run, departments),
    // Unter einem falschen Feldnamen zählt auch in `lauf.json` nichts, und gelesen ist es dann nicht.
    unread: [
      ...misnamedInRun(run),
      ...departments.flatMap(({ title, problem, warnings = [] }) =>
        problem ? [`${title}: ${problem}`] : warnings.map((warning) => `${title}: ${warning}`)
      )
    ],
    source,
    branches: branchesOf(run),
    allowsInMain: run.inMainFindings === 'Hinweis'
  }
}

/** Die offenen Befunde, die ihr Paket aufhalten; ein unbekanntes Wort als Schwere hält auch auf. */
export const holdingIn = ({ state }: RunState): Overview['findings'] => state.findings.filter(holding)

/** `kasse/04` baut auf `…/kasse-04`, so heißen die Branches der Factory. */
const builtOn = (branch: string, ticket: string): boolean =>
  branch === ticket || branch.replace(/^.*\//, '') === ticket.replace('/', '-')

/** Offene Befunde zu einem Branch: Er steht am Befund, oder sein Ticket gehört zum Paket des Befunds. */
export function findingsOn(branch: string, { state }: RunState): Finding[] {
  const packages = new Set(
    state.packages
      .filter(({ tickets }) => tickets?.some((one) => builtOn(branch, typeof one === 'string' ? one : one.id)))
      .map(({ id }) => id)
  )
  const named = (finding: Finding): boolean => {
    const own = asObject(finding)['branch']
    return typeof own === 'string' && (own === branch || own.endsWith(`/${branch}`))
  }
  return state.findings.filter((one) => named(one) || (!!one.package && packages.has(one.package)))
}
