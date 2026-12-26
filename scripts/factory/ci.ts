/**
 * Der CI-Lauf genau eines Commits, gelesen über die REST-Schnittstelle von GitHub (`gh api`). Grün ist nur das Tor der
 * Prüfungen auf diesem Commit; alles, was sich nicht nachsehen lässt, heißt „nicht geprüft“.
 */
import { spawnSync } from 'node:child_process'
import * as v from 'valibot'
import { parseJson } from '../leitstand/json.ts'
import type { Git } from './git.ts'

interface GhAnswer {
  /** `null`: `gh` ließ sich nicht starten. */
  status: number | null
  stdout: string
}
export type Gh = (args: string[]) => GhAnswer

export const ghAt =
  (root: string): Gh =>
  (args) => {
    const { status, stdout } = spawnSync('gh', args, {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 2 ** 26,
      timeout: 60_000,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore']
    })
    return { status, stdout: stdout ?? '' }
  }

export interface Finding {
  state: 'bestanden' | 'nicht bestanden' | 'nicht geprüft'
  text: string
}

/** `onlyDocs`: Der Lauf hat am Code nichts geprüft. `isFull`: Sein Tor war „CI grün“, nicht das des Entwurfs. */
export interface CiFinding extends Finding {
  onlyDocs?: boolean
  isFull?: boolean
}

/** Der Workflow, dessen Tor zählt, und seine beiden Namen (.github/workflows/checks.yml). */
const WORKFLOW = '.github/workflows/checks.yml'
const READY = 'CI grün'
const DRAFT = 'Entwurf grün'
/** Das erste Tor; ändert der Pull Request gegenüber seiner Basis nur Dokumente, entfällt es und mit ihm jede Prüfung am Code. */
const CODE = 'Schnellprüfung'

const word = v.nullish(v.string())
const runsSchema = v.object({
  workflow_runs: v.array(
    v.object({
      id: v.number(),
      path: v.string(),
      head_sha: v.string(),
      status: word,
      conclusion: word,
      created_at: v.string()
    })
  )
})
const jobsSchema = v.object({
  total_count: v.nullish(v.number()),
  jobs: v.array(v.object({ name: v.string(), status: word, conclusion: word }))
})
type CiRun = v.InferOutput<typeof runsSchema>['workflow_runs'][number]
type Job = v.InferOutput<typeof jobsSchema>['jobs'][number]

