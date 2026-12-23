import type { AbsolutePath, EventId } from '../../../shared/brands'
import type { RunActivation, RunStart, CatchUp, CalledWorkflow } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { PullOrigin } from '../../../shared/workflows/pull-origin'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { triggerOf } from '../../../shared/workflows/triggers'
import { newestPublished } from '../../../shared/workflows/newest-version'
import { unwatchedPath } from '../../../shared/workflows/trigger-events'
import type { CoreEvent } from '../../../shared/contract/events'
import type { EngineValues } from '../../../shared/workflows/engine'
import { sameJson } from '../../../shared/interactions/canonical-json'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { EventSink } from '../../ports/event-sink'
import type { WindowConnection } from '../../ports/connection'
import type { createWorkflowLibrary } from '../library'
import { runTrigger, type createWorkflowRuns } from '../runs'
import type { RunSubject, RunVerdict } from '../intercept/gate'
import type { createWorkflowPolicy } from '../policy'
import type { createConsent, Refusal as Failure } from '../monitor/consent'
import type { createDispatch } from '../monitor/dispatch'
import type { PullRequestFacts } from '../../ports/pull-request-facts'
import { admission, claimOf } from './admission'
import { deferredOf, queued, without, type Deferred } from './deferred'
import { valuesBefore, valuesOf } from './event-inputs'
import { opensPull } from './own-pull'
import type { TriggerSources } from './sources'
import { createActivations, type Activation } from './storage'
import { resumeWaits } from './wait'
import { resumeWindow, usable } from './window-wait'
import { inputs } from '../monitor/inputs'
import type { createFactsWait } from './facts-wait'
import { resumeDecisions, type DecisionSource } from './decision-wait'
import { circular } from './cycles'
import { baseline, catchUp as caughtUp, observe, scheduled, type Update } from './events'

type Outcome = { ok: true } | Failure
type Library = ReturnType<typeof createWorkflowLibrary>
/** Womit es nach einem Vorkommnis weitergeht. */
type Next = { row: Activation } | Failure
interface Verified {
  definition: WorkflowDefinition
  plan: EffectPlan
}
interface Parts {
  environment: AbsolutePath
  data: WorkflowProfile
  ready?: Promise<void> | undefined
  owns?: ((page: WindowConnection | undefined) => boolean) | undefined
  library: Pick<Library, 'version'> & Partial<Pick<Library, 'list'>>
  policy: ReturnType<typeof createWorkflowPolicy>
  runs: ReturnType<typeof createWorkflowRuns>
  accept: ReturnType<typeof createDispatch>['accept']
  preview: (target: {
    id: string
    version: string
    file: string
  }) => Promise<{ plan: EffectPlan; calls: CalledWorkflow[] } | Failure>
  approve: ReturnType<typeof createConsent>['approve']
  source: TriggerSources
  decisions: DecisionSource
  resumeFacts: ReturnType<typeof createFactsWait>['resume']
  changed: (runId: string) => void
  events?: Pick<EventSink, 'publish'> | undefined
  /** Dieselbe Prüfung auf Geheimnisse wie beim Start von Hand (`monitor/index.ts`). */
  secret: (values: EngineValues) => boolean
  facts?: (() => PullRequestFacts | undefined) | undefined
  /** Ob jeder Agentenschritt der Fassung ohne Menschen starten kann (workflows/74). */
  unattended?: ((definitions: readonly WorkflowDefinition[]) => boolean) | undefined
  /** Vor dem Start eines Laufs (`beforeRun` in `monitor/index.ts`): das Urteil der Eingreifer (architecture/136). */
  beforeRun?: ((subject: RunSubject) => Promise<RunVerdict>) | undefined
}

export function assigned(doc: WorkflowDefinition, actor: string | undefined) {
  const trigger = triggerOf(doc)
  return !!trigger && (!trigger.owner || trigger.owner === actor)
}

const allOf = (own: WorkflowDefinition, calls: readonly CalledWorkflow[]) => [own, ...calls.map((c) => c.definition)]

