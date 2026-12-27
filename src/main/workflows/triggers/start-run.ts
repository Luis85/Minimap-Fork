/**
 * Vom wartenden Vorkommnis zum Lauf (workflows/74): Fassung, Rechte, Eingaben und Zulassung prüfen, am Pull Request den
 * Anspruch holen, streichen und starten. Was jetzt nicht darf, bleibt in der Ablage oder verfällt; die Reihenfolge und den
 * nächsten Versuch bestimmt der Aufrufer (`index.ts`).
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { EngineValues } from '../../../shared/workflows/engine'
import type { WorkflowDefinition } from '../../../shared/workflows/model'
import type { RunSubject, RunVerdict } from '../intercept/gate'
import type { Refusal as Failure } from '../monitor/consent'
import type { createDispatch } from '../monitor/dispatch'
import { inputs } from '../monitor/inputs'
import { runTrigger, type createWorkflowRuns } from '../runs'
import { admission } from './admission'
import { without, type Deferred } from './deferred'
import type { FactSources } from './facts-wait'
import { idleRuns } from './idle'
import type { LaneSource } from './lane'
import type { ClaimSource, createPullClaims } from './pull-claim'
import type { createSignals } from './signals'
import type { createStack } from './stack'
import type { TriggerSources } from './sources'
import type { Activation, createActivations } from './storage'
import type { Claiming, createTicketStarts } from './ticket-start'
import { doubtOf, type Checks, type createVerifier } from './verify'
import type { RunWindows } from '../monitor/job-window'
import { usable } from './window-wait'

/** Womit es nach einem Vorkommnis weitergeht. */
type Next = { row: Activation } | { wait: true } | Failure
/** Ein geprüfter Start: die Fassung mit ihren Rechten und Eingaben; `admit` fragt noch einmal, ob er jetzt darf. */
interface Ready {
  definition: WorkflowDefinition
  plan: EffectPlan
  fields: EngineValues
  admit: () => ReturnType<typeof admission>
}

export interface StartParts extends Pick<Checks, 'owns'>, FactSources, Claiming, ClaimSource, LaneSource {
  environment: AbsolutePath
  /** Lädt das Fenster der Umgebung noch, wartet jeder Start; ohne Fenster beginnt er. */
  windows?: Pick<RunWindows, 'current'> | undefined
  /** Ob ein Auftrag dieser Aufgabe jetzt beginnen könnte (`monitor/dispatch.ts`). */
  hasPlace: ReturnType<typeof createDispatch>['hasPlace']
  runs: ReturnType<typeof createWorkflowRuns>
  accept: ReturnType<typeof createDispatch>['accept']
  source: TriggerSources
  changed: (runId: string) => void
  /** Dieselbe Prüfung auf Geheimnisse wie beim Start von Hand (`monitor/index.ts`). */
  secret: (values: EngineValues) => boolean
  /** Vor dem Start eines Laufs (`beforeRun` in `monitor/index.ts`): das Urteil der Eingreifer (architecture/136). */
  beforeRun?: ((subject: RunSubject) => Promise<RunVerdict>) | undefined
}

/** Was die Auslöser einer Umgebung gemeinsam haben. */
interface Shared {
  storage: ReturnType<typeof createActivations>
  verifier: ReturnType<typeof createVerifier>
  signals: ReturnType<typeof createSignals>
  tickets: ReturnType<typeof createTicketStarts>
  claims: ReturnType<typeof createPullClaims>
  stack: ReturnType<typeof createStack>
  /** Setzt die Aktivierung mit ihrem Grund aus. */
  pause(row: Activation, reason: NonNullable<Activation['reason']>, patch?: Partial<Activation>): Failure
}

