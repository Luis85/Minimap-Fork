/**
 * Was die Fastlane über alle offenen Umgebungen sieht (workflows/88): die Läufe der Autopiloten, was bei ihnen wartet und
 * woran sie arbeiten. Zwischen zwei Durchsichten gilt der gemerkte Stand; was seitdem startete, steht schon darin (`add`).
 */
import type { AbsolutePath } from '../../../shared/brands'
import { isDone, isFastlane } from '../../../shared/pr-labels'
import { haltOf } from '../../../shared/workflows/halt'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { PullOrigin } from '../../../shared/workflows/pull-origin'
import { triggerOf } from '../../../shared/workflows/triggers'
import type { WindowConnection } from '../../ports/connection'
import type { WatchedPull } from '../../ports/pull-request-watch'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { createHalts } from '../halts'
import { caller, descendants } from '../runs/family'
import { ongoing } from '../triggers/admission'
import type { FactSources } from '../triggers/facts-wait'
import type { ClaimSource } from '../triggers/pull-claim'
import type { Activation } from '../triggers/storage'
import type { Lane, LaneReading, LaneRun } from './lanes'

/** Eine Umgebung, wie der Hauptprozess sie zeigt. */
export interface Place extends Pick<FactSources, 'facts'>, ClaimSource {
  environment: AbsolutePath
  /** Ihr Fenster; ohne eines ist sie zu, und ihre Läufe zählen nicht. */
  page(): WindowConnection | undefined
  /** Ob das Feature in diesem Ordner Vorrang hat und noch nicht abgenommen ist; ohne Wert ist es gerade nicht lesbar. */
  feature?: ((folder: string) => Promise<boolean | undefined>) | undefined
}

/** Was die Fastlane vom Laufmonitor der Umgebung braucht. */
export interface Controls {
  /** Startet, was wartet und jetzt darf. */
  drain(page?: WindowConnection): Promise<unknown>
  halts: Pick<ReturnType<typeof createHalts>, 'halt' | 'resume' | 'resting'>
}

export interface Member {
  readonly place: Place
  controls?: Controls | undefined
}

/** Woran ein Lauf arbeitet oder ein Wartendes arbeiten will: ein offener Pull Request oder ein Feature. */
interface Work {
  readonly key: string
  /** Ob es Vorrang hat und noch nicht abgenommen ist; ohne Wert ist es nicht lesbar. */
  readonly marked: boolean | undefined
  readonly github?: Lane['github']
}

/** Ein Lauf eines Autopiloten, je Familie der erste Aufrufer. */
export interface Seen {
  readonly member: Member
  readonly run: WorkflowRun
  readonly halted: boolean
}

type Row = Pick<Activation, 'trigger'>
type Stored = Pick<WorkflowProfile, 'runs' | 'triggers'>

const stampOf = ({ runId, checkpoints }: WorkflowRun) => runId + ':' + String(checkpoints.length)
export const firstAt = ({ checkpoints }: WorkflowRun) => checkpoints[0]?.at ?? 0

/** Der Ordner des Features, an dessen Ticket oder `spec.md` der Auslöser hängt. */
function featureOf(trigger: ReturnType<typeof triggerOf>): string | undefined {
  if (trigger?.kind === 'ticket') return trigger.path.split('/').slice(0, -2).join('/')
  return trigger?.kind === 'feature' ? trigger.path.split('/').slice(0, -1).join('/') : undefined
}
export const featureOfRun = (run: WorkflowRun) => featureOf(triggerOf(run.definition))
const featureKey = ({ place }: Member, folder: string) => `${place.environment}:${folder}`

