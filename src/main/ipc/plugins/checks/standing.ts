/**
 * Die Fähigkeit `project-checks` (checks/06): Pull Requests fragen hier, wie es um die Checks des Projekts steht, statt
 * selbst Läufe zu lesen. Beendete Läufe kommen aus den aufbewahrten Zeilen dieser Erweiterung, offene und die Freigabe über
 * die Operationen `workflows.*` am Tor, als sie selbst: Hinter einer Fähigkeit steht keine Anfrage.
 */
import { workflowsEffectPlan, workflowsListRuns } from '../../../../shared/agent-api/operations/read-the-workflow-runs'
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import { shortVersion, type RunOrigin } from '../../../../shared/checks/measurements'
import { openState } from '../../../../shared/checks/results'
import { groupStanding, remoteStanding, standings, type CheckEvidence } from '../../../../shared/checks/standing'
import { checkOfWorkflow, type CheckWorkflow } from '../../../../shared/checks/workflows'
import { withGroups, type ProjectCheck } from '../../../../shared/pr-checks'
import type { AgentApiGate } from '../../../agent-api'
import {
  checkFiles,
  readCommittedChecks,
  readProjectChecks,
  type Measurements,
  type PullReading
} from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { GitWorkflow } from '../../../ports/git'
import { askWorkflows, versionOf, type AskWorkflows } from './ask-workflows'
import type { PullPlaces } from './folder'
import { groupsAt } from './open-groups'
import { checkOutcome } from './outcome'
import { checkOverview } from './overview'

interface Parts {
  files: EnvironmentFiles
  git: Pick<GitWorkflow, 'namesAt' | 'textAt' | 'tip' | 'remoteTip'>
  measurements: Pick<Measurements, 'read' | 'begun'>
  originOf: OriginOf
  pulls: Pick<PullReading, 'named'>
  foldersOf: PullPlaces['foldersOf']
  /** Ändert die eigenen Checks eines Pull Requests (`pull-changes.ts`). */
  change: ImplOf<'project-checks', 'main'>['change']
  /** Liest das Dokument eines Checks (`document.ts`). */
  document: ImplOf<'project-checks', 'main'>['document']
  /** Legt offene Gruppen an und ändert sie (`open-groups.ts`). */
  saveGroup: ImplOf<'project-checks', 'main'>['saveGroup']
  /** Fragt am Tor als diese Erweiterung. */
  gate: ReturnType<AgentApiGate['forExtension']>
}
/** Der Stand eines Ordners für einen Lauf von Hand; ohne Repository oder Commit keiner. */
export type OriginOf = (environment: AbsolutePath) => Promise<Omit<RunOrigin, 'run'> | undefined>
type Standing = ImplOf<'project-checks', 'main'>['standing']
type Pull = Parameters<Standing>[0]

const RECENT = 100
const NOTHING = { checks: [], remotes: [], groups: [], problems: [] }