export function createTriggers(parts: Parts) {
  const { data, environment, source, runs, policy, accept } = parts
  const storage = createActivations(data, environment, parts.events)
  /** Geprüfte Fassungen: Sie ändern sich nicht, und was nur wartet, braucht keine zweite Prüfung je Takt. */
  const known = new Map<string, WorkflowDefinition>()
  /** Die Ereignisse zu wartenden Vorkommnissen, solange die App läuft; ihre Nutzlast kommt in keine Ablage. */
  const signals = new Map<string, CoreEvent>()

  function status() {
    const state = storage.identify()
    if (!state) return { reason: 'unavailable' } as const
    const entries = state.entries.map(({ file, id, version, status, reason, parallel, next, missed }) => ({
      file,
      id,
      version,
      status,
      ...(reason ? { reason } : {}),
      parallel: parallel ?? 1,
      next,
      missed
    }))
    return { actor: state.actor, entries }
  }

  async function safeGraph(definition: WorkflowDefinition, rows: Activation[]) {
    const others: WorkflowDefinition[] = []
    for (const entry of rows) {
      if (entry.status === 'paused' || entry.id === definition.id) continue
      const doc = await parts.library.version({ id: entry.id, version: entry.version })
      if ('reason' in doc || doc.file !== entry.file) continue
      others.push(doc.definition)
    }
    return !circular(definition, others)
  }

  /** Ob es eine neuere veröffentlichte Fassung gibt: Für sie hat noch niemand zugestimmt (workflows/76). */
  async function outdated({ id, version }: { id: string; version: string }) {
    const listing = await parts.library.list?.()
    if (!listing || 'reason' in listing) return false
    const newest = newestPublished(listing.items, id)
    return !!newest && newest.version !== version
  }

  async function approveActivation(input: RunStart, definition: WorkflowDefinition): Promise<Outcome> {
    const { id, version, file } = input.plan
    const live = await parts.preview({ id, version, file })
    if ('reason' in live) return live
    if (live.plan.file !== file) return { reason: 'changed' }
    if (!live.plan.permissions.length) return { reason: 'denied' }
    if (!live.plan.permissions.every((p) => input.keys.includes(p.key))) return { reason: 'denied' }

    if (parts.unattended?.(allOf(definition, live.calls)) === false) return { reason: 'unattended' }
    return parts.approve(live.plan, live.calls, input)
  }

  async function activate(input: RunActivation): Promise<Outcome> {
    await parts.ready
    const { id, version, file } = input.plan
    const state = storage.identify()
    if (!state) return { reason: 'unavailable' }
    const doc = await parts.library.version({ id, version })
    if ('reason' in doc || doc.file !== file || (await outdated({ id, version }))) return { reason: 'changed' }
    const trigger = triggerOf(doc.definition)
    if (
      !trigger ||
      trigger.kind === 'manual' ||
      unwatchedPath(trigger) ||
      !(await safeGraph(doc.definition, state.entries))
    )
      return { reason: 'invalidDefinition' }
    if (!assigned(doc.definition, state.actor)) return { reason: 'denied' }
    if (!valuesBefore(doc.definition) || Object.keys(input.values).length) return { reason: 'inputs' }
    const all = runs.list()
    if ('reason' in all) return all
    const initial = await baseline(trigger, source, all.runs)
    if (!initial) return { reason: 'unavailable' }
    const grant = await approveActivation(input, doc.definition)
    if ('reason' in grant) return grant
    // Wer die Zahl nicht nennt (Editor), ändert sie nicht.
    const parallel = input.parallel ?? state.entries.find((entry) => entry.id === id)?.parallel
    const row: Activation = {
      id,
      version,
      file,
      actor: state.actor,
      keys: input.keys,
      environment,
      trigger,
      ...initial,
      missed: 0,
      status: 'active',
      ...(parallel ? { parallel } : {}),
      ...carried(state.entries, id, trigger),
      nonce: crypto.randomUUID()
    }
    if (!storage.register(row, state.entries)) return { reason: 'conflict' }
    parts.changed('')
    return { ok: true }
  }

  /** Speichern an einem eingeschalteten Autopiloten verliert nicht, was schon wartet. */
  function carried(rows: readonly Activation[], id: string, trigger: Activation['trigger']): Partial<Activation> {
    const before = rows.find((entry) => entry.id === id && entry.status === 'active')
    return before?.deferred?.length && sameJson(before.trigger, trigger) ? { deferred: before.deferred } : {}
  }

  function pause(row: Activation, reason?: Activation['reason'], patch: Partial<Activation> = {}): Failure {
    if (storage.replace(row, { ...patch, status: 'paused', ...(reason ? { reason } : {}) })) parts.changed('')
    return { reason: 'changed' }
  }

  /** Fassung, Rechte und Zuständigkeit noch einmal; sonst der Grund, mit dem die Aktivierung aussetzt. */
  async function verify(row: Activation): Promise<Verified | { paused: Activation['reason'] }> {
    const refused = { paused: undefined }
    const target = { id: row.id, version: row.version }
    const doc = await parts.library.version(target)
    if ('reason' in doc || doc.file !== row.file || !assigned(doc.definition, row.actor)) return refused
    if (await outdated(row)) return { paused: 'version' }
    const state = storage.read()
    if (!state || !(await safeGraph(doc.definition, state.entries))) return refused
    const result = await parts.preview({ ...target, file: row.file })
    if ('reason' in result || result.plan.file !== row.file) return refused
    const { plan } = result
    if (!plan.permissions.length) return refused
    if (result.calls.some((item) => !item.granted)) return { paused: 'rights' }
    if (parts.unattended?.(allOf(doc.definition, result.calls)) === false) return { paused: 'unattended' }
    if (!plan.permissions.every((p) => row.keys.includes(p.key)) || !policy.granted(plan)) return { paused: 'rights' }
    if (!valuesBefore(doc.definition)) return refused
    known.set(row.id + '@' + row.version, doc.definition)
    return { definition: doc.definition, plan }
  }

  /**
   * Was `collect` für die Aktivierung fand, übernehmen und starten. Nur ein Start braucht die Prüfung von Fassung,
   * Rechten und Zuständigkeit; ein vorgerückter Cursor oder Stempel allein nicht.
   */
  async function settle(
    row: Activation,
    page: WindowConnection | undefined,
    collect: (all: WorkflowRun[]) => Promise<Update | undefined> | Update | undefined
  ): Promise<Outcome> {
    const all = runs.list()
    if ('reason' in all) return all
    const update = await collect(all.runs)
    if (!update) return { ok: true }
    const checked = update.events.length ? await verify(row) : undefined
    if (checked && 'paused' in checked) return pause(row, checked.paused)
    if (parts.owns && !parts.owns(page)) return { reason: 'denied' }
    const fresh = checked ? collected(update.events, checked.definition, all.runs) : []
    if ('paused' in fresh) return pause(row, fresh.paused, update.patch)
    for (const { key, signal } of update.events) if (signal) signals.set(key, signal)
    const deferred = queued(row, row.trigger, fresh)
    if (!deferred) return pause(row, 'backlog', update.patch)
    // Cursor und wartende Vorkommnisse in einem Zug: Danach ist jedes entweder hier oder gestartet.
    const reserved = storage.replace(row, fresh.length ? { ...update.patch, deferred } : update.patch)
    if (!reserved) return { reason: 'conflict' }
    parts.changed('')
    return drain(reserved, page)
  }

  /** Das Vorkommnis an einem Pull Request, wenn es zählt; `closed`, sobald sein Merge gelesen ist. */
  function claimed(item: Deferred, pull: PullOrigin, definition: WorkflowDefinition, all: readonly WorkflowRun[]) {
    if (opensPull(definition, all, pull)) return undefined
    const claim = claimOf(pull, parts.facts?.(), environment, source.now())
    if (claim === 'drop') return undefined
    return claim === 'start' && pull.mergedInto ? { ...item, closed: true as const } : item
  }

  /**
   * Die Vorkommnisse mit ihren Werten; ohne passende Daten oder mit einem Geheimnis darin startet nichts, und am
   * eigenen Pull Request des Autopiloten auch nicht.
   */
  function collected(
    events: Update['events'],
    definition: WorkflowDefinition,
    all: readonly WorkflowRun[]
  ): Deferred[] | { paused: Activation['reason'] } {
    const items: Deferred[] = []
    for (const event of events) {
      const values = valuesOf(definition, event.signal)
      const fields = values && inputs(definition, values)
      if (!fields) return { paused: 'event-inputs' }
      if (parts.secret(fields)) return { paused: 'sensitive' }
      const item = deferredOf(event, values)
      const kept = item.pull ? claimed(item, item.pull, definition, all) : item
      if (kept) items.push(kept)
    }
    return items
  }

  /** Startet, was wartet und jetzt darf, das älteste zuerst; der Rest bleibt für den nächsten Takt. */
  async function drain(row: Activation, page: WindowConnection | undefined): Promise<Outcome> {
    let current = row
    for (const item of row.deferred ?? []) {
      const next = await startOne(current, page, item)
      if ('reason' in next) return next
      current = next.row
    }
    return { ok: true }
  }

  function admitted(row: Activation, item: Deferred, definition: WorkflowDefinition, page?: WindowConnection) {
    const all = runs.list()
    if ('reason' in all || !usable(page)) return 'wait'
    return admission({ row, item, runs: all.runs, facts: parts.facts?.(), environment, now: source.now(), definition })
  }

  function strike(row: Activation, item: Deferred) {
    signals.delete(item.key)
    return storage.replace(row, { deferred: without(row, item) })
  }

  /** Was ohne Start zu tun ist; `undefined` heißt starten. Streichen und Aussetzen stehen danach in der Ablage. */
  function refused(row: Activation, item: Deferred, verdict: ReturnType<typeof admitted>): Next | undefined {
    if (verdict === 'start') return undefined
    if (verdict === 'wait') return { row }
    if (verdict === 'loop') return pause(row, 'loop')
    const struck = strike(row, item)
    return struck ? { row: struck } : { reason: 'conflict' }
  }

  /** Ob die Erweiterung des Ereignisses inzwischen aus ist. Nach einem Neustart fehlt es; dann zählt nur der Anspruch. */
  function revoked({ key }: Deferred) {
    const signal = signals.get(key)
    return !!signal && source.accepts?.(signal) === false
  }

  /** Startet einen Lauf für ein wartendes Vorkommnis und streicht es davor; ein Grund heißt: hier aufhören. */
  async function startOne(row: Activation, page: WindowConnection | undefined, item: Deferred): Promise<Next> {
    const before = known.get(row.id + '@' + row.version)
    const early = before && refused(row, item, admitted(row, item, before, page))
    if (early) return early
    const current = await verify(row)
    if ('paused' in current) return pause(row, current.paused)
    const { definition, plan } = current
    const fields = inputs(definition, item.values)
    if (!fields) return pause(row, 'event-inputs')
    if (parts.secret(fields)) return pause(row, 'sensitive')
    const stopped = refused(row, item, admitted(row, item, definition, page))
    if (stopped) return stopped
    const runId = crypto.randomUUID()
    const occurrence = { key: item.key, lineage: item.lineage }
    const trigger = runTrigger({ definition, occurrence })
    const from = trigger === 'completion' ? item.key : undefined
    const subject = { definition, runId, origin: 'start' as const, trigger, source: from, values: fields }
    const verdict = await parts.beforeRun?.(subject)
    if (!storage.read()?.entries.some((e) => e.nonce === row.nonce) || (parts.owns && !parts.owns(page)))
      return { reason: 'conflict' }
    // Ab hier ohne Unterbrechung: noch einmal zulassen, streichen, starten. So startet nichts doppelt.
    const late = refused(row, item, revoked(item) ? 'drop' : admitted(row, item, definition, page))
    if (late) return late
    const struck = strike(row, item)
    if (!struck) return { reason: 'conflict' }
    const values = verdict?.values ?? fields
    const inherited = { pull: item.pull, unattended: true as const }
    const result = accept(
      runs.start(
        definition,
        runId,
        values,
        undefined,
        plan,
        undefined,
        occurrence,
        undefined,
        verdict?.gate,
        inherited
      ),
      page
    )
    return 'reason' in result ? pause(struck) : { row: struck }
  }

  /** Aktive Aktivierungen; eine mit einem Pfad außerhalb des Wächters setzt aus, mit diesem Grund als Wort. */
  function active(page?: WindowConnection) {
    const state = storage.read()
    if (!state || (parts.owns && !parts.owns(page))) return []
    return state.entries.filter((entry) => {
      if (entry.status !== 'active' || !unwatchedPath(entry.trigger)) return entry.status === 'active'
      if (storage.replace(entry, { status: 'paused', reason: 'unwatched-path' })) parts.changed('')
      return false
    })
  }

  /** Was wartet, bekommt bei jedem Takt und beim Öffnen eine neue Chance. */
  async function drainAll(page?: WindowConnection) {
    for (const entry of active(page)) if (entry.deferred?.length) await drain(entry, page)
  }

  /** Ein Ereignis aus dem Strom des Hauptprozesses: weckt passende Aktivierungen und Warteknoten. */
  async function wake(event: CoreEvent, page?: WindowConnection) {
    for (const entry of active(page)) await settle(entry, page, (all) => observe(entry, event, source, all))
    await waits(page, { kind: 'event', event })
  }

  /**
   * Einmal je Öffnen der Umgebung (auch beim ersten Monitor nach dem Start der App): Verpasstes über den Cursor
   * nachlesen und den Zustand mit dem Stempel vergleichen; Warteknoten ebenso.
   */
  async function open(page?: WindowConnection) {
    for (const entry of active(page)) await settle(entry, page, (all) => caughtUp(entry, source, all))
    await drainAll(page)
    await waits(page, { kind: 'open' })
  }

  let remaining = new Map<string, EventId>()
  async function waits(page: WindowConnection | undefined, mode: Parameters<typeof resumeWaits>[5]) {
    const all = runs.list()
    if ('reason' in all) return
    const next = mode.kind === 'event' ? remaining : new Map<string, EventId>()
    const checks = {
      ...source,
      environment,
      all: all.runs,
      previous: remaining,
      next,
      owns: () => !parts.owns || parts.owns(page)
    }
    for (const run of all.runs) {
      if (parts.owns && !parts.owns(page)) return
      await resumeWaits(checks, run, runs, accept, page, mode)
      // Benannte Entscheidungen und geprüfte Bedingungen fragt die Uhr, kein Ereignis.
      if (mode.kind !== 'tick' || !checks.owns()) continue
      await resumeDecisions(parts.decisions, environment, run, runs, accept, page, checks.owns)
      resumeWindow(run, runs, accept, page)
      await parts.resumeFacts(environment, run, runs, accept, page, checks.owns)
    }
    if (mode.kind !== 'event') remaining = next
  }

  /** Zeitpläne, Zeitgeber und was noch auf seinen Start wartet; kein Zustand eines Auslösers wird abgefragt. */
  async function tick(page?: WindowConnection) {
    const state = storage.read()
    if (!state || (parts.owns && !parts.owns(page))) return
    active(page)
    for (const entry of state.entries) {
      if (entry.trigger.kind !== 'schedule' || entry.status === 'paused') continue
      if (entry.status === 'active') await settle(entry, page, () => scheduled(entry, source))
      else {
        const checked = await verify(entry)
        if ('paused' in checked) pause(entry, checked.paused)
      }
    }
    await drainAll(page)
    await waits(page, { kind: 'tick' })
  }

  async function catchUp(input: CatchUp, page?: WindowConnection): Promise<Outcome> {
    const row = storage.read()?.entries.find((r) => r.file === input.file)
    if (!row || row.status !== 'waiting' || row.next !== input.next) return { reason: 'conflict' }
    const checked = await verify(row)
    if ('paused' in checked) return pause(row, checked.paused)
    return settle(row, page, () => scheduled(row, source, input.decision))
  }
  function deactivate(file: string): Outcome {
    if (!storage.remove(file)) return { reason: 'unavailable' }
    parts.changed('')
    return { ok: true }
  }
  /**
   * Wecken, Öffnen, Uhr und Nachholen laufen nacheinander: Zwei Durchgänge über dieselbe Aktivierung verlören sonst
   * einen am Wechsel ihrer `nonce`, und ein Ereignis kommt nicht wie ein Poll noch einmal.
   */
  let queue: Promise<unknown> = Promise.resolve()
  function serially<A extends unknown[], R>(work: (...args: A) => Promise<R>) {
    return (...args: A): Promise<R> => {
      const next = queue.then(
        () => work(...args),
        () => work(...args)
      )
      queue = next.catch(() => undefined)
      return next
    }
  }
  return {
    activate,
    status,
    deactivate,
    tick: serially(tick),
    catchUp: serially(catchUp),
    wake: serially(wake),
    open: serially(open)
  }
}
