/** `liefern`: prüft einen Branch vor der Übergabe und schreibt den Lieferzettel. */
import { NEEDS, isSmallMachine, takeTurn } from '../lib/machine-queue.mjs'
import { Refusal } from '../leitstand/dateien.ts'
import { type Weakenings, weakenings } from './aenderungen.ts'
import { type Check, judge, runStep } from './ausfuehren.ts'
import { type Contained, containedBranches } from './fremde-branches.ts'
import { type Git, short } from './git.ts'
import { findingsOn, readState } from './laufdateien.ts'
import { plan } from './pruefungen.ts'

interface OpenFinding {
  id: string
  severity: string
  title: string
}

interface Delivery {
  /** `abgebrochen`: nichts ist rot, aber eine Prüfung kam nicht zum Ende. */
  result: 'grün' | 'rot' | 'abgebrochen'
  branch: string
  commit: string
  base: { ref: string; commit: string }
  at: string
  /** Was die Übergabe schon vor den Prüfungen ausschließt oder sie danach entwertet. */
  problems: string[]
  checks: Check[]
  tests: Weakenings
  contains: (Contained & { findings?: OpenFinding[] })[]
  /** Woher die offenen Befunde stammen, oder warum sie fehlen. */
  findings: string
  /** Der Befehl zum Pushen, nur bei Grün; ausführen muss ihn, wer das Recht dazu hat. */
  push?: string
}

interface DeliveryRequest {
  root: string
  git: Git
  branch: string
  basis: string
  run?: string | undefined
  npmCli: string
  now: number
  tell: (line: string) => void
}

const MOST_FILES = 10

/** Was gerade gilt: Der Branch ist ausgecheckt, seine Spitze unverändert und nichts liegt daneben. */
function treeProblems(git: Git, branch: string, commit: string): string[] {
  const head = git.commit('HEAD')
  if (git.commit(`refs/heads/${branch}`) !== commit)
    return [`„${branch}“ hat inzwischen einen anderen Commit. Noch einmal prüfen.`]
  if (head !== commit)
    return [`Hier ist nicht die Spitze von „${branch}“ ausgecheckt. Geprüft wird nur, was im Ordner liegt.`]
  const dirty = git.text('status', '--porcelain', '-z', '--untracked-files=all').split('\0').filter(Boolean)
  if (!dirty.length) return []
  const more = dirty.length > MOST_FILES ? ` und ${dirty.length - MOST_FILES} weitere` : ''
  return [`Der Arbeitsbaum ist nicht sauber: ${dirty.slice(0, MOST_FILES).join(', ')}${more}. Erst committen.`]
}

function branchProblems(git: Git, commit: string, base: string, ref: string): string[] {
  const contained = git.contains(commit, base)
  const fresh = Number(git.text('rev-list', '--count', `${base}..${commit}`))
  return [
    ...(contained ? [] : [`Die Basis ${ref} (${short(base)}) ist nicht enthalten. Erst hineinmergen.`]),
    ...(fresh ? [] : [`Gegenüber ${ref} gibt es nichts Neues.`])
  ]
}

async function runChecks(request: DeliveryRequest, base: string, commit: string): Promise<Check[]> {
  const { root, git, npmCli, tell } = request
  const files = git.text('diff', '--name-only', '--no-renames', '-z', base, commit, '--').split('\0').filter(Boolean)
  const small = isSmallMachine()
  // Derselbe Bedarf wie `check:push -- --voll`: vue-tsc und fallow, aber eines nach dem anderen.
  const done = await takeTurn('factory -- liefern', { need: NEEDS['check:push --voll'] })
  if (small) process.env['MINIMAP_TEST_WORKERS'] ??= '1'
  try {
    const checks: Check[] = []
    for (const step of await plan({ root, git, base, files, npmCli, small })) {
      const { name, skip, toolError } = step
      const start = performance.now()
      const outcome = skip ?? judge(await runStep(root, step), toolError)
      const check = { name, ...outcome, ...(!skip && { seconds: Math.round((performance.now() - start) / 100) / 10 }) }
      checks.push(check)
      tell(checkLine(check))
    }
    return checks
  } finally {
    done()
  }
}

