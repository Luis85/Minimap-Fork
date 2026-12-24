import type { AbsolutePath } from '../../../shared/brands'
import type { RunActivation, RunStart, CatchUp } from '../../../shared/contract/workflow-runs'
import type { PullOrigin } from '../../../shared/workflows/pull-origin'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import { triggerOf } from '../../../shared/workflows/triggers'
import { unwatchedPath } from '../../../shared/workflows/trigger-events'
import type { CoreEvent } from '../../../shared/contract/events'
import type { EngineValues } from '../../../shared/workflows/engine'
import { sameJson } from '../../../shared/interactions/canonical-json'
import type { WorkflowProfile } from '../../ports/workflow-profile'
import type { EventSink } from '../../ports/event-sink'
import type { WindowConnection } from '../../ports/connection'
import { runTrigger, type createWorkflowRuns } from '../runs'
import type { RunSubject, RunVerdict } from '../intercept/gate'
import type { createConsent, Refusal as Failure } from '../monitor/consent'
import type { createDispatch } from '../monitor/dispatch'
import { admission, claimOf } from './admission'
import { deferredOf, queued, without, type Deferred } from './deferred'
import { valuesBefore, valuesOf } from './event-inputs'
import { opensPull } from './own-pull'
import { createQueue } from './queue'
import { caughtUp, createCursors } from './replay'
import { createSignals } from './signals'
import { createTicketStarts, type Claiming } from './ticket-start'
import type { TriggerSources } from './sources'
import { createActivations, type Activation } from './storage'
import { createWaits } from './waits'
import { usable } from './window-wait'
import { inputs } from '../monitor/inputs'
import { startsAlone } from '../with-calls'
import type { createFactsWait, FactSources } from './facts-wait'
import { idleRuns } from './idle'
import type { DecisionSource } from './decision-wait'
import { baseline, observe, scheduled, type Found, type Update } from './events'
import { allOf, assigned, createVerifier, doubtOf, type Checks } from './verify'

type Outcome = { ok: true } | Failure
/** Womit es nach einem Vorkommnis weitergeht. */
type Next = { row: Activation } | { wait: true } | Failure
/** `late`: Gerade war etwas nicht lesbar; das Vorkommnis ist nicht verloren, der nächste Takt versucht es wieder. */
type Settled = Outcome | 'late'
/** Ein geprüfter Start: die Fassung mit ihren Rechten und Eingaben; `admit` fragt noch einmal, ob er jetzt darf. */
interface Ready {
  definition: WorkflowDefinition
  plan: EffectPlan
  fields: EngineValues
  admit: () => ReturnType<typeof admission>
}
/** So viele Anlässe merkt sich die Umgebung höchstens, während etwas nicht lesbar ist; bei mehr liest sie danach nach. */
const MOST_LATE = 500
interface Parts extends Checks, FactSources, Claiming {
  environment: AbsolutePath
  data: WorkflowProfile
  ready?: Promise<void> | undefined
  runs: ReturnType<typeof createWorkflowRuns>
  accept: ReturnType<typeof createDispatch>['accept']
  approve: ReturnType<typeof createConsent>['approve']
  source: TriggerSources
  decisions: DecisionSource
  resumeFacts: ReturnType<typeof createFactsWait>['resume']
  changed: (runId: string) => void
  events?: Pick<EventSink, 'publish'> | undefined
  /** Dieselbe Prüfung auf Geheimnisse wie beim Start von Hand (`monitor/index.ts`). */
  secret: (values: EngineValues) => boolean
  /** Vor dem Start eines Laufs (`beforeRun` in `monitor/index.ts`): das Urteil der Eingreifer (architecture/136). */
  beforeRun?: ((subject: RunSubject) => Promise<RunVerdict>) | undefined
}

