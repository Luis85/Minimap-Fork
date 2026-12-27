import { caller, inheritedEnd, descendants, openCalls } from '../runs/family'
import { haltedFor } from '../../../shared/workflows/halt'
import type { AbsolutePath } from '../../../shared/brands'
import type { EngineCommand } from '../../../shared/workflows/engine'
import type { WorkflowRun, HoldReason } from '../../../shared/workflows/journal'
import type { WorkflowNode } from '../../../shared/workflows/model'
import { unsafeText } from '../../../shared/workflows/event-text'
import { taskEffect, type TaskEffect } from '../../../shared/workflows/effects'
import type { EventSink } from '../../ports/event-sink'
import type { PayloadOf } from '../../../shared/contract/events'
import type { PrepareWorkspace, WorkflowExecutor, WorkflowOutcome, WorkflowExecution } from '../executor'
import type { createWorkflowPolicy } from '../policy'
import type { createWorkflowRuns } from '../runs'
import type { Change } from '../runs/storage'
import type { Intervention } from '../../../shared/workflows/intercept'
import type { TaskStep } from '../../../shared/extension-api/intercept'
import { changedTask, runsAsTask, type createGates } from '../intercept/gate'
import { usable } from '../triggers/window-wait'
import { heldBefore, jobPlace, type JobPlace, type RunPlaces } from './job-window'

interface Delivery extends RunPlaces {
  callChild: (input: WorkflowExecution) => Promise<WorkflowOutcome>
  environment: AbsolutePath
  prepareWorkspace?: PrepareWorkspace | undefined
  executors: WorkflowExecutor[]
  runs: ReturnType<typeof createWorkflowRuns>
  policy: ReturnType<typeof createWorkflowPolicy>
  changed: (runId: string) => void
  events?: Pick<EventSink, 'publish'> | undefined
  /** Die Eingreifer vor jeder Aufgabe (architecture/136); ohne sie läuft jede Aufgabe unverändert. */
  gates?: Pick<ReturnType<typeof createGates>, 'beforeTask'> | undefined
  /** Ein Auftrag ist zu Ende (`./lifetime.ts`). */
  settled?: (() => void) | undefined
}

/** Was die Eingreifer vor der Aufgabe sagten: die Felder, mit denen sie läuft, oder warum sie nicht läuft. */
type Asked =
  | { fields: TaskStep['fields'] | undefined; interventions: Intervention[] | undefined }
  | { reason: 'rejected' | 'interceptor'; interventions: Intervention[] }

/** Das Ergebnis eines Auftrags, mit dem, was die Eingreifer davor sagten (architecture/136). */
type Reply = ({ value: WorkflowOutcome } | { reason: HoldReason }) & { interventions?: Intervention[] | undefined }

/** Nur Schritte ohne externen Verbrauch dürfen mit Null veranschlagt werden. */
function localCost(effect: TaskEffect, command: EngineCommand) {
  const local = ['human', 'wait', 'file', 'ticket', 'git'].includes(effect.right)
  const message = effect.right === 'message' && effect.target === 'human:local'
  const confirmation = effect.right === 'prompt' && command.kind === 'resume'
  return local || message || confirmation ? { estimate: { tokens: 0, cost: 0 } } : {}
}

type Unprepared = Extract<Awaited<ReturnType<PrepareWorkspace>>, { reason: unknown }>['reason']
/** Gründe ohne Aussage, was geschah; die übrigen halten den Schritt an, bevor er etwas sendet (workflows/74). */
const isUncertain = (reason: Unprepared) => reason === 'unavailable' || reason === 'changed' || reason === 'denied'

/** Der Ordner für einen Schritt, der einen braucht, sonst das Ergebnis, mit dem er nicht beginnt. */
async function folderFrom(
  prepare: PrepareWorkspace | undefined,
  input: Parameters<PrepareWorkspace>[0] & { stillAllowed: () => Promise<boolean>; signal: AbortSignal }
): Promise<{ cwd?: AbsolutePath } | { value: WorkflowOutcome }> {
  if (!prepare) return {}
  const prepared = await prepare(input)
  if ('reason' in prepared && !isUncertain(prepared.reason))
    return { value: { kind: 'reject', blockedBy: prepared.reason } }
  if ('reason' in prepared || input.signal.aborted || !(await input.stillAllowed()))
    return { value: { kind: 'unknown' } }
  return prepared
}

/** Gründe, nach denen offen ist, was der Auftrag bewirkte. */
const UNCLEAR: readonly string[] = ['duplicate', 'uncertain', 'sensitive']