/** Die enthaltenen fremden Branches, mit ihren offenen Befunden, wenn die Laufdateien zu lesen sind. */
function contained(request: DeliveryRequest, base: string, commit: string): Pick<Delivery, 'contains' | 'findings'> {
  const { root, git, branch, run, now } = request
  const contains = containedBranches(git, base, commit, branch)
  try {
    const state = readState(root, git, now, run)
    const unread = state.unread.length ? `, unvollständig: ${state.unread.join('; ')}` : ''
    return {
      contains: contains.map((one) => ({
        ...one,
        findings: findingsOn(one.branch, state).map(({ id, severity, title }) => ({
          id,
          severity: severity ?? '',
          title: title ?? ''
        }))
      })),
      findings: `${state.source}${unread}`
    }
  } catch (error) {
    if (!(error instanceof Refusal)) throw error
    return { contains, findings: `nicht geprüft: ${error.message}` }
  }
}

/** Für POSIX-Shells: In einfachen Anführungszeichen gilt kein Zeichen als Befehl. */
const quoted = (text: string): string =>
  /^[\w./:@+-]+$/.test(text) ? text : `'${text.replaceAll("'", String.raw`'\''`)}'`

/** So heißt das Ziel-Repository bei einem Vorhaben im Fork; es wird nur gelesen. */
const TARGET = 'ziel'

/**
 * Der Ort hinter einer Adresse: Besitzer und Name ohne den Rechner. Den kann man auf viele Arten schreiben, auch als Kürzel aus
 * der SSH-Konfiguration; lieber fehlt ein gleichnamiges Repository anderswo, als dass das Ziel unerkannt bleibt.
 */
const placeOf = (address: string): string =>
  address
    .toLowerCase()
    .replace(/(?:\.git)?[/\\]*$/u, '')
    .split(/[/\\:]+/u)
    .slice(-2)
    .join('/')

/** Jede Adresse, zu der ein Remote führt, zum Pushen und zum Holen; statt eines Namens kann in der Einstellung eine Adresse stehen. */
function placesOf(git: Git, remote: string): string[] {
  const urls = [['--push'], []].flatMap((how) =>
    git
      .run(['remote', 'get-url', ...how, '--all', remote])
      .stdout.split('\n')
      .filter(Boolean)
  )
  const resolved = git.run(['ls-remote', '--get-url', '--', remote]).stdout.trim()
  return [remote, resolved, ...urls].filter(Boolean).map(placeOf)
}

/**
 * Wohin Git diesen Branch pusht, in dessen eigener Reihenfolge, aber nie ins Ziel-Repository. Das Remote des Branches zählt nur,
 * wenn er dort unter seinem Namen liegt: Ein Branch von `ziel/main` nennt sonst, woher er kam.
 */
function pushRemote(git: Git, branch: string): string | undefined {
  const setting = (key: string): string => git.run(['config', '--get', key]).stdout.trim()
  const remotes = git.lines('remote')
  const target = remotes.includes(TARGET) ? placesOf(git, TARGET) : []
  const isAllowed = (remote: string): boolean =>
    remote !== TARGET && !placesOf(git, remote).some((place) => target.includes(place))
  const isOwn = setting(`branch.${branch}.merge`) === `refs/heads/${branch}`
  const named = [
    setting(`branch.${branch}.pushRemote`),
    setting('remote.pushDefault'),
    isOwn ? setting(`branch.${branch}.remote`) : ''
  ].find(Boolean)
  if (named) return isAllowed(named) ? named : undefined
  const [only, ...more] = remotes.filter(isAllowed)
  return more.length ? undefined : only
}

function pushCommand(git: Git, branch: string, commit: string): string {
  const remote = pushRemote(git, branch)
  return `git push ${remote ? quoted(remote) : '<remote>'} ${quoted(`${commit}:refs/heads/${branch}`)}`
}

function resultOf(problems: readonly string[], checks: readonly Check[]): Delivery['result'] {
  if (problems.length || checks.some(({ state }) => state === 'rot')) return 'rot'
  return checks.some(({ state }) => state === 'abgebrochen') ? 'abgebrochen' : 'grün'
}