export function createStarts(parts: StartParts, { storage, verifier, signals, tickets, claims, stack, pause }: Shared) {
  const { environment, source, runs, accept } = parts

  /** Die Läufe, die gerade nur auf einen Menschen warten; einer, der seitdem begann, fehlt und zählt als arbeitend. */
  async function idleOf({ id }: Activation) {
    const all = runs.list()
    if ('reason' in all) return new Set<string>()
    return idleRuns(all.runs, id, environment, source.now(), parts.sessionActivity)
  }

  function admitted(row: Activation, item: Deferred, definition: WorkflowDefinition, idle: ReadonlySet<string>) {
    const all = runs.list()
    if ('reason' in all || !usable(parts.windows?.current())) return 'wait'
    const facts = parts.facts?.()
    const turn = parts.lane?.turnOf(row, item)
    const now = source.now()
    const aside = turn === 'first' ? new Set([...idle, ...(parts.lane?.beside(row, item) ?? [])]) : idle
    const verdict = admission({ row, item, runs: all.runs, facts, environment, now, idle: aside, definition, turn })
    // Ein geschlossener Pull Request verfällt auch mit fremdem Anspruch.
    return verdict === 'drop' ? verdict : (claims.verdict(item.pull) ?? verdict)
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

  /** Zuletzt gefragt, denn wer fragt, steht damit an: Ohne Platz auf diesem Rechner bleibt der Pull Request für andere frei. */
  const crowded = (row: Activation, item: Deferred): Next | undefined =>
    claims.room(item.pull, stack.rankOf(row, item)) ? undefined : { row }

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
  async function startOne(row: Activation, item: Deferred): Promise<Next> {
    const ready = await prepare(row, item)
    if (!('admit' in ready)) return ready
    if (row.trigger.kind !== 'ticket') return launch(row, item, ready)
    const claim = await tickets.reserve(row.id, row.trigger, item)
    if (typeof claim === 'string') return refused(row, item, claim) ?? { row }
    try {
      const still = await prepare(row, item)
      return 'admit' in still ? await launch(row, item, still) : still
    } finally {
      claim.dispose()
    }
  }

  /** Prüft Fassung, Rechte, Eingaben und Zulassung: bereit zum Start, oder was sonst gilt. */
  async function prepare(row: Activation, item: Deferred): Promise<Ready | Next> {
    const before = verifier.known(row)
    const idle = await idleOf(row)
    const early = before && (refused(row, item, admitted(row, item, before, idle)) ?? crowded(row, item))
    if (early) return early
    const current = await verifier.verify(row)
    if ('wait' in current) return current
    if ('paused' in current) return pause(row, current.paused)
    const { definition, plan, all } = current
    const fields = inputs(definition, item.values)
    if (!fields) return pause(row, 'event-inputs')
    if (parts.secret(fields)) return pause(row, 'sensitive')
    // Ein Anspruch auf GitHub hält andere Rechner ab: Ohne Fenster nimmt ihn nur, wer den Pull Request auch bearbeiten kann.
    const placed = () => !item.pull || all.every(({ nodes }) => nodes.every(parts.hasPlace))
    const admit = () => {
      const verdict = admitted(row, item, definition, idle)
      return verdict === 'start' && !placed() ? 'wait' : verdict
    }
    return refused(row, item, admit()) ?? crowded(row, item) ?? { definition, plan, fields, admit }
  }

  /**
   * Das letzte Stück eines Starts: Eingreifer fragen, an einem Pull Request den Anspruch holen, dann noch einmal zulassen,
   * streichen und starten.
   */
  async function launch(row: Activation, item: Deferred, { definition, plan, fields, admit }: Ready): Promise<Next> {
    const runId = crypto.randomUUID()
    const occurrence = { key: item.key, lineage: item.lineage }
    const trigger = runTrigger({ definition, occurrence })
    const from = trigger === 'completion' ? item.key : undefined
    const subject = { definition, runId, origin: 'start' as const, trigger, source: from, values: fields }
    const verdict = await parts.beforeRun?.(subject)
    const halted = (): Next | undefined => {
      if (!storage.read()?.entries.some((e) => e.nonce === row.nonce) || (parts.owns && !parts.owns()))
        return { reason: 'conflict' }
      return refused(row, item, revoked(row, item) ? 'drop' : admit())
    }
    if (item.pull) {
      const early = halted()
      if (early) return early
      const claim = await claims.take(item.pull, stack.rankOf(row, item))
      if (claim) return refused(row, item, claim) ?? { row }
    }
    // Ab hier ohne Unterbrechung, so startet nichts doppelt.
    const late = halted()
    if (late) return late
    tickets.forget(row.id)
    const struck = strike(row, item)
    if (!struck) return { reason: 'conflict' }
    const values = verdict?.values ?? fields
    const started = runs.start(definition, runId, {
      values,
      approved: plan,
      occurrence,
      gate: verdict?.gate,
      pull: item.pull,
      unattended: true
    })
    if ('run' in started) parts.lane?.started(started.run)
    const result = accept(started)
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

  return { startOne }
}