/** Das Ergebnis eines Auftrags für das Journal: Ein Grund, aus dem er nicht begann, hält den Lauf an. */
function answered(result: { value: WorkflowOutcome } | { reason: HoldReason }, place: JobPlace): Reply {
  // `denied` kommt nur vor der Ausführung; in einer Umgebung, die zu ist, erteilt niemand das Recht.
  if ('reason' in result) return result.reason === 'denied' && place.gone() ? { reason: heldBefore(place) } : result
  const { value } = result
  return value.kind === 'reject' && value.blockedBy ? { reason: value.blockedBy } : result
}

export function createDispatch(parts: Delivery) {
  const { environment, executors, runs, policy, changed } = parts
  const paused = new Map<string, EngineCommand[]>()
  /** Je Lauf die Aufträge unterwegs, mit ihrer Nummer. */
  const controllers = new Map<string, Map<AbortController, number>>()
  /** Aufträge, deren Ergebnis das Journal bringt, nicht mehr dieser Aufruf (`release`). */
  const released = new WeakSet<AbortController>()
  /** Läufe vor einem Halt (workflows/84): Ergebnisse, die weitere Aufträge auslösen können, warten auf ihn. */
  const draining = new Map<string, (() => void)[]>()
  /** Ob dieser Monitor etwas hält, das kein anderer aus dem Journal übernehmen kann: Aufträge unterwegs oder zurückgestellt. */
  const busy = () => controllers.size > 0 || paused.size > 0 || draining.size > 0

  /**
   * Direkt vor der Ausführung einer Aufgabe, nach allen Prüfungen (architecture/128): meldet `workflow.task-started`,
   * nur für den ersten Auftrag einer Aufgabe (eine Antwort setzt sie fort) und nie für Testläufe. Die Eingreifer
   * (architecture/136) fragt `perform` vorher; meldet wird erst, wenn sie die Aufgabe erlaubten.
   */
  function taskStarted(run: WorkflowRun, node: WorkflowNode, command: EngineCommand): void {
    if (run.testNodeId || command.kind !== 'execute' || !runsAsTask(node.kind)) return
    const task = { environment, run: run.runId, task: node.id, kind: node.kind } as PayloadOf<'workflow.task-started'>
    parts.events?.publish('workflow.task-started', task)
  }

  /**
   * Fragt die Eingreifer vor der Aufgabe (architecture/136): abgelehnt hält den Lauf mit `rejected`, ausgefallen mit
   * `interceptor` (Prüfung ausgefallen). Eine Änderung, die Recht oder Ziel der Aufgabe verschöbe, gilt als Ausfall.
   */
  async function beforeTask(
    run: WorkflowRun,
    node: WorkflowNode,
    command: EngineCommand,
    effect: TaskEffect
  ): Promise<Asked> {
    const verdict = await parts.gates?.beforeTask(run, node, command)
    if (!verdict) return { fields: undefined, interventions: undefined }
    const { interventions } = verdict
    if (verdict.kind !== 'allow')
      return { reason: verdict.kind === 'reject' ? ('rejected' as const) : ('interceptor' as const), interventions }
    const changed = changedTask(run, node, verdict.step.fields)
    const after = taskEffect(changed.run.definition, changed.node)
    if ('reason' in after || after.right !== effect.right || after.target !== effect.target) {
      const by = interventions.findLast((entry) => entry.result === 'changed')?.interceptor ?? ''
      const failed: Intervention = { interceptor: by, task: node.id, result: 'failed', failure: 'forbidden' }
      return { reason: 'interceptor' as const, interventions: [...interventions, failed] }
    }
    return { fields: verdict.step.fields, interventions }
  }

  function accept(result: Change) {
    if ('reason' in result) return result
    const { run, commands } = result
    // Der Abbruch steht für alle beteiligten Läufe bereits im Journal.
    if (result.interrupted) {
      for (const id of result.interrupted) stop(id)
      for (const id of result.interrupted) changed(id)
    }
    const kind = run.checkpoints.at(-1)?.kind
    if (kind === 'stop' || kind === 'cancel') stop(run.runId)
    changed(run.runId)
    for (const command of commands) void launch(command)
    return { runId: run.runId }
  }

  function terminated(run: WorkflowRun, signal: AbortSignal) {
    if (signal.aborted) return true
    if (!caller(run)) return false
    const list = runs.list()
    return 'reason' in list || !!inheritedEnd(run, list.runs)
  }

  async function perform(run: WorkflowRun, command: EngineCommand, signal: AbortSignal): Promise<Reply> {
    if (terminated(run, signal)) return { reason: 'denied' }
    const node = run.definition.nodes.find((n) => n.id === command.nodeId)
    const checkpoint = run.checkpoints.at(-1)
    if (!node || !checkpoint) return { reason: 'stale' }
    const executor = executors.find((e) => e.available(node))
    if (!executor) return { reason: 'unavailable' }
    const place = jobPlace(parts, run, command, !!executor.needsWindow?.(node, command))
    if (place.gone()) return { reason: heldBefore(place) }
    const effect = taskEffect(run.definition, node)
    if ('reason' in effect) return effect
    const { right, target } = effect
    const asked = await beforeTask(run, node, command, effect)
    if ('reason' in asked) return asked
    const { interventions } = asked
    const questionId = run.checkpoints.find((c) => c.issued.includes(command.invocationId))?.questionId
    const result = await policy.perform<WorkflowOutcome>(
      { command, checkpoint: checkpoint.sequence, right, target, ...localCost(effect, command) },
      async ({ node: read, run: current, secrets, stillAllowed: check }) => {
        // Was die Eingreifer änderten, gilt nur für diesen Auftrag; im Journal steht die Definition unverändert.
        const fields = asked.fields
        const { node, run } = fields ? changedTask(current, read, fields) : { node: read, run: current }
        const stillAllowed = async () => (await place.permits(check)) && !terminated(run, signal)
        if (terminated(run, signal)) return { value: { kind: 'unknown' } }
        if (place.gone()) return { value: place.lost }
        const foreign = right !== 'wait' && right !== 'human' && command.kind === 'execute' && unsafeText(run)
        if (foreign) return { value: { kind: 'reject', blockedBy: foreign } }
        const asking = run.checkpoints.at(-1)?.state.compensating === node.id && command.kind === 'execute'
        const prepare = right === 'wait' || asking ? undefined : parts.prepareWorkspace
        const folder = await folderFrom(prepare, { environment, command, node, run, stillAllowed, signal })
        // Bis hier ist nichts gesendet: Ohne Fenster sagt auch ein anderer Grund nichts.
        if ('value' in folder) return place.waits && place.gone() ? { value: place.lost } : folder
        if (folder.cwd && place.gone()) return { value: place.lost }
        taskStarted(run, node, command)
        const result = await executor.execute({
          node,
          run,
          secrets,
          command,
          environment,
          cwd: folder.cwd,
          callChild: parts.callChild,
          stillAllowed,
          haltedFor(since) {
            const read = runs.get(run.runId)
            return haltedFor('run' in read ? read.run : run, since, Date.now())
          },
          windowGone: () => place.waits && place.gone(),
          signal,
          page: place.page,
          questionId
        })
        return { ...result, value: place.outcome(result.value) }
      }
    )
    return { ...answered(result, place), interventions }
  }

  function finish(command: EngineCommand, reply: Reply) {
    const { runId, invocationId, revision } = command
    const kept = 'value' in reply && !['ask', 'unknown'].includes(reply.value.kind) && draining.get(runId)
    if (kept) return void kept.push(() => finish(command, reply))
    const read = runs.get(runId)
    if ('reason' in read) return
    const checkpoint = read.run.checkpoints.at(-1)
    if (!checkpoint || checkpoint.state.revision !== revision) return
    const { sequence, state } = checkpoint
    if ('reason' in reply && reply.reason === 'stale' && state.status === 'paused') {
      paused.set(runId, [...(paused.get(runId) ?? []), command])
      return
    }
    if (!('reason' in reply) || UNCLEAR.includes(reply.reason)) return record(command, reply, sequence)
    if (state.status !== 'stopped' && state.status !== 'cancelled')
      accept(runs.hold(runId, sequence, invocationId, reply.reason, reply.interventions))
  }

  /** Schreibt das Ergebnis eines Auftrags; ein unklares oder eines mit einem Geheimnis steht als `unknown` im Journal. */
  function record({ runId, invocationId, revision }: EngineCommand, reply: Reply, sequence: number) {
    const write = (outcome: WorkflowOutcome) =>
      runs.apply({ ...outcome, runId, invocationId, revision }, sequence, reply.interventions)
    const next = write('value' in reply ? reply.value : { kind: 'unknown' })
    accept('reason' in next && next.reason === 'sensitive' ? write({ kind: 'unknown' }) : next)
  }

  /** Das Ergebnis eines Auftrags, außer das Journal bringt es (`release`). */
  function conclude(controller: AbortController, command: EngineCommand, reply: Reply): void {
    if (!released.has(controller)) finish(command, reply)
  }

  // Nur ein vor dem Start abgewiesener Prüfpunkt darf nach einem parallelen
  // Fortschritt neu gelesen werden. Eine unklare Wirkung bleibt zum Abgleich stehen.
  async function launch(command: EngineCommand) {
    const { runId } = command
    const controller = new AbortController()
    const active = controllers.get(runId) ?? new Map<AbortController, number>()
    controllers.set(runId, active.set(controller, command.invocationId))
    try {
      for (;;) {
        const read = runs.get(runId)
        if ('reason' in read) return
        const length = read.run.checkpoints.length
        const reply = await perform(read.run, command, controller.signal)
        if ('reason' in reply && reply.reason === 'stale') {
          const latest = runs.get(runId)
          if (!('reason' in latest) && latest.run.checkpoints.length > length) continue
        }
        conclude(controller, command, reply)
        return
      }
    } catch {
      conclude(controller, command, { reason: 'uncertain' })
    } finally {
      active.delete(controller)
      if (!active.size) controllers.delete(runId)
      parts.settled?.()
    }
  }

  function resume(runId: string) {
    const waiting = paused.get(runId) ?? []
    paused.delete(runId)
    for (const command of waiting) void launch(command)
  }
  function stop(runId: string) {
    paused.delete(runId)
    for (const controller of controllers.get(runId)?.keys() ?? []) controller.abort()
  }
  // Das Abbruchsignal fordert nur das Ende an. Erst nach Rückkehr des
  // Ausführers entfernt launch den zugehörigen Controller.
  function interruption(runId: string) {
    const ledger = runs.list()
    if ('reason' in ledger) return ledger
    const children = descendants(runId, ledger.runs)
    if (controllers.has(runId) || children.some((child) => controllers.has(child.runId)))
      return { reason: 'effectPending' } as const
    if (children.some(unresolved)) return { reason: 'unsafeRestart' } as const
    return undefined
  }
  /** Ab jetzt löst kein Ergebnis des Laufs weitere Aufträge aus, bis `settle` (workflows/84). */
  function drain(runId: string) {
    if (!draining.has(runId)) draining.set(runId, [])
  }
  /** Schreibt die zurückgehaltenen Ergebnisse; ein pausierter Lauf nimmt sie an, ohne weiterzugehen. */
  function settle(runId: string) {
    const kept = draining.get(runId) ?? []
    draining.delete(runId)
    for (const deliver of kept) deliver()
  }
  /** Ob ein Auftrag unterwegs ist, etwa ein Start ohne bekannte Session. Ein aufgerufener Lauf zählt für sich. */
  function underway(run: WorkflowRun, all: WorkflowRun[]) {
    const open = openCalls(run, all)
    return [...(controllers.get(run.runId)?.values() ?? [])].some((invocationId) => !open.has(invocationId))
  }
  /** Wie viele Aufträge unterwegs sind; ein Aufruf, der nur auf seinen Lauf wartet, zählt nicht. */
  function jobs(): number {
    if (!controllers.size) return 0
    const listed = runs.list()
    const all = 'runs' in listed ? listed.runs : []
    let count = 0
    for (const [runId, active] of controllers) {
      const run = all.find((item) => item.runId === runId)
      const open = run ? openCalls(run, all) : new Set<number>()
      for (const invocationId of active.values()) if (!open.has(invocationId)) count += 1
    }
    return count
  }
  /** Auf diesen Auftrag wartet niemand mehr im Speicher; sein Ergebnis steht später im Journal des aufgerufenen Laufs. */
  function release({ runId, invocationId }: Pick<EngineCommand, 'runId' | 'invocationId'>): void {
    for (const [controller, id] of controllers.get(runId) ?? []) if (id === invocationId) released.add(controller)
  }
  /** Ob ein Auftrag dieser Aufgabe jetzt beginnen könnte: Er braucht kein Fenster, oder eines ist da und geladen. */
  function hasPlace(node: WorkflowNode): boolean {
    const executor = executors.find((e) => e.available(node))
    if (!parts.windows || !executor?.needsWindow?.(node, { kind: 'execute' })) return true
    const page = parts.windows.current()
    return !!page && usable(page)
  }
  return { accept, resume, stop, interruption, drain, settle, underway, busy, jobs, release, hasPlace }
}

function unresolved(run: WorkflowRun) {
  return run.checkpoints.at(-1)?.state.pending.some((p) => ['unknown', 'running', 'waiting'].includes(p.status))
}
