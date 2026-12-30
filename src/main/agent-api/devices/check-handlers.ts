/**
 * Checks am gekoppelten Gerät (checks/14). Welche es gibt, sagt die Fähigkeit `project-checks`; gestartet, geschaltet und
 * freigegeben wird über denselben Dienst der Workflows wie am Fenster. Ein Auftrag gilt nur einem Check der Übersicht und
 * nur in der gezeigten Fassung: Andere Workflows startet ein Gerät hier nicht.
 */
import type { ImplOf } from '../../../shared/capabilities'
import type {
  remoteCheckContentOperation,
  remoteChecks,
  remoteOrderCheck
} from '../../../shared/agent-api/operations/remote-checks'
import type { AbsolutePath } from '../../../shared/brands'
import { CHECK_STARTS } from '../../../shared/pr-checks'
import type { RemoteCheck, RemoteCheckOrder } from '../../../shared/remote/checks'
import { MOST_STARTS_PER_DAY } from '../../../shared/workflows/autopilots/limits'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import { callerScope, type OperationHandler } from '../gate'
import { askRuns, type WorkflowRunHandlerParts } from '../workflows/ask-runs'
import { stillAllowed } from './still-allowed'

export interface CheckHandlerParts extends WorkflowRunHandlerParts {
  /** Wer die Checks des Projekts kennt; bei jeder Frage neu. */
  projectChecks?: (() => ImplOf<'project-checks', 'main'> | undefined) | undefined
}
type Automatic = Pick<RemoteCheck, 'automatic' | 'events'>
type Refusal = keyof (typeof remoteOrderCheck)['reasons']

const failed = { reason: 'failed' } as const
const gone = { reason: 'gone' } as const
const done = { ok: true, value: {} } as const
const REFUSALS: Readonly<Record<string, Refusal>> = { changed: 'changed', denied: 'denied', incomplete: 'incomplete' }
const refused = (reason: string) => ({ reason: REFUSALS[reason] ?? 'failed' })

export function checkDeviceHandlers(parts: CheckHandlerParts) {
  const { ask, askOpen } = askRuns(parts)

  async function find(environment: AbsolutePath, name: string) {
    const read = await parts.projectChecks?.()?.overview({ environment })
    if (!read || 'reason' in read) return failed
    return read.value.checks.find((one) => one.name === name) ?? gone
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
        const read = await parts.projectChecks?.()?.overview({ environment: call.scope.environment })
        const automatic = await automaticIn(runs)
        if (!read || 'reason' in read || !automatic) return failed
        const { checks, broken } = read.value
        return {
          ok: true as const,
          value: { checks: checks.map((one) => ({ ...one, ...automatic(one.workflow, one.on) })), broken }
        }
      })
  }
  const content: OperationHandler<typeof remoteCheckContentOperation> = {
    device: true,
    scope: callerScope,
    run: (call) =>
      ask(call, async ({ requests }) => {
        const one = await find(call.scope.environment, call.input.name)
        if ('reason' in one) return one
        const shown = await requests.look(one.workflow)
        // Auch der gezeigte Inhalt hat ein Feld `reason`: warum ein Agent bat.
        if ('seen' in shown) return { ok: true as const, value: shown }
        return shown.reason === 'granted' ? { reason: shown.reason } : failed
      })
  }

  async function start(runs: WorkflowRuns, environment: AbsolutePath, workflow: RemoteCheck['workflow']) {
    const started = await runs.start({ plan: workflow, values: {} })
    if ('reason' in started) return refused(started.reason)
    await parts.projectChecks?.()?.began({ environment, run: started.runId })
    return done
  }
  /** Jeder Commit startet ihn, und jeden nur einmal: Darum gilt die größte Zahl der Starts am Tag, bis jemand eine andere wählt. */
  async function switchOn(runs: WorkflowRuns, workflow: RemoteCheck['workflow'], events: RemoteCheck['events']) {
    const live = await runs.preview(workflow)
    if ('reason' in live) return refused(live.reason)
    const { entries } = await runs.readTriggers()
    const startsPerDay = entries.find(({ id }) => id === workflow.id)?.startsPerDay ?? MOST_STARTS_PER_DAY
    const switched = await runs.activate({ plan: live.plan, values: {}, events, startsPerDay })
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
  async function carryOut(
    runs: WorkflowRuns,
    environment: AbsolutePath,
    workflow: RemoteCheck['workflow'],
    { order, seen, events = [] }: RemoteCheckOrder
  ) {
    switch (order) {
      case 'run':
        return start(runs, environment, workflow)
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
        const { name, version } = call.input
        const one = await find(environment, name)
        if ('reason' in one) return one
        if (one.workflow.version !== version) return { reason: 'changed' as const }
        // Zwischen Annahme und Auftrag kann der Rechner das Recht entziehen.
        if (!stillAllowed(call)) return { reason: 'access-revoked' as const }
        return carryOut(runs, environment, one.workflow, call.input)
      })
  }
  return { 'remote.checks': list, 'remote.check-content': content, 'remote.order-check': order } as const
}
