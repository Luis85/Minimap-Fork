/** `schnitt`: ob ein Commit freigegeben werden darf. Er liest nur; der Commit muss nicht ausgecheckt sein. */
import { touchesCode } from '../lib/change-scope.mjs'
import { RULE_TESTS } from '../lib/check-push.mjs'
import { NEEDS, takeTurn } from '../lib/machine-queue.mjs'
import { Refusal } from '../leitstand/dateien.ts'
import { join } from 'node:path'
import { judge, runStep } from './ausfuehren.ts'
import { type Held, heldText, sortFindings } from './befunde-im-schnitt.ts'
import { ciOf, type CiFinding, type Finding, type Gh, repositoriesOf } from './ci.ts'
import { strayText } from './code-ohne-paket.ts'
import { type Git, GitProblem, short } from './git.ts'
import { readState, RUN_FILE, type RunState } from './laufdateien.ts'
import { packCheck } from './paket-im-schnitt.ts'
import { evidenceIn } from './tickets-im-schnitt.ts'
import { enteredIn, failed, freeCuts, freeIn, passed, soughtTickets, ticketsOf, unknown } from './urteil-im-schnitt.ts'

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
  /** Das einzige Repository, in dem die Prüfungen laufen, wenn der Aufruf eines nennt. */
  bench?: string | undefined
  now: number
}

const check = (name: string, { state, text }: Pick<CutCheck, 'state' | 'text'>): CutCheck => ({ name, state, text })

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
function ciFor({ git, gh, bench }: CutRequest, commit: string, base: string): CiFinding {
  const ci = ciOf(commit, bench ? [bench] : repositoriesOf(git), gh)
  const { state, text, onlyDocs } = ci
  const files = git.text('diff', '--name-only', '--no-renames', '-z', `${base}...${commit}`, '--').split('\0')
  if (state !== 'bestanden' || !onlyDocs || !touchesCode(files.filter(Boolean))) return ci
  return unknown(`${text}; der Lauf prüfte nur Dokumente, der Schnitt bringt aber Code`)
}

/** Welche Repositorys wegen `--ci` niemand gefragt hat: Dort könnte ein roter Lauf auf demselben Commit liegen. */
function unaskedCi({ git, bench }: CutRequest): CutCheck[] {
  const unasked = bench ? repositoriesOf(git).filter((one) => one !== bench) : []
  if (!unasked.length) return []
  const text = `laut Aufruf laufen die Prüfungen nur in ${bench}; nicht gelesen: ${unasked.join(', ')}`
  return [check('Prüfstand', { state: 'Hinweis', text })]
}

const FEW = RULE_TESTS.map((file) => file.replace(/^.*\/|\.test\.ts$/g, '')).join(', ')

function ranIn({ onlyDocs, isFull }: CiFinding): string {
  if (onlyDocs) return 'nur die, die Dokumente lesen'
  return isFull ? 'alle' : `nur ${FEW}`
}

/**
 * Ein grüner CI-Lauf fuhr Regeltests auf diesem Commit; ohne ihn laufen die von `check:push` hier, wenn genau er ausgecheckt
 * ist. Nur „CI grün“ fährt sie alle, darum steht dabei, welche es waren.
 */
