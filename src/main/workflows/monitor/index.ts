import { createLifetime } from './lifetime'
import { createServiceTests } from './service-tests'
import type { MonitorParts } from './parts'
import type { RepeatInput } from '../../../shared/workflow/repeat-check'
import { createTriggers } from '../triggers'
import { assigned } from '../triggers/verify'
import { createActivations } from '../triggers/storage'
import { waitExecutor } from '../triggers/wait'
import { onlyTheHuman } from '../../../shared/workflows/human-approval'
import { automaticQuestion } from '../../../shared/workflows/triggers'
import { createFactsWait } from '../triggers/facts-wait'
import { decisionExecutor, manualRelease, waitsForDecision, type DecisionSource } from '../triggers/decision-wait'
import { claimedControl } from '../triggers/ticket-runs'
import type { RunControl, RunGrant, MonitoredRun, VersionStart } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import { inputs } from './inputs'
import { knownCheck } from './known-check'
import { archivedRuns } from './older'
import { ruleBasis } from './rule-basis'
import { createChildCalls } from './children'
import { cancelLatest, controlEvent } from './control-event'
import { createHalts } from '../halts'
import { createGrants } from './grant'
import { createConsent, type Preview, type Refusal as Problem } from './consent'
import type { CoreEvent } from '../../../shared/contract/events'
import { createWorkflowPolicy } from '../policy'
import { createSecretGuard } from '../policy/secret-guard'
import { sensitive, type Change } from '../runs/storage'
import { createWorkflowRuns, runTrigger } from '../runs'
import { lineageOf, rootOf } from '../runs/family'
import { createDispatch } from './dispatch'
import { createGates, skipped, skippedBefore, type RunSubject } from '../intercept/gate'
import { intercepted, type WorkflowRun } from '../../../shared/workflows/journal'

type Changed = { runId: string } | Problem

/** Eine Fassung eines Workflows, auf Wunsch mit der Datei, in der sie stehen muss. */
type VersionRef = { id: string; version: string; file?: string }

/** Ob an diesem Prüfpunkt zuletzt dieser Eingreifer ausfiel: Nur ihn darf ein Mensch überspringen. */
const failedLast = ({ interventions }: WorkflowRun['checkpoints'][number], id: string) =>
  interventions?.findLast((item) => item.result === 'failed')?.interceptor === id

/** Wie der Lauf begann, für die Eingreifer davor. */
const originOf = ({ source }: WorkflowRun) =>
  source?.kind === 'restart' || source?.kind === 'fork' ? source.kind : 'start'