export function createTriggers(parts: Parts) {
  const { data, environment, source, runs, accept } = parts
  const storage = createActivations(data, environment, parts.events)
  const verifier = createVerifier(parts, storage)
  const signals = createSignals()
  const tickets = createTicketStarts(parts)
  const waits = createWaits(parts)
  const cursors = createCursors(storage)

  function status() {
    const state = storage.identify()
    if (!state) return { reason: 'unavailable' } as const
    const entries = state.entries.map(({ file, id, version, status, reason, parallel, deferred, next, missed }) => ({
      file,
      id,
      version,
      status,
      ...(reason ? { reason } : {}),
      ...tickets.word(id),
      parallel: parallel ?? 1,
      queued: deferred?.length ?? 0,
      next,
      missed
    }))
    return { actor: state.actor, entries }
  }

  async function approveActivation(input: RunStart, definition: WorkflowDefinition): Promise<Outcome> {
    const { id, version, file } = input.plan
    const live = await parts.preview({ id, version, file })
    if ('reason' in live) return live
    if (live.plan.file !== file) return { reason: 'changed' }
    if (!live.plan.permissions.length) return { reason: 'denied' }
    if (!live.plan.permissions.every((p) => input.keys.includes(p.key))) return { reason: 'denied' }

    if (!startsAlone(allOf(definition, live.calls), parts.unattended)) return { reason: 'unattended' }
    return parts.approve(live.plan, live.calls, input)
  }

  async function activate(input: RunActivation): Promise<Outcome> {
    await parts.ready
    const { id, version, file } = input.plan
    const state = storage.identify()
    if (!state) return { reason: 'unavailable' }
    const doc = await parts.library.version({ id, version })
    if ('reason' in doc || doc.file !== file || (await verifier.outdated({ id, version }))) return { reason: 'changed' }
    const trigger = triggerOf(doc.definition)
    if (!trigger || trigger.kind === 'manual' || unwatchedPath(trigger)) return { reason: 'invalidDefinition' }
    if (!(await verifier.acyclic(doc.definition, state.entries))) return { reason: 'loop' }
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
      unattended: true,
      since: source.now(),
      ...(parallel ? { parallel } : {}),
      ...carried(state.entries, doc.definition, trigger),
      nonce: crypto.randomUUID()
    }
    if (!storage.register(row, state.entries)) return { reason: 'conflict' }
    tickets.forget(id)
    parts.changed('')
    return { ok: true }
  }

  /**
   * Speichern und neu Einschalten, auch nach einer Pause, verlieren nicht, was schon wartet; das verwirft nur das
   * Ausschalten. Passt ein Wert nicht zu den Eingaben der neuen Fassung, fällt das Vorkommnis weg.
   */
  function carried(
    rows: readonly Activation[],
    definition: WorkflowDefinition,
    trigger: Activation['trigger']
  ): Pick<Activation, 'deferred'> {
    const before = rows.find((entry) => entry.id === definition.id)
    if (!before || !sameJson(before.trigger, trigger)) return {}
    const deferred = before.deferred?.filter(({ values }) => inputs(definition, values))
    return deferred?.length ? { deferred } : {}
  }

  /** Setzt aus, bis ein Mensch neu einschaltet, immer mit einem Grund. */
  function pause(row: Activation, reason: NonNullable<Activation['reason']>, patch: Partial<Activation> = {}): Failure {
    if (storage.replace(row, { ...patch, status: 'paused', reason })) parts.changed('')
    return { reason: 'changed' }
  }

  /**
   * Was `collect` für die Aktivierung fand, übernehmen und starten. Die Werte brauchen nur die Definition; Fassung,
   * Rechte und Zuständigkeit prüft jeder Start selbst, und bis dahin steht das Vorkommnis schon in der Ablage.
   */
  async function settle(
    row: Activation,
    page: WindowConnection | undefined,
    collect: (all: WorkflowRun[]) => Promise<Found> | Found
  ): Promise<Settled> {
    const all = runs.list()
    if ('reason' in all) return 'late'
    const update = await collect(all.runs)
    if (update === 'unreadable') return 'late'
    if (!update) return { ok: true }
    const doc = update.events.length ? await verifier.read(row) : undefined
    // Ohne Fenster bleibt der Anlass: Cursor und Zustand rücken erst vor, wenn er übernommen ist.
    if ((doc && 'wait' in doc) || (parts.owns && !parts.owns(page))) return 'late'
    if (doc && 'paused' in doc) return pause(row, doc.paused)
    const fresh = doc ? collected(update.events, doc.definition, all.runs) : []
    if ('paused' in fresh) return pause(row, fresh.paused, update.patch)
    const deferred = queued(row, row.trigger, fresh)
    if (!deferred) return pause(row, 'backlog', update.patch)
    // Cursor und wartende Vorkommnisse in einem Zug: Danach ist jedes entweder hier oder gestartet.
    const reserved = storage.replace(row, fresh.length ? { ...update.patch, deferred } : update.patch)
    if (!reserved) return 'late'
    signals.keep(reserved, update.events)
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
  ): Deferred[] | { paused: 'event-inputs' | 'sensitive' } {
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
      if ('wait' in next) break
      if ('reason' in next) return next
      current = next.row
    }
    return { ok: true }
  }

  /** Die Läufe, die gerade nur auf einen Menschen warten; einer, der seitdem begann, fehlt und zählt als arbeitend. */
  async function idleOf({ id }: Activation) {
    const all = runs.list()
    if ('reason' in all) return new Set<string>()
    return idleRuns(all.runs, id, environment, source.now(), parts.sessionActivity)
  }

  function admitted(
    row: Activation,
    item: Deferred,
    definition: WorkflowDefinition,
    idle: ReadonlySet<string>,
    page?: WindowConnection
  ) {
    const all = runs.list()
    if ('reason' in all || !usable(page)) return 'wait'
    const facts = parts.facts?.()
    return admission({ row, item, runs: all.runs, facts, environment, now: source.now(), idle, definition })
  }

  /** Streicht ein Wartendes; wie viele noch warten, steht in der Ansicht. */
  function strike(row: Activation, item: Deferred) {
    const struck = storage.replace(row, { deferred: without(row, item) })
    if (struck) parts.changed('')
    return struck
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
  function revoked({ id }: Activation, { key }: Deferred) {
    const signal = signals.of(id, key)
    return !!signal && source.accepts?.(signal) === false
  }

  /**
   * Startet einen Lauf für ein wartendes Vorkommnis und streicht es davor; ein Grund heißt: hier aufhören. Ein Ticket
   * wird dazwischen reserviert, danach zählt nur, was dann noch gilt. Steht der Lauf im Journal, hält er das Ticket
   * (`ticketInJournal`).
   */
  async function startOne(row: Activation, page: WindowConnection | undefined, item: Deferred): Promise<Next> {
    const ready = await prepare(row, page, item)
    if (!('admit' in ready)) return ready
    if (row.trigger.kind !== 'ticket') return launch(row, page, item, ready)
    const claim = await tickets.reserve(row.id, row.trigger, item)
    if (typeof claim === 'string') return refused(row, item, claim) ?? { row }
    try {
      const still = await prepare(row, page, item)
      return 'admit' in still ? await launch(row, page, item, still) : still
    } finally {
      claim.dispose()
    }
  }

  /** Prüft Fassung, Rechte, Eingaben und Zulassung: bereit zum Start, oder was sonst gilt. */
  async function prepare(row: Activation, page: WindowConnection | undefined, item: Deferred): Promise<Ready | Next> {
    const before = verifier.known(row)
    const idle = await idleOf(row)
    const early = before && refused(row, item, admitted(row, item, before, idle, page))
    if (early) return early
    const current = await verifier.verify(row, page)
    if ('wait' in current) return current
    if ('paused' in current) return pause(row, current.paused)
    const { definition, plan } = current
    const fields = inputs(definition, item.values)
    if (!fields) return pause(row, 'event-inputs')
    if (parts.secret(fields)) return pause(row, 'sensitive')
    const admit = () => admitted(row, item, definition, idle, page)
    return refused(row, item, admit()) ?? { definition, plan, fields, admit }
  }

  /** Das letzte Stück eines Starts: Eingreifer fragen, dann noch einmal zulassen, streichen und starten. */
  async function launch(
    row: Activation,
    page: WindowConnection | undefined,
    item: Deferred,
    { definition, plan, fields, admit }: Ready
  ): Promise<Next> {
    const runId = crypto.randomUUID()
    const occurrence = { key: item.key, lineage: item.lineage }
    const trigger = runTrigger({ definition, occurrence })
    const from = trigger === 'completion' ? item.key : undefined
    const subject = { definition, runId, origin: 'start' as const, trigger, source: from, values: fields }
    const verdict = await parts.beforeRun?.(subject)
    if (!storage.read()?.entries.some((e) => e.nonce === row.nonce) || (parts.owns && !parts.owns(page)))
      return { reason: 'conflict' }
    // Ab hier ohne Unterbrechung, so startet nichts doppelt.
    const late = refused(row, item, revoked(row, item) ? 'drop' : admit())
    if (late) return late
    tickets.forget(row.id)
    const struck = strike(row, item)
    if (!struck) return { reason: 'conflict' }
    const values = verdict?.values ?? fields
    const result = accept(
      runs.start(definition, runId, {
        values,
        approved: plan,
        occurrence,
        gate: verdict?.gate,
        pull: item.pull,
        unattended: true
      }),
      page
    )
    if ('reason' in result) return restored(struck, row, result.reason)
    return { row: struck }
  }

  /** Der Lauf steht nicht im Journal: Das Vorkommnis kommt zurück und startet später, oder die Aktivierung setzt aus. */
  function restored(struck: Activation, row: Activation, reason: Failure['reason']): Next {
    const doubt = doubtOf(reason)
    const { deferred } = row
    if ('paused' in doubt) return pause(struck, doubt.paused, { deferred })
    return storage.replace(struck, { deferred }) ? doubt : { reason: 'conflict' }
  }

  /** Aktive Aktivierungen, `undefined`, wenn die Ablage gerade nicht lesbar ist oder das Fenster fehlt; eine mit einem Pfad außerhalb des Wächters setzt aus, mit diesem Grund als Wort. */
  function active(page?: WindowConnection) {
    if (parts.owns && !parts.owns(page)) return undefined
    return storage.read()?.entries.filter((entry) => {
      if (entry.status !== 'active' || !unwatchedPath(entry.trigger)) return entry.status === 'active'
      if (storage.replace(entry, { status: 'paused', reason: 'unwatched-path' })) parts.changed('')
      return false
    })
  }

  /** Was wartet, bekommt bei jedem Takt und beim Öffnen eine neue Chance. */
  async function drainAll(page?: WindowConnection) {
    for (const entry of active(page) ?? []) if (entry.deferred?.length) await drain(entry, page)
    signals.prune(storage.read()?.entries ?? [])
  }

  /** Ereignisse und das Öffnen (`open`), die noch nicht jede Aktivierung übernehmen konnte, in ihrer Reihenfolge. */
  let late: Array<CoreEvent | 'open'> = []

  /**
   * Bietet jeder Aktivierung an, was noch offen ist. Konnte eine etwas nicht übernehmen, bekommt sie auch das Spätere
   * erst beim nächsten Mal: Ihr Cursor darf das Frühere nicht überspringen. Für die übrigen ist es dann schon bekannt.
   */
  async function settleLate(page?: WindowConnection) {
    const behind = new Set<string>()
    const kept: typeof late = []
    for (const cause of late) {
      const rows = active(page)
      for (const row of rows ?? []) {
        if (behind.has(row.id)) continue
        const found = (all: WorkflowRun[]) =>
          cause === 'open' ? caughtUp(row, source, all) : observe(row, cause, source, all)
        if ((await settle(row, page, found)) === 'late') behind.add(row.id)
      }
      if (!rows || behind.size) kept.push(cause)
    }
    // Das Journal hält sie alle: Nachlesen wie beim Öffnen, statt die ältesten zu verlieren.
    late = kept.length > MOST_LATE ? ['open'] : kept
  }

  /** Ein Ereignis aus dem Strom des Hauptprozesses: weckt passende Aktivierungen und Warteknoten. */
  async function wake(event: CoreEvent, page?: WindowConnection) {
    late.push(event)
    await settleLate(page)
    if (!late.length) cursors.settled(event.id)
    await waits(page, { kind: 'event', event })
  }

  /**
   * Einmal je Öffnen der Umgebung (auch beim ersten Monitor nach dem Start der App): Verpasstes über den Cursor
   * nachlesen und den Zustand mit dem Stempel vergleichen; Warteknoten ebenso.
   */
  async function open(page?: WindowConnection) {
    for (const entry of active(page) ?? []) if (await verifier.unconsented(entry)) pause(entry, 'rights')
    if (!late.includes('open')) late.push('open')
    await settleLate(page)
    await drainAll(page)
    await waits(page, { kind: 'open' })
  }

  /** Zeitpläne, Zeitgeber und was noch auf seinen Start wartet; kein Zustand eines Auslösers wird abgefragt. */
  async function tick(page?: WindowConnection) {
    if (parts.owns && !parts.owns(page)) return
    active(page)
    if (late.length) await settleLate(page)
    if (!late.length) cursors.advance(source.now())
    for (const entry of storage.read()?.entries ?? []) {
      if (entry.trigger.kind !== 'schedule' || entry.status === 'paused') continue
      if (entry.status === 'active') await settle(entry, page, () => scheduled(entry, source))
      else {
        const checked = await verifier.verify(entry, page)
        if ('paused' in checked) pause(entry, checked.paused)
      }
    }
    await drainAll(page)
    await waits(page, { kind: 'tick' })
  }

  async function catchUp(input: CatchUp, page?: WindowConnection): Promise<Outcome> {
    const row = storage.read()?.entries.find((r) => r.file === input.file)
    if (!row || row.status !== 'waiting' || row.next !== input.next) return { reason: 'conflict' }
    const checked = await verifier.verify(row, page)
    if ('paused' in checked) return pause(row, checked.paused)
    const settled = 'wait' in checked ? 'late' : await settle(row, page, () => scheduled(row, source, input.decision))
    return settled === 'late' ? { reason: 'unavailable' } : settled
  }
  function deactivate(file: string): Outcome {
    const row = storage.read()?.entries.find((entry) => entry.file === file)
    if (!storage.remove(file)) return { reason: 'unavailable' }
    if (row) tickets.forget(row.id)
    parts.changed('')
    return { ok: true }
  }
  const serially = createQueue()
  const listed = serially(drainAll)
  let listing = false
  return {
    status,
    activate: serially(activate),
    deactivate: serially(deactivate),
    tick: serially(tick),
    catchUp: serially(catchUp),
    wake: serially(wake),
    open: serially(open),
    /**
     * Die Sessions sind neu gelesen: Der Status, auf den eine Aktivierung mit einem Ticket wartet, kann jetzt bekannt
     * sein. Die Liste kommt oft neu; ohne eine solche und während eines Durchgangs kostet sie nichts.
     */
    async listed(page?: WindowConnection) {
      if (listing || !tickets.awaitsStatus()) return
      listing = true
      await listed(page).finally(() => (listing = false))
    }
  }
}