export function projectStanding(parts: Parts): ImplOf<'project-checks', 'main'> {
  const { files, git, measurements, gate, originOf, pulls, foldersOf, change, document, saveGroup } = parts
  const asking = (environment: AbsolutePath): AskWorkflows =>
    askWorkflows((operation, input) => gate.call(operation, input, { environment }))

  /** Die Checks des Ziel-Branches: seine Spitze, sonst der zuletzt geholte und dann der lokale Stand. */
  async function wanted({ environment, base, baseHead }: Pull) {
    const tips = [
      async () => baseHead ?? undefined,
      async () => (base === null ? undefined : valueOf(await git.remoteTip(environment, base))),
      async () => (base === null ? undefined : valueOf(await git.tip(environment, base)))
    ]
    for (const tip of tips) {
      const commit = (await tip())?.trim()
      if (!commit) continue
      const read = await readCommittedChecks({ git, sha256: files.hash.sha256OfText }, environment, commit)
      if (!('reason' in read)) return read
    }
    return undefined
  }

  /** Was in einem Ordner lief und noch läuft; `undefined`, wenn sich die beendeten nicht lesen lassen. */
  async function evidence(folder: AbsolutePath, pull: Pull): Promise<CheckEvidence[] | undefined> {
    const kept = await measurements.read(folder)
    if (!kept) return undefined
    const inOwnFolder = folder === pull.checkout
    const own = (number: string | undefined) => inOwnFolder || (number !== undefined && number === pull.number)
    const ended = kept.runs.map((one) => ({ ...one, own: own(one.pull) }))
    // Ist der Ordner gerade nicht offen, läuft darin auch nichts.
    const recent = await asking(folder)(workflowsListRuns, { limit: RECENT })
    if ('reason' in recent) return ended
    const { runs } = recent.value
    const open = runs.flatMap((run): CheckEvidence[] => {
      const check = checkOfWorkflow(run.workflow.id)
      const state = openState(run, runs)
      if (check === undefined || !state) return []
      const from = run.commit ? { commit: run.commit } : kept.origins.find((one) => one.run === run.runId)
      return [
        {
          ...{ run: run.runId, check, state, startedAt: run.startedAt, own: own(run.pull) },
          durationMs: Math.max(0, run.durationMs - run.waitedMs),
          ...(run.workflow.version && { version: shortVersion(run.workflow.version) }),
          ...(from && { commit: from.commit }),
          ...(from && 'uncommitted' in from && from.uncommitted && { uncommitted: true })
        }
      ]
    })
    const openRuns = new Set(open.map(({ run }) => run))
    return [...open, ...ended.filter(({ run }) => !openRuns.has(run))]
  }

  /** Nennt die Fassung in diesem Ordner. Fehlt ein Ergebnis, weil der Mensch sie noch nicht freigegeben hat? */
  async function withApproval(row: ProjectCheck, one: CheckWorkflow | undefined, environment: AbsolutePath) {
    if (!one || (row.state !== 'missing' && row.state !== 'stale')) return row
    const version = versionOf(one)
    const read = await asking(environment)(workflowsEffectPlan, version)
    if ('reason' in read) return row
    const { file } = version
    if (read.value.granted && read.value.calls.every(({ granted }) => granted)) return { ...row, file }
    const { because: _because, ...rest } = row
    return { ...rest, file, state: 'approval' as const }
  }

  /**
   * Die eigenen Checks des Pull Requests (checks/20): aus dem Ordner, in dem sein Branch liegt, damit ein neuer gleich zu
   * sehen ist, sonst aus seinem Commit. Welche es im Projekt gibt, entscheidet der Ziel-Branch.
   */
  async function ownChecks({ environment, checkout, head, pull }: Pull, project: ReadonlySet<string>) {
    if (pull === undefined) return { checks: [], remotes: [] }
    const read = checkout
      ? await readProjectChecks(files, checkout, { pull })
      : await readCommittedChecks({ git, sha256: files.hash.sha256OfText }, environment, head, pull)
    if ('reason' in read) return { checks: [], remotes: [] }
    const mine = (one: { name: string; pull?: string }) => one.pull !== undefined && !project.has(one.name)
    return { checks: read.checks.filter(({ check }) => mine(check)), remotes: read.remotes.filter(mine) }
  }

  /** Womit sich ein eigener Check ändern lässt: der Stand seiner Datei, solange der Pull Request offen ist (checks/21). */
  async function withRevision(rows: ProjectCheck[], { checkout, pull }: Pull): Promise<ProjectCheck[]> {
    if (!rows.length || !checkout || pull === undefined) return rows
    if (!(await pulls.named(files, checkout, pull))?.open) return rows
    return Promise.all(
      rows.map(async (row) => {
        const read = await checkFiles(files).source({ environment: checkout, name: row.name, pull })
        return 'value' in read ? { ...row, revision: read.value.revision } : row
      })
    )
  }

  async function runsFor(pull: Pull) {
    const { environment, checkout } = pull
    const folders = [...new Set(checkout ? [environment, checkout] : [environment])]
    const found = await Promise.all(folders.map((folder) => evidence(folder, pull)))
    return found.every((one) => one !== undefined) ? found.flat() : undefined
  }

  async function standing(pull: Pull): Promise<ProjectCheck[]> {
    const { environment, head } = pull
    const target = await wanted(pull)
    // Kennt Git den Ziel-Branch hier nicht, ist kein Check bestanden; ohne Checks im Ordner geht es sie nichts an.
    const here = target ?? (await readProjectChecks(files, environment))
    const { checks, remotes, groups, problems } = 'reason' in here ? NOTHING : here
    const open = await groupsAt(parts, environment, groups, (await originOf(environment))?.commit)
    const own = await ownChecks(
      pull,
      new Set([...checks.map(({ check }) => check), ...remotes, ...open].map(({ name }) => name))
    )
    const all = [...checks, ...own.checks]
    const runs = all.length ? await runsFor(pull) : []
    const approved = (row: ProjectCheck) =>
      withApproval(
        row,
        all.find(({ check }) => check.name === row.name),
        environment
      )
    const project = standings(checks, target && runs, head)
    const [rows, ownRows] = await Promise.all([
      target ? Promise.all(project.map(approved)) : project,
      Promise.all(standings(own.checks, runs, head).map(approved))
    ])
    // Eine Definition, die im Ziel-Branch nicht gilt, sperrt nichts: Sonst ließe sie sich nicht mehr reparieren.
    const broken = [...new Set(target ? problems.map(({ file }) => file) : [])].map((file) => ({
      ...{ name: file, title: file, required: false },
      state: 'unavailable' as const
    }))
    return withGroups([
      ...[...open.map(groupStanding), ...rows, ...remotes.map(remoteStanding), ...broken],
      ...(await withRevision([...ownRows, ...own.remotes.map(remoteStanding)], pull))
    ])
  }

  return {
    standing: async (pull) => ({ value: await standing(pull) }),
    outcome: checkOutcome(asking),
    change,
    document,
    saveGroup,
    overview: checkOverview({ files, measurements, asking, pulls, foldersOf }),
    async began({ environment, run, worktree, commit }) {
      const origin = commit === undefined ? await originOf(worktree ?? environment) : { commit }
      if (origin) await measurements.begun(environment, { ...origin, run })
      return { value: null }
    }
  }
}

const valueOf = (read: { value: string } | { reason: string }) => ('value' in read ? read.value : undefined)
