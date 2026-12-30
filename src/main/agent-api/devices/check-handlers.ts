/**
 * Checks am gekoppelten Gerät (checks/14). Welche es gibt, sagt die Fähigkeit `project-checks`; gestartet, geschaltet und
 * freigegeben wird über denselben Dienst der Workflows wie am Fenster. Ein Auftrag gilt nur einem Check der Übersicht und
 * nur in der gezeigten Fassung: Andere Workflows startet ein Gerät hier nicht.
 */
import * as v from 'valibot'
import type { ImplOf } from '../../../shared/capabilities'
import type {
  remoteCheckContentOperation,
  remoteCheckDocumentOperation,
  remoteChecks,
  remoteOrderCheck,
  remoteSaveCheckGroup
} from '../../../shared/agent-api/operations/remote-checks'
import type { AbsolutePath } from '../../../shared/brands'
import { pullEvents } from '../../../shared/contract/workflow-runs'
import { CHECK_STARTS, NO_NOTE } from '../../../shared/pr-checks'
import type { CheckVerdict, RemoteCheck, RemoteCheckOrder } from '../../../shared/remote/checks'
import { MOST_STARTS_PER_DAY } from '../../../shared/workflows/autopilots/limits'
import type { DeviceTargets } from '../../ports/device-gate'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { callerScope, type OperationHandler } from '../gate'
import { askRuns, type WorkflowRunHandlerParts } from '../workflows/ask-runs'
import { decideDocument } from './decide-document'
import { stillAllowed } from './still-allowed'

export interface CheckHandlerParts extends WorkflowRunHandlerParts {
  /** Wer die Checks des Projekts kennt; bei jeder Frage neu. */
  projectChecks?: (() => ImplOf<'project-checks', 'main'> | undefined) | undefined
}
type Overview = Extract<Awaited<ReturnType<ImplOf<'project-checks', 'main'>['overview']>>, { value: unknown }>['value']
/** `worktree`: wo der Branch seines Pull Requests liegt. */
type Found = Overview['checks'][number] & { worktree: AbsolutePath | undefined }
interface CheckCall {
  input: { project: string; pull?: string }
  scope: { environment: AbsolutePath }
  device?: { targets: Pick<DeviceTargets, 'pulls'> } | undefined
}
type Automatic = Pick<RemoteCheck, 'automatic' | 'events'>
type Refusal = keyof (typeof remoteOrderCheck)['reasons']

const failed = { reason: 'failed' } as const
const gone = { reason: 'gone' } as const
const done = { ok: true, value: {} } as const
const REFUSALS: Readonly<Record<string, Refusal>> = { changed: 'changed', denied: 'denied', incomplete: 'incomplete' }
/** Der Lauf ging inzwischen weiter, etwa weil ein neuer Commit ihn beendete. */
const MOVED_ON: readonly string[] = ['conflict', 'stale', 'invalidTransition']
const refused = (reason: string) => ({ reason: REFUSALS[reason] ?? 'failed' })