/** Commit und Basis des Auftrags; eine Angabe, die Git nicht kennt, ist eine `Refusal`. */
function commitsOf({ git, branch, basis }: DeliveryRequest): { commit: string; base: string } {
  // `rev-parse` nähme auch `<branch>~1`; hier zählt nur der Name selbst.
  const isBranch = git.run(['show-ref', '--verify', '--quiet', `refs/heads/${branch}`]).status === 0
  const commit = isBranch ? git.commit(`refs/heads/${branch}`) : undefined
  if (!commit) throw new Refusal(`Den Branch „${branch}“ gibt es hier nicht.`)
  const base = git.commit(basis)
  if (!base) throw new Refusal(`Die Basis „${basis}“ kennt Git hier nicht. Erst git fetch, dann noch einmal.`)
  return { commit, base }
}

export async function deliver(request: DeliveryRequest): Promise<Delivery> {
  const { git, branch, basis, now } = request
  const { commit, base } = commitsOf(request)
  const before = [...treeProblems(git, branch, commit), ...branchProblems(git, commit, base, basis)]
  // Prüfungen auf einem anderen Stand sagten nichts über diesen Commit.
  const checks = before.length ? [] : await runChecks(request, base, commit)
  const problems = before.length ? before : treeProblems(git, branch, commit)
  const comparable = git.contains(commit, base)
  const result = resultOf(problems, checks)
  return {
    result,
    branch,
    commit,
    base: { ref: basis, commit: base },
    at: new Date(now).toISOString(),
    problems,
    checks,
    tests: comparable ? weakenings(git, base, commit) : { expects: [], skips: [], exceptions: [] },
    ...contained(request, base, commit),
    ...(result === 'grün' && { push: pushCommand(git, branch, commit) })
  }
}

function checkLine({ name, state, seconds, why }: Check): string {
  const time = seconds === undefined ? '' : ` (${String(seconds).replace('.', ',')} s)`
  return `${name}: ${state}${time}${why ? `, ${why}` : ''}`
}

const placed = ({ file, line, text }: { file: string; line: number; text: string }): string =>
  `  ${file}:${line}  ${text}`

function section(title: string, lines: readonly string[]): string[] {
  return ['', `${title}: ${lines.length || 'keine'}`, ...lines]
}

const containedLine = ({ branch, commit, missing, findings = [] }: Delivery['contains'][number]): string[] => [
  `  ${branch}${missing ? `, alter Stand ${short(commit)}: dort gibt es ${missing} neuere Commits` : ''}`,
  ...findings.map(({ id, severity, title }) => `    offen: ${[severity, id, title].filter(Boolean).join(' · ')}`)
]

/** Der Lieferzettel als Text. */
export function deliveryText(delivery: Delivery): string {
  const { result, branch, commit, base, problems, checks, tests, contains, findings, push } = delivery
  const left = checks.filter(({ state }) => state === 'ausgelassen').map(({ name }) => name)
  const moved = tests.expects.filter((one) => one.moved).length
  return [
    `${result.toUpperCase()}${left.length ? `, ausgelassen: ${left.join(', ')}` : ''}`,
    `Branch ${branch}, Commit ${commit}, Basis ${base.ref} (${base.commit})`,
    ...problems.map((one) => `Problem: ${one}`),
    ...section(
      'Prüfungen',
      checks.map((one) => `  ${checkLine(one)}`)
    ),
    ...checks.flatMap(({ name, failed = [], output }) => [
      ...(failed.length ? ['', `Rot in ${name}:`, ...failed.map((one) => `  ${one}`)] : []),
      ...(output ? ['', `Ende der Ausgabe von ${name}:`, output] : [])
    ]),
    ...section(
      `Entfernte oder geänderte Zusicherungen${moved ? ` (davon ${moved} an anderer Stelle derselben Datei wieder da)` : ''}`,
      tests.expects.map(
        (one) => `${placed(one)}${one.now ? `\n    neu: ${one.now}` : ''}${one.moved ? '  [verschoben]' : ''}`
      )
    ),
    ...section('Neue skip, only, todo', tests.skips.map(placed)),
    ...section('Neue Ausnahmen und Abschaltungen von Regeln', tests.exceptions.map(placed)),
    ...section('Enthaltene offene Branches', contains.flatMap(containedLine)),
    `Befunde aus: ${findings}`,
    ...(push ? ['', `Pushen, wenn du das Recht dazu hast: ${push}`] : [])
  ].join('\n')
}
