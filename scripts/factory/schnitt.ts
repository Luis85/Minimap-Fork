/** `schnitt`: ob ein Commit freigegeben werden darf. Er liest nur; der Commit muss nicht ausgecheckt sein. */
import { touchesCode } from '../lib/change-scope.mjs'
import { RULE_TESTS } from '../lib/check-push.mjs'
import { NEEDS, takeTurn } from '../lib/machine-queue.mjs'
import { Refusal } from '../leitstand/dateien.ts'
import { join } from 'node:path'
import { judge, runStep } from './ausfuehren.ts'
import { ciOf, type Finding, type Gh, repositoriesOf } from './ci.ts'
import { type Git, GitProblem, short } from './git.ts'
import { holdingIn, readState, RUN_FILE, type RunState } from './laufdateien.ts'

interface CutCheck {
  name: string
  /** Ein Hinweis hält nicht auf, muss aber gelesen werden. */
  state: Finding['state'] | 'Hinweis'
  text: string
}

interface Cut {
  /** `unvollständig`: nichts ist durchgefallen, aber etwas wurde nicht geprüft. Das ist kein Ja. */
  result: 'bestanden' | 'nicht bestanden' | 'unvollständig'
  commit: string
  base: { ref: string; commit: string }
  at: string
  checks: CutCheck[]
}

interface CutRequest {
  root: string
  git: Git
  gh: Gh
  commit: string
  basis: string
  /** Auch Urteile und Befunde prüfen; `run` nennt eine andere `lauf.json`. */
  runFiles: boolean
  run?: string | undefined
  now: number
}

const check = (name: string, { state, text }: Pick<CutCheck, 'state' | 'text'>): CutCheck => ({ name, state, text })
const passed = (text: string): Finding => ({ state: 'bestanden', text })
const failed = (text: string): Finding => ({ state: 'nicht bestanden', text })
const unknown = (text: string): Finding => ({ state: 'nicht geprüft', text })

/** Die Merge-Probe ohne Arbeitsbaum: die Dateien mit Konflikt, leer ohne einen. */
function conflicts(git: Git, commit: string, main: string): string[] {
  const { status, stdout } = git.run(['merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', commit, main])
  if (status !== 0 && status !== 1) throw new GitProblem('Git kann die Merge-Probe nicht fahren.')
  // Vor den Dateien steht der Baum.
  return status === 0 ? [] : [...new Set(stdout.split('\0').slice(1).filter(Boolean))]
}

const probeText = (files: readonly string[]): string =>
  files.length ? `Konflikt in ${files.join(', ')}` : 'ohne Konflikt'

/** Ob `base` zu einem Haupt-Branch gehört: Jeder andere Branch steckte im Schnitt, ohne dass `main` darin wäre. */
const isOnMain = (git: Git, base: string): boolean =>
  git.lines('for-each-ref', '--format=%(refname)', `--contains=${base}`, 'refs/heads/main', 'refs/remotes/*/main')
    .length > 0

function mainCheck(git: Git, commit: string, base: string, ref: string): CutCheck {
  if (!isOnMain(git, base))
    return check('main enthalten', unknown(`${ref} (${short(base)}) ist kein Stand von main, nenne als --basis einen`))
  if (git.contains(commit, base)) return check('main enthalten', passed(`${ref} (${short(base)}) ist enthalten`))
  const count = git.text('rev-list', '--count', `${commit}..${base}`).trim()
  const probe = probeText(conflicts(git, commit, base))
  return check(
    'main enthalten',
    failed(`es fehlen ${count} Commits von ${ref} (${short(base)}); Merge-Probe: ${probe}`)
  )
}

/** Lief `main` nach dem Schnitt weiter, bleibt er gültig, außer die neuen Commits kollidieren. */
function movedChecks(git: Git, commit: string, base: string): CutCheck[] {
  if (!git.contains(commit, base)) return []
  const refs = git.lines(
    'for-each-ref',
    '--format=%(refname:short)',
    `--contains=${base}`,
    `--no-merged=${commit}`,
    'refs/remotes/*/main'
  )
  return refs.map((ref) => {
    const files = conflicts(git, commit, ref)
    const count = git.text('rev-list', '--count', `${commit}..${ref}`).trim()
    const text = `${ref} ist seither ${count} Commits weiter: ${probeText(files)}`
    return check('Merge-Probe', files.length ? failed(text) : { state: 'Hinweis', text })
  })
}