export function checkDeviceHandlers(parts: CheckHandlerParts) {
  const { ask, askOpen } = askRuns(parts)

  /** Die Checks des Projekts, oder mit `pull` die eigenen dieses Pull Requests (checks/23). */
  async function overviewOf({ device, input, scope: { environment } }: CheckCall) {
    const pull = input.pull && (await device?.targets.pulls?.recordOf(input.project, input.pull))
    if (input.pull && !pull) return gone
    const read = await parts.projectChecks?.()?.overview({ environment, ...(pull && { pull }) })
    if (!read) return failed
    if ('reason' in read) return read.reason === 'no-branch' ? gone : failed
    return read.value
  }
  async function find(call: CheckCall & { input: { name: string } }) {
    const read = await overviewOf(call)
    if ('reason' in read) return read
    const { worktree } = read
    const one = read.checks.find(({ name }) => name === call.input.name)
    return one ? { ...one, worktree } : gone
  }
  /** Eine Aktivierung einer anderen Fassung startet nichts mehr, bis der Mensch neu einschaltet. */
  async function automaticIn(runs: WorkflowRuns) {
    const { entries, problem } = await runs.readTriggers()
    if (problem) return undefined
    return ({ id, version }: RemoteCheck['workflow'], on: RemoteCheck['on']): Automatic => {
      const entry = entries.find((one) => one.id === id)
      if (!entry) return { automatic: 'off', events: on }
      const events = CHECK_STARTS.filter((name) => entry.events?.includes(name))
      return { automatic: entry.version === version && entry.status !== 'paused' ? 'on' : 'paused', events }
    }
  }

  const list: OperationHandler<typeof remoteChecks> = {
    device: true,
    scope: callerScope,
    run: (call) =>
      ask(call, async (runs) => {
        const read = await overviewOf(call)
        if ('reason' in read) return read
        const automatic = await automaticIn(runs)
        if (!automatic) return failed
        const { checks, groups, broken } = read
        return {
          ok: true as const,
          value: { checks: checks.map((one) => ({ ...one, ...automatic(one.workflow, one.on) })), groups, broken }
        }
      })
  }
  const content: OperationHandler<typeof remoteCheckContentOperation> = {
    device: true,
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const one = await find(call)
        if ('reason' in one) return one
        const shown = await requests.look(one.workflow)
        // Auch der gezeigte Inhalt hat ein Feld `reason`: warum ein Agent bat.
        if ('seen' in shown) return { ok: true as const, value: shown }
        return shown.reason === 'granted' ? { reason: shown.reason } : failed
      })
  }

  const document: OperationHandler<typeof remoteCheckDocumentOperation> = {
    device: true,
    scope: callerScope,
    async run({ device, input: { project, name, pull: id, commit }, scope: { environment } }) {
      const pull = id && (await device?.targets.pulls?.recordOf(project, id))
      if (id && !pull) return gone
      const read = await parts.projectChecks?.()?.document({ environment, name, commit, ...(pull && { pull }) })
      if (!read) return failed
      if ('value' in read) return { ok: true as const, value: read.value }
      return read.reason === 'unavailable' ? failed : { reason: read.reason }
    }
  }

  async function start(runs: WorkflowRuns, environment: AbsolutePath, { workflow, worktree }: Found) {
    const place = worktree && { worktree }
    const started = await runs.start({ plan: workflow, values: {}, ...place })
    if ('reason' in started) return refused(started.reason)
    await parts.projectChecks?.()?.began({ environment, run: started.runId, ...place })
    return done
  }
  /** Jeder Commit startet ihn, und jeden nur einmal: Darum gilt die größte Zahl der Starts am Tag, bis jemand eine andere wählt. */
  async function switchOn(runs: WorkflowRuns, workflow: RemoteCheck['workflow'], wanted: RemoteCheck['events']) {
    // Ohne die Erweiterung „Pull Requests“ gibt es ihre Ereignisse nicht.
    const events = v.safeParse(pullEvents, wanted)
    if (!events.success) return failed
    const live = await runs.preview(workflow)
    if ('reason' in live) return refused(live.reason)
    const { entries } = await runs.readTriggers()
    const startsPerDay = entries.find(({ id }) => id === workflow.id)?.startsPerDay ?? MOST_STARTS_PER_DAY
    const switched = await runs.activate({ plan: live.plan, values: {}, events: events.output, startsPerDay })
    return 'reason' in switched ? refused(switched.reason) : done
  }
  /** Weniger Ereignisse brauchen keine Rückfrage; darum darf keines dazukommen. */
  async function narrow(runs: WorkflowRuns, workflow: RemoteCheck['workflow'], events: RemoteCheck['events']) {
    const now = (await automaticIn(runs))?.(workflow, [])
    if (!now) return failed
    if (now.automatic !== 'on' || events.some((name) => !now.events.includes(name))) return refused('changed')
    return switchOn(runs, workflow, events)
  }
  /** Eingeschaltet kann noch eine ältere Fassung sein; auch sie hört auf. */
  async function switchOff(runs: WorkflowRuns, { id }: RemoteCheck['workflow']) {
    const { entries, problem } = await runs.readTriggers()
    if (problem) return failed
    for (const { file } of entries.filter((one) => one.id === id)) {
      const switched = await runs.deactivate(file)
      if ('reason' in switched) return failed
    }
    return done
  }
  /** Das Urteil über eine Sichtprüfung geht als Antwort des Menschen an ihren Lauf, solange der darauf wartet. */
  async function judge(runs: WorkflowRuns, { workflow: { id, version }, asks }: Found, verdict: CheckVerdict) {
    // Der gleiche Check kann auch bei einem anderen Pull Request warten.
    if (!asks.some(({ run }) => run === verdict.run)) return refused('changed')
    const { run } = (await runs.readRuns(verdict.run)).runs.find((one) => one.run.runId === verdict.run) ?? {}
    if (!run || run.definition.id !== id || run.definition.version !== version) return refused('changed')
    const judged = await runs.judge({ runId: run.runId, passed: verdict.passed, evidence: verdict.note ?? NO_NOTE })
    return 'reason' in judged ? refused(MOVED_ON.includes(judged.reason) ? 'changed' : judged.reason) : done
  }
  async function carryOut(
    runs: WorkflowRuns,
    environment: AbsolutePath,
    one: Found,
    { order, seen, events = [], verdict, decision }: RemoteCheckOrder,
    again: () => ReturnType<typeof find>
  ) {
    const { workflow } = one
    switch (order) {
      case 'run':
        return start(runs, environment, one)
      case 'switch-on':
        return switchOn(runs, workflow, events)
      case 'narrow':
        return narrow(runs, workflow, events)
      case 'switch-off':
        return switchOff(runs, workflow)
      case 'revoke': {
        const revoked = await runs.revoke(workflow.file)
        return 'reason' in revoked ? failed : done
      }
      case 'judge':
        return verdict ? judge(runs, one, verdict) : failed
      case 'decide': {
        if (!decision || one.document === undefined) return failed
        const { worktree } = one
        const place = worktree && { worktree }
        const { passed, commit, note = NO_NOTE } = decision
        const decided = await decideDocument(
          runs,
          { workflow, ...place, passed, evidence: note },
          {
            began: async (run) => void (await parts.projectChecks?.()?.began({ environment, run, commit, ...place })),
            async counted(run) {
              const now = await again()
              return (
                'runs' in now &&
                now.runs.some((known) => known.run === run && known.state !== 'held' && known.state !== 'running')
              )
            }
          }
        )
        return 'reason' in decided ? refused(decided.reason) : done
      }
      case 'approve': {
        const approved = await runs.requests.approve(workflow, seen ?? '')
        return 'reason' in approved && approved.reason !== 'granted' ? refused(approved.reason) : done
      }
    }
  }
  const order: OperationHandler<typeof remoteOrderCheck> = {
    device: true,
    scope: callerScope,
    run: (call) =>
      askOpen(call, async (runs) => {
        const { environment } = call.scope
        const { version } = call.input
        const one = await find(call)
        if ('reason' in one) return one
        if (one.workflow.version !== version) return { reason: 'changed' as const }
        // Zwischen Annahme und Auftrag kann der Rechner das Recht entziehen.
        if (!stillAllowed(call)) return { reason: 'access-revoked' as const }
        return carryOut(runs, environment, one, call.input, () => find(call))
      })
  }
  const saveGroup: OperationHandler<typeof remoteSaveCheckGroup> = {
    device: true,
    scope: callerScope,
    async run(call) {
      const { project: _project, ...group } = call.input
      const provider = parts.projectChecks?.()
      if (!provider) return failed
      if (!stillAllowed(call)) return { reason: 'access-revoked' }
      const saved = await provider.saveGroup({ environment: call.scope.environment, group })
      if ('value' in saved) return done
      return { reason: saved.reason === 'unavailable' ? 'failed' : saved.reason }
    }
  }
  return {
    'remote.checks': list,
    'remote.check-content': content,
    'remote.check-document': document,
    'remote.order-check': order,
    'remote.save-check-group': saveGroup
  } as const
}