export function createSurvey(data: Stored) {
  const members = new Map<AbsolutePath, Member>()
  /** Der zuletzt gelesene Stand je Umgebung: Ein gescheitertes Lesen nimmt niemandem den Vorrang. */
  const known = new Map<AbsolutePath, readonly WatchedPull[]>()
  const features = new Map<string, boolean>()
  /** Läufe, die nur auf einen Menschen warten, mit ihrem Prüfpunkt: Bewegt sich einer, arbeitet er wieder. */
  let resting: ReadonlySet<string> = new Set()
  let seen: Seen[] = []
  let rows: { member: Member; row: Activation }[] = []

  const isOpen = ({ place, controls }: Member) => !!controls && !!place.page()

  function keyOf({ place }: Member, pull: PullOrigin): string {
    const { environment, claims } = place
    return claims?.()?.keyOf(environment, Number(pull.number)) ?? `${environment}#${pull.number}`
  }

  function pullWork(member: Member, pull: PullOrigin): Work {
    const { environment, facts } = member.place
    const latest = facts?.()?.latest(environment)
    const current = latest && !('reason' in latest) ? latest : undefined
    if (current) known.set(environment, current.pulls)
    const pulls = known.get(environment)
    const found = pulls?.find(({ number }) => String(number) === pull.number)
    // Ein geschlossener fehlt im nächsten Lesen ganz.
    const marked = pulls && !!found?.open && isFastlane(found.labels) && !isDone(found.labels)
    const reading: LaneReading | undefined = current && {
      at: current.at,
      until: current.until,
      checking: found?.checks === 'running'
    }
    return { key: keyOf(member, pull), marked, github: { reading } }
  }

  /** Nach dem Merge ist die Arbeit an der Fastlane getan: Ein Lauf danach gehört nicht mehr zu ihr. */
  function workOf(member: Member, pull: PullOrigin | undefined, feature: string | undefined): Work | undefined {
    if (pull) return pull.mergedInto ? undefined : pullWork(member, pull)
    if (feature === undefined) return undefined
    const key = featureKey(member, feature)
    return { key, marked: features.get(key) }
  }

  const workOfRun = ({ member, run }: Pick<Seen, 'member' | 'run'>) => workOf(member, run.pull, featureOfRun(run))
  const workOfItem = (member: Member, { trigger }: Row, pull: PullOrigin | undefined) =>
    workOf(member, pull, featureOf(trigger))

  function laneRun({ run, halted }: Seen): LaneRun {
    const last = run.checkpoints.at(-1)
    const times = { since: firstAt(run), at: last?.at ?? 0 }
    if (halted) return { ...times, standing: 'halted' }
    if (!ongoing(run)) return { ...times, standing: last?.state.status === 'completed' ? 'completed' : 'left' }
    return { ...times, standing: resting.has(stampOf(run)) ? 'human' : 'working' }
  }

  /** Woran gearbeitet wird oder etwas wartet, außer dem, was sicher keinen Vorrang hat. */
  function lanes(): Lane[] {
    const found = new Map<string, { work: Work; runs: LaneRun[]; waiting: number[] }>()
    function at(work: Work) {
      const lane = found.get(work.key) ?? { work, runs: [], waiting: [] }
      // Zeigen zwei Umgebungen dasselbe Repository, zählt das jüngere Lesen.
      if ((work.github?.reading?.at ?? -1) > (lane.work.github?.reading?.at ?? -1)) lane.work = work
      found.set(work.key, lane)
      return lane
    }
    for (const one of seen) {
      const work = workOfRun(one)
      if (work) at(work).runs.push(laneRun(one))
    }
    for (const { member, row } of rows)
      for (const { pull, at: since = 0 } of row.deferred ?? []) {
        const work = workOfItem(member, row, pull)
        if (work) at(work).waiting.push(since)
      }
    return [...found.values()]
      .filter(({ work }) => work.marked !== false)
      .map(({ work, runs, waiting }) => ({ ...work, runs, waiting }))
  }

  /** Liest Laufjournal und Stapel neu; falsch, wenn eines gerade nicht lesbar ist: Dann gilt der alte Stand. */
  function read(): boolean {
    const journal = data.runs.read()
    const triggers = data.triggers.read()
    if ('reason' in journal || 'reason' in triggers) return false
    const open = [...members.values()].filter(isOpen)
    seen = open.flatMap((member) => {
      const { environment } = member.place
      const all = (journal.value?.runs ?? []).flatMap((entry) => (entry.environment === environment ? [entry.run] : []))
      const some = all.some((run) => haltOf(run))
      const halted = (run: WorkflowRun) => some && [run, ...descendants(run.runId, all)].some((one) => haltOf(one))
      return all.filter((run) => run.unattended && !caller(run)).map((run) => ({ member, run, halted: halted(run) }))
    })
    const active = (triggers.value?.entries ?? []).filter(({ status }) => status === 'active')
    rows = open.flatMap((member) =>
      active.filter((row) => row.environment === member.place.environment).map((row) => ({ member, row }))
    )
    return true
  }

  async function readFeatures() {
    const asks = new Map<string, () => Promise<boolean | undefined> | undefined>()
    const add = (member: Member, feature: string | undefined) => {
      if (feature !== undefined) asks.set(featureKey(member, feature), () => member.place.feature?.(feature))
    }
    for (const { member, row } of rows) add(member, featureOf(row.trigger))
    for (const { member, run } of seen) if (ongoing(run)) add(member, featureOfRun(run))
    for (const [key, ask] of asks) {
      const marked = await ask()?.catch(() => undefined)
      if (marked !== undefined) features.set(key, marked)
    }
  }

  async function readResting() {
    const found = new Set<string>()
    for (const one of seen) {
      const { member, run, halted } = one
      if (halted || !ongoing(run) || (workOfRun(one)?.marked ?? true) === false) continue
      if (await member.controls?.halts.resting(run.runId).catch(() => false)) found.add(stampOf(run))
    }
    resting = found
  }

  return {
    /** Eine Umgebung, auch wieder nach dem Schließen; ihr Laufmonitor kommt mit `attach`. */
    join(place: Place): Member {
      const member: Member = { place }
      members.set(place.environment, member)
      return member
    },
    read,
    /** Sieht alles neu durch. Das letzte Lesen läuft ohne Unterbrechung: Was unterdessen startete, fehlt nicht. */
    async look(): Promise<boolean> {
      if (!read()) return false
      await readFeatures()
      await readResting()
      return read()
    },
    /** Ein Lauf, der eben im Journal steht. */
    add: (member: Member, run: WorkflowRun) => void seen.push({ member, run, halted: false }),
    seen: (): readonly Seen[] => seen,
    rows: () => rows,
    lanes,
    keyOf,
    workOfRun,
    workOfItem
  }
}