export function createRunMonitor(given: MonitorParts) {
  const lifetime = createLifetime(() => delivery.busy())
  const parts = { ...given, owns: () => !lifetime.ended() && given.owns?.() !== false }
  const { data, environment, library } = parts
  const source = parts.triggers ?? { now: Date.now, read: async () => undefined }
  const decisions: DecisionSource = () => parts.decisions?.()
  const facts = createFactsWait(parts, () => source.now())
  const executors = [
    // Das Journal liest er erst, wenn ein Schritt läuft; `runs` entsteht danach.
    decisionExecutor(decisions, () => runs.list()),
    waitExecutor(source),
    ...parts.executors.map(facts.guard)
  ]
  const actors = createActivations(data, environment)
  const secrets = createSecretGuard(data, environment, parts.cipher)
  const runs = createWorkflowRuns(data, environment, {
    now: () => source.now(),
    containsSecret: secrets.contains,
    events: parts.events,
    ended: parts.runEnded
  })
  const lineage = lineageOf(runs)
  const policy = createWorkflowPolicy({
    ...parts,
    runs,
    containsSecret: secrets.contains,
    rememberSecret: secrets.remember,
    authority: (input) =>
      assigned(input.definition, actors.read()?.actor)
        ? parts.authority(input)
        : { allowed: false, connected: false, level: 'read-only' }
  })
  const rules = ruleBasis(environment, runs, library, policy)
  /** Ob in Eingaben oder Text ein Geheimnis steht; dieselbe Prüfung für jeden Start. */
  const secret = (value: unknown) => sensitive(value, secrets.contains)
  const gates = createGates({ interceptors: parts.interceptors, environment, secret })
  /**
   * Die eine Stelle vor dem Start eines Laufs, nach allen Prüfungen und vor dem ersten Prüfpunkt (architecture/128,
   * 136): Start, Wiederholung einer Prüfung, Auslöser, Aufruf aus einem anderen Lauf, Neustart und Abzweigung fragen
   * hier die Eingreifer. Das Urteil schreibt der Aufrufer mit dem Lauf ins Journal (`RunGate`).
   */
  const beforeRun = (subject: RunSubject) => gates.beforeRun(subject)
  const children = createChildCalls({
    library,
    policy,
    runs,
    fields: inputs,
    beforeRun,
    accept: (result) => delivery.accept(result),
    detach: (command) => delivery.release(command)
  })
  const delivery: ReturnType<typeof createDispatch> = createDispatch({
    ...parts,
    runs,
    policy,
    executors,
    callChild: children.invoke,
    gates,
    settled: lifetime.settled,
    changed: (id) => {
      children.observe(id)
      triggers.reportAwaited()
      parts.changed(id)
    }
  })
  /** Legt einen Lauf an und beginnt ihn, wenn die Umgebung nach allem Warten davor noch offen ist (workflow-board/77). */
  const begin = (create: () => Change): Changed => (parts.owns() ? delivery.accept(create()) : { reason: 'changed' })
  const { counted } = lifetime
  function recover() {
    if (!secrets.available()) return
    const existing = runs.list()
    if ('runs' in existing) for (const run of existing.runs) runs.recover(run.runId, run.checkpoints.length)
  }
  const ready = secrets.ready?.then(recover)
  if (!ready) recover()

  async function saveSecret(name: string, value: string) {
    await ready
    if (!secrets.available()) return { reason: 'unavailable' } as const
    return policy.saveSecret(name, value)
  }

  async function ownPlan(version: VersionRef): Promise<{ plan: EffectPlan } | Problem> {
    await ready
    if (!secrets.available()) return { reason: 'unavailable' }
    const doc = await library.version(version)
    if ('reason' in doc || (version.file !== undefined && doc.file !== version.file)) return { reason: 'changed' }
    if (!assigned(doc.definition, actors.read()?.actor)) return { reason: 'denied' }
    const executable = doc.definition.nodes.every(
      (n) =>
        ['start', 'end', 'parallel', 'exclusive', 'subprocess'].includes(n.kind) ||
        executors.some((e) => e.available(n))
    )
    if (!executable) return { reason: 'unavailable' }
    if (!decisions() && doc.definition.nodes.some(waitsForDecision)) return { reason: 'unavailable' }
    return policy.preview({ ...version, file: doc.file })
  }
  const consent = createConsent({ library, policy, plan: ownPlan })

  /** Der Plan einer Fassung samt den Workflows, die sie aufruft (workflows/64). */
  async function preview(version: VersionRef): Promise<Preview | Problem> {
    const own = await ownPlan(version)
    if ('reason' in own) return own
    const doc = await library.version(version)
    if ('reason' in doc || doc.file !== own.plan.file) return { reason: 'changed' }
    const called = await consent.calls(doc.definition)
    return 'reason' in called ? called : { ...own, calls: called.calls, granted: policy.granted(own.plan) }
  }

  const grantRights = createGrants({ ...parts, preview, consent, policy, runs })
  /** Nur ein Mensch erteilt (workflow-board/89). */
  async function grant(input: RunGrant) {
    await ready
    return secrets.available() ? grantRights(input) : ({ reason: 'unavailable' } as const)
  }

  /** Startet, was jemand erteilt hat. Ist das Register nicht lesbar, gilt nichts als erteilt (E136). */
  async function start(input: VersionStart): Promise<Changed> {
    if (!policy.readable()) return { reason: 'denied' }
    const { id, version } = input.plan
    const ready = await preview({ id, version, file: input.plan.file })
    if ('reason' in ready) return ready
    if (ready.plan.file !== input.plan.file) return { reason: 'changed' }
    const lacks = consent.lacking(ready.plan, ready.calls)
    if (lacks) return lacks
    const doc = await library.version({ id, version })
    if ('reason' in doc || doc.file !== ready.plan.file) return { reason: 'changed' }
    const fields = inputs(doc.definition, input.values)
    if (!fields) return { reason: 'inputs' }
    if (secret(fields)) return { reason: 'sensitive' }
    const runId = crypto.randomUUID()
    const subject = { definition: doc.definition, runId, origin: 'start', trigger: 'manual', values: fields } as const
    const { values, gate } = await beforeRun(subject)
    // Während die Eingreifer urteilten, kann jemand die Rechte entzogen haben.
    const revoked = consent.lacking(ready.plan, ready.calls)
    if (revoked) return revoked
    const { worktree } = input
    return begin(() => runs.start(doc.definition, runId, { values, approved: ready.plan, gate, worktree }))
  }

  /** Eine Wiederholung darf nie selbst Freigaben erteilen. Nach der letzten
   * asynchronen Prüfung den aktuellen Stand der lokalen Rechte lesen. */
  async function repeat(input: RepeatInput, current: () => Promise<boolean>, automatic = false): Promise<Changed> {
    const { id, version } = input
    const readyPlan = await preview({ id, version })
    if ('reason' in readyPlan) return readyPlan
    const { plan } = readyPlan
    const open = readyPlan.calls.find((item) => !item.granted)
    if (!policy.granted(plan) || open) return { reason: 'denied', workflow: open?.definition.name }
    const doc = await library.version({ id, version })
    if ('reason' in doc || doc.file !== plan.file || doc.definition.id !== id || doc.definition.version !== version)
      return { reason: 'changed' }
    const fields = inputs(doc.definition, {})
    if (!fields) return { reason: 'inputs' }
    if (secret(fields)) return { reason: 'sensitive' }
    const runId = crypto.randomUUID()
    const subject = { definition: doc.definition, runId, origin: 'start', trigger: 'manual', values: fields } as const
    const { values, gate } = await beforeRun(subject)
    if (!(await current())) return { reason: 'changed' }
    if (!policy.granted(plan)) return { reason: 'denied' }
    // Lesen und Reservieren im selben synchronen Abschnitt, auch über Fenster hinweg.
    const known = knownCheck(runs, input, automatic)
    if (known) return known
    const started = begin(() => runs.start(doc.definition, runId, { values, approved: plan, review: input, gate }))
    if ('runId' in started) rules.remember(started.runId, doc.definition)
    if (!automatic && 'runId' in started) parts.manualRepeat?.(input.path)
    return started
  }

  function list(): { items: MonitoredRun[] } | Problem {
    if (!secrets.available()) return { reason: 'unavailable' }
    const result = runs.list()
    if ('reason' in result) return result
    const items: MonitoredRun[] = []
    for (const run of result.runs) {
      const usage = policy.usage(run.runId)
      if ('reason' in usage) return { reason: 'unavailable' }
      items.push({ run, usage: usage.entries })
    }
    return { items: items.reverse() }
  }

  /** `approves`: Darf der Aufrufer Freigaben geben und erteilte mitnehmen? Nur der Mensch (E317, E319). */
  async function control(input: RunControl, approves = true): Promise<Changed> {
    // In einer Umgebung, die nicht offen ist, entsteht der Monitor für diesen Aufruf: Geheimnisse entschlüsseln noch.
    await ready
    // Ein neuer Monitor hält die Läufe inzwischen; hier erreichte ein Stoppen ihre Aufträge nicht.
    if (lifetime.ended()) return { reason: 'changed' }
    if (!secrets.available()) return { reason: 'unavailable' }
    if (input.kind === 'answer') {
      if (secrets.contains(input.answer)) return { reason: 'sensitive' }
      if (automaticQuestion(input.questionId)) return { reason: 'denied' }
    }
    if (manualRelease(input, runs)) return { reason: 'denied' }
    const current = runs.get(input.runId)
    if (!approves && 'reason' in current) return current
    const run = 'run' in current ? current.run : undefined
    if (!approves && run && onlyTheHuman(input, run, lineage)) return { reason: 'denied' }
    return claimedControl(parts.claimTicket, input.kind, run, () => applyControl(input))
  }

  function interruption(kind: RunControl['kind'], run: MonitoredRun['run']): Problem | undefined {
    if (kind === 'compensate' && 'testNodeId' in run && run.testNodeId) return { reason: 'invalidTransition' }
    if (kind === 'compensate' || kind === 'restart' || kind === 'reconcile') return delivery.interruption(run.runId)
    return undefined
  }

  /** Abzweigen von einem Prüfpunkt, nach dem Urteil der Eingreifer vor dem Lauf (architecture/136). */
  async function fork(runId: string, sequence: number): Promise<Changed> {
    const parent = runs.get(runId)
    if ('reason' in parent) return parent
    const point = parent.run.checkpoints[sequence - 1]
    if (!point) return { reason: 'missing' }
    const newRunId = crypto.randomUUID()
    const { gate } = await beforeRun({
      definition: parent.run.definition,
      runId: newRunId,
      origin: 'fork',
      trigger: 'manual',
      source: runId,
      values: point.state.initial,
      limits: point.state.limits,
      test: !!parent.run.testNodeId
    })
    return begin(() => runs.fork(runId, sequence, newRunId, gate))
  }

  /** Neu starten, nach dem Urteil der Eingreifer; danach dieselben Prüfungen wie ohne sie (architecture/136). */
  async function restart(run: WorkflowRun, sequence: number): Promise<Changed> {
    const last = run.checkpoints.at(-1)
    if (!last) return { reason: 'conflict' }
    const newRunId = crypto.randomUUID()
    const { gate } = await beforeRun({
      definition: run.definition,
      runId: newRunId,
      origin: 'restart',
      trigger: 'manual',
      source: run.runId,
      values: last.state.initial,
      limits: last.state.limits,
      test: !!run.testNodeId
    })
    const current = runs.get(run.runId)
    if ('reason' in current) return current
    if (current.run.checkpoints.at(-1)?.sequence !== sequence) return { reason: 'conflict' }
    const blocked = interruption('restart', current.run)
    if (blocked) return blocked
    return begin(() => runs.restart(run.runId, sequence, newRunId, gate))
  }

  /**
   * Ein Lauf oder eine Aufgabe, die ein ausgefallener Eingreifer anhielt: noch einmal prüfen, auf Wunsch ohne den
   * Eingreifer `skip` (architecture/136). Das Überspringen steht im Journal.
   */
  async function recheck(run: WorkflowRun, input: Extract<RunControl, { kind: 'intercept' }>) {
    const last = run.checkpoints.at(-1)
    if (!last) return { reason: 'conflict' } as const
    if (input.skip && !failedLast(last, input.skip)) return { reason: 'denied' } as const
    if (intercepted(run) === 'held') {
      const skip = skippedBefore(run.checkpoints)
      if (input.skip) skip.add(input.skip)
      const verdict = await beforeRun({
        definition: run.definition,
        runId: run.runId,
        origin: originOf(run),
        trigger: runTrigger(run),
        source: run.source?.runId,
        values: last.state.initial,
        limits: last.state.limits,
        skip
      })
      const entries = input.skip ? [skipped(input.skip), ...verdict.gate.interventions] : verdict.gate.interventions
      const gate = { ...verdict.gate, interventions: entries }
      return begin(() => runs.release(run.runId, input.sequence, gate, verdict.values))
    }
    const invocationId = last.kind === 'blocked' && last.blockedBy === 'interceptor' ? last.invocationId : undefined
    const node = last.state.pending.find((p) => p.invocationId === invocationId)?.nodeId
    if (!invocationId || !node) return { reason: 'invalidTransition' } as const
    const retry = { kind: 'retry', runId: run.runId, revision: last.state.revision, invocationId } as const
    const entries = input.skip ? [skipped(input.skip, node)] : undefined
    return delivery.accept(runs.apply({ ...retry, safeToRepeat: true }, input.sequence, entries))
  }

  async function applyControl(input: RunControl): Promise<Changed> {
    const { runId, sequence, kind } = input
    if (kind === 'fork') return fork(runId, sequence)
    const current = runs.get(runId)
    if ('reason' in current) return current
    const last = current.run.checkpoints.at(-1)
    if (!last || last.sequence !== sequence) return { reason: 'conflict' }
    if (kind === 'intercept') return recheck(current.run, input)
    const blocked = interruption(kind, current.run)
    if (blocked) return blocked
    if (kind === 'restart') return restart(current.run, sequence)
    const woken = kind === 'resume' ? await resumeHalted(runId) : undefined
    return woken ?? applyEvent(input, last.state.revision)
  }

  /** Setzt einen Lauf fort, den Minimap anhielt (workflows/84); ohne Wert hielt es ihn nicht an. */
  async function resumeHalted(runId: string): Promise<Changed | undefined> {
    const listed = runs.list()
    // Angehalten ist immer die ganze Familie; die Fastlane kennt sie unter dem ersten Aufrufer.
    parts.lane?.spare('reason' in listed ? runId : rootOf(runId, listed.runs))
    const resumed = await halts.resume(runId, true)
    if (!('reason' in resumed) || resumed.reason === 'failed') return { runId }
    return resumed.reason === 'not-halted' ? undefined : { reason: 'unavailable' }
  }

  /** Schreibt, was der Mensch wählte, und gibt es an die Aufträge des Laufs weiter. */
  function applyEvent(input: RunControl, revision: number): Changed {
    const { runId, sequence, kind } = input
    const event = controlEvent(input, revision)
    if (!event) return { reason: 'invalidTransition' }
    const changed = delivery.accept(runs.apply(event, sequence))
    if ('reason' in changed) return changed
    if (kind === 'resume') delivery.resume(runId)
    if (kind === 'stop' || kind === 'cancel') delivery.stop(runId)
    return changed
  }
  const triggers = createTriggers({
    ...parts,
    source,
    decisions,
    resumeFacts: facts.resume,
    runs,
    preview,
    policy,
    lacking: consent.lacking,
    cancel: cancelLatest(runs, applyEvent),
    accept: delivery.accept,
    hasPlace: delivery.hasPlace,
    ready,
    beforeRun,
    secret
  })
  /** Ob sich über die Sessions der Umgebung etwas sagen lässt: Sie ist offen, und die Anbieter sind geprüft. */
  const settled = () => parts.owns() && !parts.checking?.()
  const windowless = () => !!parts.windows && !parts.windows.current()
  const halts = createHalts({
    environment,
    runs,
    delivery,
    sessions: parts.haltSessions,
    sessionActivity: parts.sessionActivity,
    now: () => source.now(),
    // Eine Session weckt nur, wer sie auch zeigen kann: In einer Umgebung ohne Fenster bleibt der Halt.
    usable: () => settled() && !windowless(),
    windowless,
    settled,
    catchUp: triggers.open
  })
  /** Was die Fastlane von diesem Monitor braucht. */
  const controls = { drain: counted(triggers.drain), halts }
  const attach = () => parts.lane?.attach(controls)
  if (ready) void ready.then(attach)
  else attach()
  return {
    triggers: {
      ...triggers,
      activate: counted(triggers.activate),
      deactivate: counted(triggers.deactivate),
      catchUp: counted(triggers.catchUp)
    },
    /** Läufe der Autopiloten anhalten und fortsetzen (workflows/84); der Halt steht im Laufjournal. */
    halts: { halt: counted(halts.halt), resume: counted(halts.resume), list: halts.list },
    ready,
    tick: counted(async () => {
      await ready
      if (!secrets.available()) return
      await halts.tick()
      await triggers.tick()
      await parts.lane?.settle()
    }),
    /** Ein Ereignis des Katalogs weckt Auslöser und Warteknoten (architecture/129). */
    wake: counted(async (event: CoreEvent) => {
      await ready
      if (secrets.available()) await triggers.wake(event)
    }),
    /** Die Umgebung öffnet, oder ein Fenster zeigt sie wieder: einmal nachlesen und vergleichen. */
    open: counted(async () => {
      await ready
      if (!secrets.available()) return
      if (parts.owns()) children.reattach()
      await triggers.open()
    }),
    /** Die Sessions sind neu gelesen: Auslöser, die auf ihren Status warten, versuchen es noch einmal (workflows/28). */
    listed: counted(triggers.listed),
    list,
    archived: archivedRuns(runs, policy),
    preview,
    grant: counted(grant),
    start: counted(start),
    repeat: counted(repeat),
    basis: rules.basis,
    control: counted(control),
    testService: counted(
      createServiceTests({ preview, library, runs, policy, begin, containsSecret: secrets.contains })
    ),
    saveSecret,
    revoke: policy.revoke,
    /** Wie viele Aufträge unterwegs sind, mit und ohne Agent. */
    jobs: delivery.jobs,
    /** Die Umgebung schließt; `done` meldet, dass nichts mehr unterwegs ist und dieser Monitor nichts mehr beginnt. */
    close(done: () => void) {
      children.release()
      lifetime.close(done)
    },
    reopen: lifetime.reopen,
    controls
  }
}