function runFileChecks(git: Git, commit: string, base: string): CutCheck[] {
  const inTree = git
    .text('ls-tree', '-r', '-z', '--name-only', '--full-tree', commit, '--', '.scratch')
    .split('\0')
    .filter((file) => RUN_FILE.test(file))
  if (inTree.length) return [check('Keine Laufdatei', failed(`im Baum: ${inTree.join(', ')}`))]
  const before = git.lines(
    'log',
    '--full-history',
    '--format=%H',
    `${base}..${commit}`,
    '--',
    ':(glob).scratch/*/factory/**'
  )
  return [
    check('Keine Laufdatei', passed('keine im Baum')),
    ...(before.length
      ? [
          check('Laufdatei in der Geschichte', {
            state: 'Hinweis',
            text: `${before.length} Commits, zuletzt ${before.slice(0, 3).map(short).join(', ')}; ob sie so übertragen werden darf, entscheidet der Nutzer`
          })
        ]
      : [])
  ]
}

/** Der CI-Lauf für diesen Schnitt: Prüfte er nur Dokumente, der Schnitt bringt aber Code, sagt sein Grün nichts darüber. */
function ciFor({ git, gh }: CutRequest, commit: string, base: string): Finding {
  const { state, text, onlyDocs } = ciOf(commit, repositoriesOf(git), gh)
  const files = git.text('diff', '--name-only', '--no-renames', '-z', `${base}...${commit}`, '--').split('\0')
  if (state !== 'bestanden' || !onlyDocs || !touchesCode(files.filter(Boolean))) return { state, text }
  return unknown(`${text}; der Lauf prüfte nur Dokumente, der Schnitt bringt aber Code`)
}

/** Ein grüner CI-Lauf fuhr die Regeltests auf diesem Commit; ohne ihn laufen sie hier, wenn genau er ausgecheckt ist. */
async function ruleTests({ root, git }: CutRequest, commit: string, ci: Finding): Promise<Finding> {
  if (ci.state === 'bestanden') return passed('im CI-Lauf dieses Commits gefahren')
  const isHere = git.commit('HEAD') === commit && !git.text('status', '--porcelain').trim()
  if (!isHere) return unknown('ohne grünen CI-Lauf nur, wenn genau dieser Commit sauber ausgecheckt ist')
  const done = await takeTurn('factory -- schnitt', { need: NEEDS['check:push'] })
  try {
    const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs')
    const ending = await runStep(root, {
      file: process.execPath,
      args: [vitest, 'run', '--project', 'lint', ...RULE_TESTS]
    })
    const { state, why, failed: red = [], output = '' } = judge(ending)
    if (state === 'bestanden') return passed('hier gefahren')
    return state === 'rot' ? failed(red.join('; ') || output) : unknown(`abgebrochen: ${why ?? ''}`)
  } finally {
    done()
  }
}

type Pack = RunState['state']['packages'][number]
const FULL = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

/**
 * Welche Commits eines Pakets im Schnitt stecken; `undefined`, wenn Git einen davon nicht kennt. Auch das Urteil nennt einen:
 * Ist nur der geprüfte Stand darin und der letzte Merge nicht, steckt das Paket in altem Stand im Schnitt.
 */
function mergesIn(git: Git, commit: string, pack: Pack): { all: boolean; some: boolean } | undefined {
  const named = [
    pack.commit ?? [],
    pack.review?.commit ?? [],
    ...(pack.tickets ?? []).map((one) => (typeof one === 'string' ? [] : one.merges))
  ].flat()
  const known = named.map((one) => git.commit(one))
  if (known.includes(undefined)) return undefined
  const inside = known.map((one) => one !== undefined && git.contains(commit, one))
  return { all: !!pack.commit && inside.every(Boolean), some: inside.some(Boolean) }
}

/** Ob das Urteil des Reviews genau den letzten Merge des Pakets meint. */
function reviewOf(git: Git, { review, commit }: Pack): Finding {
  if (!review?.verdict) return failed('ohne Urteil des Reviews')
  if (review.verdict !== 'frei') return failed('das Review hält es')
  if (!FULL.test(review.commit)) return failed(`„frei“ ohne vollen Hash (${review.commit})`)
  const last = git.commit(commit ?? '') ?? ''
  if (review.commit === last) return passed(`frei für ${short(last)}`)
  return failed(`„frei“ gilt ${short(review.commit)}, der letzte Merge ist ${short(last)}`)
}