async function ruleTests({ root, git }: CutRequest, commit: string, ci: CiFinding): Promise<Finding> {
  if (ci.state === 'bestanden') return passed(`im CI-Lauf dieses Commits gefahren: ${ranIn(ci)}`)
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

/** Was der Schnitt an Regeltests nicht belegt; der Entwurf fährt sie nicht, darum hält es nicht auf. */
function otherRuleTests(ci: CiFinding, ran: Finding): CutCheck[] {
  if (ran.state !== 'bestanden' || (ci.state === 'bestanden' && ci.isFull && !ci.onlyDocs)) return []
  const which = ci.state === 'bestanden' && ci.onlyDocs ? 'die keine Dokumente lesen' : `außer ${FEW}`
  return [
    check('Übrige Regeltests', {
      state: 'Hinweis',
      text: `nicht gefahren, ${which}; alle fährt erst „CI grün“ bei Code`
    })
  ]
}

function openVerdict(held: readonly Held[], hasPackages: boolean, unread: boolean): Finding {
  const text = heldText(held)
  if (held.length) return held.some(({ isOpen }) => isOpen) ? failed(text) : unknown(text)
  if (!hasPackages) return unknown('ohne Paket im Schnitt nicht zuzuordnen')
  // Der fehlende Teil könnte gerade der mit dem Befund sein.
  return unread
    ? unknown('keine gelesen, aber nicht jede Laufdatei ist ganz zu lesen')
    : passed('keine zu den Paketen im Schnitt')
}

/** Was an einem Paket außerhalb hängt, mit Kennungen: Ob es wirklich außerhalb liegt, sieht nur, wer die Befunde kennt. */
function heldNote(held: readonly Held[]): string {
  const idsOf = (from: readonly Held[]): string =>
    from.map(({ finding: { severity, id } }) => [severity, id].filter(Boolean).join(' ')).join(', ')
  const [open, unclear] = [held.filter(({ isOpen }) => isOpen), held.filter(({ isOpen }) => !isOpen)]
  return [
    open.length ? `${open.length} P0 oder P1 offen: ${idsOf(open)}` : '',
    unclear.length ? `${unclear.length} P0 oder P1 unklar: ${idsOf(unclear)}` : ''
  ]
    .filter(Boolean)
    .join('; ')
}

function judged({ root, git }: CutRequest, commit: string, base: string, run: RunState): CutCheck[] {
  const { packages, departments } = run.state
  const known = {
    planned: packages.flatMap(ticketsOf),
    tickets: packages.flatMap(soughtTickets),
    merges: new Set(packages.flatMap(enteredIn).flatMap((one) => git.commit(one) ?? [])),
    free: packages.flatMap(freeIn),
    cuts: packages.flatMap((pack) => freeCuts(git, commit, pack)),
    packages: packages.map(({ id }) => id)
  }
  const evidence = evidenceIn(root, git, { base, commit, known })
  const { holding, inMain, unconfirmed } = sortFindings(root, { git, commit, evidence }, run)
  const packs = packages.map((pack) => {
    const held = holding.filter(({ finding }) => finding.package === pack.id).map(({ finding }) => finding.id)
    const found = { held, all: run.examined.get(pack.id) ?? [] }
    return { id: pack.id, verdict: packCheck({ git, commit, evidence }, pack, found) }
  })
  const beyond = packs.filter(({ verdict }) => verdict.place === 'nicht im Schnitt')
  const outside = new Set(beyond.map(({ id }) => id))
  // Ein Befund ohne bekanntes Paket könnte jedes treffen, einer aus main steckt in jedem Schnitt.
  const counts = ({ finding, isEverywhere }: Held): boolean => isEverywhere || !outside.has(finding.package ?? '')
  const apart = beyond.map(({ id, verdict }) => {
    const notes = [heldNote(holding.filter(({ finding }) => finding.package === id)), verdict.text].filter(Boolean)
    return notes.length ? `${id} (${notes.join('; ')})` : id
  })
  const checks = packs.filter(({ id }) => !outside.has(id)).map(({ id, verdict }) => check(`Paket ${id}`, verdict))
  const isAny = packs.some(({ verdict }) => verdict.place === 'im Schnitt')
  const strays = evidence.withoutPackage()
  const dates = departments.flatMap(({ title, updated }) => (updated ? `${title} ${updated}` : []))
  return [
    ...(run.unread.length ? [check('Laufdateien', unknown(run.unread.join('; ')))] : []),
    check('Stand der Laufdateien', {
      state: 'Hinweis',
      text: `${run.source}; ${dates.join(', ') || 'ohne Zeitangabe'}`
    }),
    ...(checks.length ? checks : [check('Pakete', unknown('kein Paket der Laufdateien steckt in diesem Commit'))]),
    ...(run.overruled.length
      ? [check('Urteile widersprechen sich', { state: 'Hinweis', text: run.overruled.join('; ') })]
      : []),
    ...(strays.length ? [check('Code ohne Paket', unknown(strayText(strays)))] : []),
    // Wer hier steht, zählt nicht mit; ob das stimmt, sieht nur, wer die Pakete kennt.
    ...(apart.length ? [check('Nicht in diesem Commit', { state: 'Hinweis', text: apart.join(', ') })] : []),
    check('Offene P0 und P1', openVerdict(holding.filter(counts), isAny, run.unread.length > 0)),
    // Sie stecken in jedem Schnitt, gleich an welchem Paket sie hängen; darum stehen hier alle.
    ...(inMain.length
      ? [
          check('Schon in main', {
            state: 'Hinweis',
            text: `offen, hält nach Vereinbarung des Vorhabens nicht auf: ${inMain.join('; ')}`
          })
        ]
      : []),
    ...(unconfirmed.length
      ? [
          check('Behebung nicht vom Review bestätigt', {
            state: 'Hinweis',
            text: `erledigt, den Commit der Behebung nennt nur, wer sie gebaut hat; das Review trägt ihn am Befund ein: ${unconfirmed.join('; ')}`
          })
        ]
      : [])
  ]
}

function verdictChecks(request: CutRequest, commit: string, base: string): CutCheck[] {
  const { root, git, run, runFiles, now } = request
  const name = 'Urteile und Befunde'
  if (!runFiles) return [check(name, unknown('nur mit --laufdateien'))]
  try {
    return judged(request, commit, base, readState(root, git, now, run))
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
  const rules = await ruleTests(request, commit, ci)
  const checks = [
    mainCheck(git, commit, base, basis),
    ...movedChecks(git, commit, base),
    check('CI-Lauf', ci),
    ...unaskedCi(request),
    check('Regeltests', rules),
    ...otherRuleTests(ci, rules),
    ...runFileChecks(git, commit, base),
    ...verdictChecks(request, commit, base)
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
