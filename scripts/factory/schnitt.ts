/** `schnitt`: ob ein Commit freigegeben werden darf. Er liest nur; der Commit muss nicht ausgecheckt sein. */
import { touchesCode } from '../lib/change-scope.mjs'
import { RULE_TESTS } from '../lib/check-push.mjs'
import { NEEDS, takeTurn } from '../lib/machine-queue.mjs'
import { Refusal } from '../leitstand/dateien.ts'
import { join } from 'node:path'
import { judge, runStep } from './ausfuehren.ts'
import { ciOf, type CiFinding, type Finding, type Gh, repositoriesOf } from './ci.ts'
import { type Git, GitProblem, short } from './git.ts'
import { holdingIn, readState, RUN_FILE, type RunState } from './laufdateien.ts'
import { ticketsIn, type Trace } from './tickets-im-schnitt.ts'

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
function ciFor({ git, gh }: CutRequest, commit: string, base: string): CiFinding {
  const ci = ciOf(commit, repositoriesOf(git), gh)
  const { state, text, onlyDocs } = ci
  const files = git.text('diff', '--name-only', '--no-renames', '-z', `${base}...${commit}`, '--').split('\0')
  if (state !== 'bestanden' || !onlyDocs || !touchesCode(files.filter(Boolean))) return ci
  return unknown(`${text}; der Lauf prüfte nur Dokumente, der Schnitt bringt aber Code`)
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

type Pack = RunState['state']['packages'][number]
const FULL = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

/** Jeder Commit, den die Laufdateien zu einem Paket nennen. */
const commitsOf = ({ commit, review, release, delivered, tickets }: Pack): string[] => [
  ...[commit, review?.commit, release?.commit, delivered].flatMap((one) => one ?? []),
  ...(tickets ?? []).flatMap((one) => (typeof one === 'string' ? [] : one.merges))
]

/**
 * Welche Commits eines Pakets im Schnitt stecken; `undefined`, wenn Git einen davon nicht kennt. Auch Urteil und Freigabe nennen einen:
 * Ist nur der geprüfte Stand darin und der letzte Merge nicht, steckt das Paket in altem Stand im Schnitt.
 */
function mergesIn(git: Git, commit: string, pack: Pack): { all: boolean; some: boolean } | undefined {
  const known = commitsOf(pack).map((one) => git.commit(one))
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

/** Ob ein Paket im Schnitt steckt, soweit es sich belegen lässt, und was dann dafür oder dagegen spricht. */
interface Placed extends Finding {
  place: 'im Schnitt' | 'nicht im Schnitt' | 'unbekannt'
}
const unplaced = (text: string): Placed => ({ place: 'unbekannt', ...unknown(text) })

/** Warum sich nicht glauben lässt, dass das Paket außerhalb des Schnitts liegt; ohne Zweifel `undefined`. */
function doubtOf({ commit, tickets }: Pack, having: (which: Trace) => string, isHeld: boolean): string | undefined {
  const [unclear, beside, strange] = [having('unklar'), having('genannt'), having('kein Ticket')]
  if (unclear)
    return `ob ${unclear} im Schnitt steckt, ist nicht zu sehen: Mehrere Tickets kommen für die Nummer infrage`
  if (beside && isHeld) return `Commits im Schnitt nennen ${beside}; ob es damit gebaut ist, ist nicht zu sehen`
  if (commit) return undefined
  if (!tickets?.length) return 'ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen'
  return strange ? `kein Name eines Tickets: ${strange}` : undefined
}

/**
 * Die Laufdatei nennt keinen Commit des Pakets, der im Schnitt steckt. Das glaubt der Befehl nur, wenn auch Git nichts findet.
 * Wird ein Ticket nur nebenbei genannt, genügt ein Hinweis, außer an dem Paket hängt ein offener P0 oder P1 (`isHeld`).
 */
function byTickets(pack: Pack, traceOf: (name: string) => Trace, isHeld: boolean): Placed {
  const names = (pack.tickets ?? []).map((one) => (typeof one === 'string' ? one : one.id))
  const traces = names.map((name) => ({ name, trace: traceOf(name) }))
  const having = (which: Trace): string =>
    traces.flatMap(({ name, trace }) => (trace === which ? [name] : [])).join(', ')
  const inside = having('gebaut')
  if (inside) {
    const why = pack.commit ? 'sein Commit in der Laufdatei nicht' : 'die Laufdatei nennt keinen Commit des Pakets'
    return { place: 'im Schnitt', ...failed(`${inside} steckt im Schnitt, ${why}`) }
  }
  const doubt = doubtOf(pack, having, isHeld)
  if (doubt) return unplaced(doubt)
  const beside = having('genannt')
  return { place: 'nicht im Schnitt', ...passed(beside && `Commits im Schnitt nennen ${beside}`) }
}

function packCheck(git: Git, commit: string, pack: Pack, trace: () => Placed): Placed {
  const merged = mergesIn(git, commit, pack)
  if (!merged) return unplaced('Git kennt einen seiner Commits nicht. Erst git fetch')
  if (!merged.some) return trace()
  return { place: 'im Schnitt', ...(merged.all ? reviewOf(git, pack) : failed('steckt nur zum Teil im Schnitt')) }
}

function openVerdict(open: readonly string[], hasPackages: boolean, unread: boolean): Finding {
  if (open.length) return failed(open.join('; '))
  if (!hasPackages) return unknown('ohne Paket im Schnitt nicht zuzuordnen')
  // Der fehlende Teil könnte gerade der mit dem Befund sein.
  return unread
    ? unknown('keine gelesen, aber nicht jede Laufdatei ist ganz zu lesen')
    : passed('keine zu den Paketen im Schnitt')
}

function judged({ root, git }: CutRequest, commit: string, base: string, run: RunState): CutCheck[] {
  const { packages, departments } = run.state
  const traceOf = ticketsIn(root, git, base, commit)
  const holding = holdingIn(run)
  const packs = packages.map((pack) => {
    const isHeld = holding.some((one) => one.package === pack.id)
    return { id: pack.id, verdict: packCheck(git, commit, pack, () => byTickets(pack, traceOf, isHeld)) }
  })
  const beyond = packs.filter(({ verdict }) => verdict.place === 'nicht im Schnitt')
  const outside = new Set(beyond.map(({ id }) => id))
  // Ein Befund ohne bekanntes Paket könnte jedes treffen.
  const open = holding.filter((one) => !outside.has(one.package ?? ''))
  const apart = beyond.map(({ id, verdict }) => {
    const count = holding.filter((one) => one.package === id).length
    const notes = [count ? `${count} P0 oder P1 offen` : '', verdict.text].filter(Boolean)
    return notes.length ? `${id} (${notes.join('; ')})` : id
  })
  const said = open.map(({ id, severity, title }) => [severity, id, title].filter(Boolean).join(' '))
  const checks = packs.filter(({ id }) => !outside.has(id)).map(({ id, verdict }) => check(`Paket ${id}`, verdict))
  const isAny = packs.some(({ verdict }) => verdict.place === 'im Schnitt')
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
    check('Offene P0 und P1', openVerdict(said, isAny, run.unread.length > 0))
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