/** Mit `ssh.github.com` und Port erreicht man GitHub, wo Port 22 gesperrt ist; der Rechnername kennt keine Großschreibung. */
const GITHUB =
  /^(?:(?:https?|ssh):\/\/(?:[^/@]+@)?(?:(?:ssh|www)\.)?github\.com(?::\d+)?\/+|(?:[^/@:]+@)?(?:ssh\.)?github\.com:\/*)([\w.-]+\/[\w.-]+?)(?:\.git)?\/*$/i

/** `acme/kasse` aus einer Adresse auf GitHub, gleich über welchen Zugang; sonst `undefined`. */
const githubName = (url: string): string | undefined => GITHUB.exec(url)?.[1]

/** Die GitHub-Repositorys unter den Remotes: Der Prüfstand liegt oft im Fork, nicht unter `origin`. */
export const repositoriesOf = (git: Git): string[] => [
  ...new Set(
    git.lines('remote').flatMap((name) => githubName(git.run(['remote', 'get-url', name]).stdout.trim()) ?? [])
  )
]

function ask<T>(gh: Gh, path: string, schema: v.GenericSchema<unknown, T>): T | undefined {
  const { status, stdout } = gh(['api', '--method', 'GET', path])
  if (status !== 0) return undefined
  const json = parseJson(stdout)
  const read = json.problem === undefined ? v.safeParse(schema, json.value) : undefined
  return read?.success ? read.output : undefined
}

const skippedIn = (jobs: readonly Job[]): string =>
  jobs
    .filter(({ conclusion }) => conclusion === 'skipped')
    .map(({ name }) => name)
    .join(', ')

/** Beratende Jobs, die das Tor nicht zählt: Es ist grün, obwohl sie rot sind oder noch laufen. */
function besideGate(jobs: readonly Job[]): string {
  const named = (which: (job: Job) => boolean): string =>
    jobs
      .filter(which)
      .map(({ name }) => name)
      .join(', ')
  const red = named(({ conclusion }) => !!conclusion && !['success', 'skipped', 'neutral'].includes(conclusion))
  const running = named(({ status }) => status !== 'completed')
  return `${red ? `; rot, ohne das Tor aufzuhalten: ${red}` : ''}${running ? `; läuft noch: ${running}` : ''}`
}

/**
 * `gate` und `ended`: welches Tor es war und womit es endete; beide fehlen, solange es kein Ergebnis gibt. `isUnread`: Seine Jobs
 * waren nicht oder nicht alle zu lesen.
 */
interface Verdict extends CiFinding {
  isUnread?: boolean
  gate?: string
  ended?: string | undefined
}

/** Das Urteil über das Tor eines Laufs; übersprungen, abgebrochen oder unbekannt ist nicht grün. */
function gateOf(jobs: readonly Job[], where: string, isDone: boolean): Verdict {
  const gate = jobs.find(({ name }) => name === READY || name === DRAFT)
  if (!gate || gate.status !== 'completed') {
    return isDone
      ? { state: 'nicht geprüft', text: `${where} hat kein Tor „${READY}“ oder „${DRAFT}“` }
      : { state: 'nicht geprüft', text: `${where} läuft noch` }
  }
  if (gate.conclusion !== 'success')
    return {
      ...{ gate: gate.name, ended: gate.conclusion ?? undefined },
      state: 'nicht bestanden',
      text: `${where}: „${gate.name}“ endete mit ${gate.conclusion ?? 'keinem Ergebnis'}`
    }
  const skipped = skippedIn(jobs)
  const draft = gate.name === DRAFT ? '; gibt keinen Merge frei, dafür braucht es „CI grün“' : ''
  return {
    ...{ gate: gate.name, ended: gate.conclusion },
    isFull: gate.name === READY,
    onlyDocs: jobs.some(({ name, conclusion }) => name === CODE && conclusion === 'skipped'),
    state: 'bestanden',
    text: `${where}: „${gate.name}“${draft}${skipped ? `; nicht gefahren: ${skipped}` : ''}${besideGate(jobs)}`
  }
}

type FoundRun = CiRun & { repository: string }

/** Die Läufe der Prüfungen auf genau diesem Commit, der jüngste zuerst; `silent` sind die Repositorys ohne Antwort. */
function runsOn(commit: string, repositories: readonly string[], gh: Gh): { runs: FoundRun[]; silent: string[] } {
  const silent: string[] = []
  const runs: FoundRun[] = []
  for (const repository of repositories) {
    const answer = ask(gh, `repos/${repository}/actions/runs?head_sha=${commit}&per_page=100`, runsSchema)
    if (!answer) silent.push(repository)
    // Der Hash zählt noch einmal hier: Ein Lauf auf einem anderen Commit sagt über diesen nichts.
    const own = answer?.workflow_runs.filter((run) => run.head_sha === commit && run.path.split('@')[0] === WORKFLOW)
    runs.push(...(own ?? []).map((run) => ({ ...run, repository })))
  }
  return { runs: runs.toSorted((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id), silent }
}

/** Der Ausweg, wenn eines nicht antwortet; nennt ihn schon jemand, ist es allein dieses. */
const elsewhere = (repositories: readonly string[]): string =>
  repositories.length > 1
    ? `; laufen die Prüfungen nur in einem davon, nenne es mit --ci <besitzer/name>: ${repositories.join(', ')}`
    : ''

/**
 * Das Urteil der CI über `commit` aus den Repositorys `repositories`; der jüngste Lauf zählt. Ist er ein grüner Entwurf, zählt
 * dazu der jüngste volle Lauf davor: Der Entwurf fuhr nur einen Teil und deckte sonst dessen Rot zu.
 */
export function ciOf(commit: string, repositories: readonly string[], gh: Gh): CiFinding {
  if (!repositories.length) return { state: 'nicht geprüft', text: 'kein Remote auf GitHub' }
  const { runs, silent } = runsOn(commit, repositories, gh)
  // Der jüngste Lauf könnte dort liegen, wo niemand antwortet.
  if (silent.length)
    return {
      state: 'nicht geprüft',
      text: `kein Zugriff über gh auf ${silent.join(', ')} (angemeldet? Netz?)${elsewhere(repositories)}`
    }
  const [newest, ...older] = runs.map((run) => ({ conclusion: run.conclusion, look: () => verdictOf(run, gh) }))
  if (!newest)
    return {
      state: 'nicht bestanden',
      text: `kein Lauf der Prüfungen auf genau diesem Commit in ${repositories.join(', ')}`
    }
  const verdict = newest.look()
  const isDraft = verdict.state === 'bestanden' && verdict.gate === DRAFT
  return (isDraft && lastFull(older)) || verdict
}

/**
 * Das jüngste Ergebnis von „CI grün“. Lässt sich davor ein Lauf nicht nachsehen oder läuft er noch, gilt er selbst als Antwort:
 * Er könnte der rote volle sein. Ein abgebrochener zählt nur nicht, wenn seine Jobs zeigen, dass kein Tor fertig wurde.
 */
function lastFull(
  runs: readonly { conclusion?: string | null | undefined; look: () => Verdict }[]
): Verdict | undefined {
  for (const { conclusion, look } of runs) {
    const verdict = look()
    if (verdict.state === 'nicht geprüft') {
      if (conclusion === 'cancelled' && !verdict.isUnread) continue
      return verdict
    }
    if (verdict.gate === READY && ['success', 'failure'].includes(verdict.ended ?? '')) return verdict
  }
  return undefined
}

function verdictOf(run: FoundRun, gh: Gh): Verdict {
  const where = `Lauf ${run.id} in ${run.repository}`
  const jobs = ask(gh, `repos/${run.repository}/actions/runs/${run.id}/jobs?per_page=100`, jobsSchema)
  if (!jobs) return { state: 'nicht geprüft', isUnread: true, text: `${where}: seine Jobs lassen sich nicht lesen` }
  // Unter den fehlenden könnte das Tor sein, oder der Job, an dem ein reiner Dokumentenlauf zu erkennen ist.
  if ((jobs.total_count ?? 0) > jobs.jobs.length)
    return { state: 'nicht geprüft', isUnread: true, text: `${where}: nicht alle seine Jobs lassen sich lesen` }
  return gateOf(jobs.jobs, where, run.status === 'completed')
}