/** Das Urteil über ein Paket im Schnitt; `undefined`, wenn nichts davon darin steckt. */
function packCheck(git: Git, commit: string, pack: Pack): CutCheck | undefined {
  const name = `Paket ${pack.id}`
  const merged = mergesIn(git, commit, pack)
  if (!merged) return check(name, unknown('Git kennt einen seiner Commits nicht. Erst git fetch'))
  if (!merged.some) return undefined
  return check(name, merged.all ? reviewOf(git, pack) : failed('steckt nur zum Teil im Schnitt'))
}

function openVerdict(open: readonly string[], hasPackages: boolean): Finding {
  if (open.length) return failed(open.join('; '))
  return hasPackages ? passed('keine zu den Paketen im Schnitt') : unknown('ohne Paket im Schnitt nicht zuzuordnen')
}

function judged(git: Git, commit: string, run: RunState): CutCheck[] {
  const { packages, departments } = run.state
  const packs = packages.map((pack) => ({ id: pack.id, verdict: packCheck(git, commit, pack) }))
  const outside = new Set(packs.filter(({ verdict }) => !verdict).map(({ id }) => id))
  // Ein Befund ohne bekanntes Paket könnte jedes treffen.
  const holding = holdingIn(run)
  const open = holding.filter((one) => !outside.has(one.package ?? ''))
  const apart = [...outside].map((id) => {
    const count = holding.filter((one) => one.package === id).length
    return count ? `${id} (${count} P0 oder P1 offen)` : id
  })
  const said = open.map(({ id, severity, title }) => [severity, id, title].filter(Boolean).join(' '))
  const checks = packs.flatMap(({ verdict }) => verdict ?? [])
  const dates = departments.flatMap(({ title, updated }) => (updated ? `${title} ${updated}` : []))
  return [
    ...(run.unread.length ? [check('Laufdateien', unknown(run.unread.join('; ')))] : []),
    check('Stand der Laufdateien', {
      state: 'Hinweis',
      text: `${run.source}; ${dates.join(', ') || 'ohne Zeitangabe'}`
    }),
    ...(checks.length ? checks : [check('Pakete', unknown('kein Paket der Laufdateien steckt in diesem Commit'))]),
    // Wer hier steht, zählt nicht mit; ob das stimmt, sieht nur, wer die Pakete kennt.
    ...(apart.length ? [check('Nicht in diesem Commit', { state: 'Hinweis', text: apart.join(', ') })] : []),
    check('Offene P0 und P1', openVerdict(said, checks.length > 0))
  ]
}

function verdictChecks(request: CutRequest, commit: string): CutCheck[] {
  const { root, git, run, runFiles, now } = request
  const name = 'Urteile und Befunde'
  if (!runFiles) return [check(name, unknown('nur mit --laufdateien'))]
  try {
    return judged(git, commit, readState(root, git, now, run))
  } catch (error) {
    if (!(error instanceof Refusal)) throw error
    return [check(name, unknown(error.message))]
  }
}

function resultOf(checks: readonly CutCheck[]): Cut['result'] {
  if (checks.some(({ state }) => state === 'nicht bestanden')) return 'nicht bestanden'
  return checks.some(({ state }) => state === 'nicht geprüft') ? 'unvollständig' : 'bestanden'
}

export async function checkCut(request: CutRequest): Promise<Cut> {
  const { git, basis, now } = request
  const commit = git.commit(request.commit)
  if (!commit)
    throw new Refusal(`Den Commit „${request.commit}“ kennt Git hier nicht. Erst git fetch, dann noch einmal.`)
  const base = git.commit(basis)
  if (!base) throw new Refusal(`Die Basis „${basis}“ kennt Git hier nicht. Erst git fetch, dann noch einmal.`)
  const ci = ciFor(request, commit, base)
  const checks = [
    mainCheck(git, commit, base, basis),
    ...movedChecks(git, commit, base),
    check('CI-Lauf', ci),
    check('Regeltests', await ruleTests(request, commit, ci)),
    ...runFileChecks(git, commit, base),
    ...verdictChecks(request, commit)
  ]
  return {
    result: resultOf(checks),
    commit,
    base: { ref: basis, commit: base },
    at: new Date(now).toISOString(),
    checks
  }
}

export function cutText({ result, commit, base, checks }: Cut): string {
  return [
    `Schnitt ${commit}: ${result.toUpperCase()}`,
    `Basis ${base.ref} (${base.commit})`,
    '',
    ...checks.map(({ name, state, text }) => `${name}: ${state}, ${text}`)
  ].join('\n')
}
