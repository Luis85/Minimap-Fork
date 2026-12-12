import type { ProviderAuthStatus, TurnInput } from '../../shared/agent-provider'
import { sessionIdFrom, type AbsolutePath, type SessionId } from '../../shared/brands'
import {
  type DeliveryCommandResult,
  type DeliveryControl,
  type DeliveryReason,
  type DeliverySettings,
  type DeliverySnapshot
} from '../../shared/agent-inbox/delivery'
import type { AgentProfile, InboxMessage, InboxSnapshot } from '../../shared/agent-inbox/model'
import type { AgentTurns } from '../ports/agent-provider'
import { previousSession, type DeliveryJournal, type DeliveryRecord } from './delivery-journal'
import { createMigration } from './migration'
import { DeliveryInput } from './delivery-input'
import {
  chainDeadline,
  chainLimit,
  controlledDelivery,
  deliverySnapshot,
  interruptedDeliveries,
  nextCandidate,
  transition,
  turnDeadline
} from './delivery-policy'
import {
  collectWithRebuild,
  completeTurn,
  prepareTurnInput,
  readProviderStatus,
  sourceIsCurrent,
  sameTurnProfile,
  turnTemplate,
  withinTurnDeadline,
  type ActiveTurn,
  type DeliveryRuntime,
  type Stop,
  type TurnOutcome
} from './delivery-turn'

const emptyInput = new DeliveryInput({ baseline: 0, revision: 0, threads: [], profiles: [], diagnostics: [] })
export class DeliveryEngine {
  readonly migrate: ReturnType<typeof createMigration>
  private work: Promise<unknown> = Promise.resolve()
  private active = new Map<string, ActiveTurn>()
  private input = emptyInput
  private revision = 0
  private authStatus: ProviderAuthStatus = 'unknown'
  private enabled = false
  private lastThread: string | undefined
  private wallClock = 0

  private readonly root: AbsolutePath
  private readonly journal: DeliveryJournal
  private readonly runtime: DeliveryRuntime
  private readonly publish: (snapshot: DeliverySnapshot) => void

  constructor(
    root: AbsolutePath,
    journal: DeliveryJournal,
    runtime: DeliveryRuntime,
    publish: (snapshot: DeliverySnapshot) => void
  ) {
    this.root = root
    this.journal = journal
    this.runtime = runtime
    this.publish = publish
    this.migrate = createMigration(root, journal, (job) => this.serial(job))
  }

  private serial<T>(job: () => Promise<T>): Promise<T> {
    const next = this.work.then(job)
    this.work = next.catch(() => undefined)
    return next
  }

  private now(): number {
    this.wallClock = Math.max(this.wallClock, this.runtime.now())
    return this.wallClock
  }

  async initialize(): Promise<void> {
    for (const row of this.journal.deliveries.values()) this.wallClock = Math.max(this.wallClock, row.updatedAt)
    const interrupted = interruptedDeliveries(this.journal.deliveries.values(), this.now())
    if (interrupted.length) await this.journal.append({ deliveries: interrupted })
  }

  snapshot(): DeliverySnapshot {
    return deliverySnapshot(this.journal, this.active, this.revision, this.authStatus, this.now())
  }

  readonly runningCount = () => this.active.size

  private changed(): void {
    this.revision++
    this.publish(this.snapshot())
  }

  async observe(snapshot: InboxSnapshot): Promise<void> {
    const input = new DeliveryInput(snapshot)
    this.input = input
    await this.serial(async () => {
      if (!this.enabled || input !== this.input) return
      await input.reconcile(this.journal, this.runtime.uuid, this.now())
      if (snapshot.checkout !== undefined && input.hasCoordinated) {
        await this.runtime.dispatch?.reconcile(this.root, snapshot, this.journal, this.now(), this.runtime.uuid)
      }
      for (const turn of this.active.values()) {
        if (input.checkout === undefined) continue
        const current = input.profile(turn.row.recipient)
        if (
          !input.canDeliver(turn.row, this.journal) ||
          current?.capabilityProfile !== turn.profile.capabilityProfile ||
          turn.profile.allowedTargets.some((target) => !current.allowedTargets.includes(target))
        )
          this.abort(turn, 'shutdown')
      }
      this.changed()
      await this.pump()
    })
  }

  refresh(): Promise<void> {
    if (this.runtime.dispatch && this.input.hasCoordinated) return this.observe(this.input.snapshot)
    return this.serial(() => this.pump())
  }

  resume(): void {
    this.enabled = true
  }

  suspend(): Promise<void> {
    this.enabled = false
    this.input = emptyInput
    for (const turn of this.active.values()) this.abort(turn, 'shutdown')
    return this.serial(async () => {
      const deliveries = interruptedDeliveries(this.journal.deliveries.values(), this.now())
      if (deliveries.length) await this.journal.append({ deliveries })
      this.changed()
    })
  }

  async close(): Promise<void> {
    await this.suspend()
    // Die Beendigung begrenzt diese Wartezeit. Bis dahin kann der Worker das Kind beenden.
    await Promise.all(Array.from(this.active.values(), ({ completion }) => completion))
    await this.journal.close()
  }

  private abort(turn: ActiveTurn, cause: Stop): void {
    turn.stop ??= cause
    turn.controller.abort()
  }

  control({ id, action }: DeliveryControl): Promise<DeliveryCommandResult> {
    const active = this.active.get(id)
    if (action === 'stop' && active) {
      this.abort(active, 'user')
      // Nach der Prozessbestätigung bleibt Zeit für die Rückmeldung des Workers.
      active.grace ??= setTimeout(() => this.markUncertain(active, 'interrupted'), 5_000)
      active.grace.unref()
      return Promise.resolve({ ok: true })
    }
    return this.serial(async () => {
      const row = this.journal.deliveries.get(id)
      if (!row) return { reason: 'missing' }
      if (!this.journal.available) return { reason: 'unavailable' }
      const updated = controlledDelivery(row, action, this.now())
      if (!updated) return { reason: 'invalid-transition' }
      return this.saveChanges({ deliveries: [updated] })
    })
  }

  configure(settings: DeliverySettings): Promise<DeliveryCommandResult> {
    return this.serial(() => this.saveChanges({ settings }))
  }

  pauseThread(threadId: string, paused: boolean): Promise<DeliveryCommandResult> {
    return this.serial(async () => {
      if (
        !this.input.threads.has(threadId) &&
        ![...this.journal.deliveries.values()].some((row) => row.threadId === threadId)
      )
        return { reason: 'missing' }
      const next = new Set(this.journal.pausedThreads)
      if (paused) next.add(threadId)
      else next.delete(threadId)
      return this.saveChanges({ pausedThreads: [...next] })
    })
  }

  private async saveChanges(change: Parameters<DeliveryJournal['append']>[0]): Promise<DeliveryCommandResult> {
    if (!(await this.journal.append(change))) return { reason: 'unavailable' }
    this.changed()
    await this.pump()
    return { ok: true }
  }

  private async pump(): Promise<void> {
    const inspected = new Set<string>()
    let authChecked = false
    while (this.hasCapacity()) {
      const row = nextCandidate(
        this.journal,
        [...this.active.values()].map(({ row }) => row),
        inspected,
        this.lastThread
      )
      if (!row) return
      inspected.add(row.id)
      const refusal = this.startRefusal(row)
      if (refusal) {
        await this.set(row, refusal === 'source-changed' ? 'canceled' : 'blocked', refusal)
        continue
      }
      if (!authChecked) {
        authChecked = true
        await this.refreshAuthStatus()
      }
      await this.tryStart(row)
    }
  }

  private hasCapacity(): boolean {
    return (
      this.enabled &&
      this.input.checkout !== undefined &&
      this.journal.available &&
      !this.journal.settings.paused &&
      this.active.size < this.journal.settings.concurrent
    )
  }

  private startRefusal(row: DeliveryRecord): DeliveryReason | undefined {
    if (!this.input.canDeliver(row, this.journal)) return 'source-changed'
    return chainLimit(row, this.journal.deliveries.values(), this.journal.settings, this.now())
  }

  private async refreshAuthStatus(): Promise<void> {
    const current = await readProviderStatus(this.runtime.provider)
    if (this.authStatus === current) return
    this.authStatus = current
    this.changed()
  }

  private async tryStart(original: DeliveryRecord): Promise<void> {
    const candidate = await this.startable(original)
    if (!candidate) return
    const { row, turns, profile, source } = candidate
    // Für V2 gibt es keinen Nachweis über geerbte Startoptionen. Der Kontext kommt aus dem Verlauf.
    const bound = row.managed ? undefined : previousSession(row, this.journal.deliveries.values())
    if (!(await this.canStart(row, profile, bound))) return
    const id = bound ?? sessionIdFrom(this.runtime.uuid())
    if (!id) return
    const reservation = await this.reserve(row, id)
    if (!reservation) return
    const template = !bound ? await turnTemplate(this.runtime, this.root, profile) : undefined
    if (!(await sourceIsCurrent(this.runtime, this.root, reservation, () => this.isCurrent(reservation, profile)))) {
      await this.set(reservation, 'uncertain', 'interrupted')
      return
    }
    await this.launch(turns, reservation, profile, source, { kind: bound ? 'resume' : 'new', template })
  }

  private async canStart(row: DeliveryRecord, profile: AgentProfile, bound?: SessionId): Promise<boolean> {
    if (bound && (await this.runtime.sessionBusy?.(bound).catch(() => true))) return false
    return this.isCurrent(row, profile)
  }

  private async readyProvider(original: DeliveryRecord): Promise<AgentTurns | undefined> {
    const turns = this.runtime.provider.turns
    if (turns && this.authStatus === 'signed-in') return turns
    if (original.status !== 'blocked') await this.set(original, 'blocked', 'provider-unavailable')
    return undefined
  }

  private async startable(original: DeliveryRecord) {
    const turns = await this.readyProvider(original)
    if (!turns) return undefined
    const row = original.status === 'blocked' ? await this.set(original, 'queued') : original
    if (!row) return undefined
    const profile = this.input.profile(row.recipient)
    const source = this.input.source(row)
    if (!profile || !source || !this.isCurrent(row, profile)) return undefined
    if (profile.activation === 'manual' && !row.approved) {
      await this.set(row, 'awaiting_approval', 'manual')
      return undefined
    }
    return { row, turns, profile, source }
  }

  private isCurrent(row: DeliveryRecord, profile: AgentProfile): boolean {
    return (
      this.enabled &&
      this.input.canDeliver(row, this.journal) &&
      sameTurnProfile(profile, this.input.profile(row.recipient))
    )
  }

  private async reserve(row: DeliveryRecord, sessionId: SessionId) {
    const now = this.now()
    if (chainDeadline(row, this.journal.deliveries.values(), this.journal.settings, now) <= now) {
      await this.set(row, 'blocked', 'chain-timeout')
      return undefined
    }
    const runId = row.managed
      ? await this.runtime.dispatch?.begin(
          this.root,
          row,
          turnDeadline(row, this.journal, now).at,
          () => this.enabled && this.input.canDeliver(row, this.journal)
        )
      : this.runtime.uuid()
    if (!runId) return
    const run = { sessionId, runId }
    const saved = await this.set(
      { ...row, ...run, attempt: row.attempt + 1, firstStartedAt: row.firstStartedAt ?? now },
      'running'
    )
    return saved && { ...saved, ...run }
  }

  private async launch(
    turns: AgentTurns,
    row: Parameters<typeof prepareTurnInput>[1],
    profile: AgentProfile,
    source: Parameters<typeof prepareTurnInput>[3],
    timing: Omit<Parameters<typeof prepareTurnInput>[4], 'deadline'>
  ): Promise<void> {
    const now = this.now()
    const deadline = turnDeadline(row, this.journal, now)
    if (deadline.at <= now) {
      await this.set(row, 'blocked', 'chain-timeout')
      return
    }
    const input = prepareTurnInput(this.root, row, profile, source, { ...timing, deadline: deadline.at })
    const turn: ActiveTurn = { row, controller: new AbortController(), prefix: '', profile, deadline }
    this.lastThread = row.threadId
    this.active.set(row.id, turn)
    this.changed()
    const expire = () => {
      if (turn.stop) return
      this.abort(turn, deadline.reason)
      this.markUncertain(turn, deadline.reason)
    }
    turn.completion = withinTurnDeadline(deadline.at - now, expire, async () => {
      const collect = (candidate: TurnInput) =>
        collectWithRebuild(
          turns,
          candidate,
          turn.controller.signal,
          (chunk) => {
            if (row.managed) return
            turn.prefix = (turn.prefix + chunk).slice(0, 65_536)
            this.changed()
          },
          () => this.serial(() => this.rebuild(turn, input))
        )
      const result: TurnOutcome = row.managed
        ? ((await this.runtime.managed?.execute(
            { input, row, profile, signal: turn.controller.signal, live: () => this.isCurrent(row, profile) },
            collect
          )) ?? { reason: 'permission-required' })
        : await collect(input)
      clearTimeout(turn.grace)
      await this.serial(async () => {
        try {
          await this.finish(turn, result, profile, source.message)
        } finally {
          this.active.delete(row.id)
          this.changed()
          await this.pump()
        }
      })
    }).catch(() => undefined)
  }

  private markUncertain(turn: ActiveTurn, reason: 'timeout' | 'chain-timeout' | 'interrupted'): void {
    void this.serial(async () => {
      const current = this.journal.deliveries.get(turn.row.id)
      if (current?.status === 'running' && current.runId === turn.row.runId)
        await this.set(current, 'uncertain', reason)
    })
  }

  private async rebuild(turn: ActiveTurn, input: TurnInput): Promise<TurnInput | undefined> {
    const row = this.journal.deliveries.get(turn.row.id)
    if (!row || !this.canRebuild(row, turn, input)) return undefined
    const source = this.input.source(row)
    if (!source) return undefined
    const id = sessionIdFrom(this.runtime.uuid())
    if (!id) return undefined
    const template = await turnTemplate(this.runtime, this.root, turn.profile)
    const live = () =>
      !turn.controller.signal.aborted && this.now() < input.deadline && this.isCurrent(row, turn.profile)
    if (!(await sourceIsCurrent(this.runtime, this.root, row, live))) return undefined
    const reservation = await this.reserve(row, id)
    if (!reservation) return undefined
    turn.row = reservation
    if (!live()) return undefined
    const timing = { kind: 'new', deadline: input.deadline, template } as const
    return prepareTurnInput(this.root, reservation, turn.profile, source, timing)
  }

  private canRebuild(row: DeliveryRecord, turn: ActiveTurn, input: TurnInput): boolean {
    return (
      !row.managed &&
      row.status === 'running' &&
      row.runId === input.runId &&
      !turn.controller.signal.aborted &&
      this.isCurrent(row, turn.profile) &&
      !chainLimit(row, this.journal.deliveries.values(), this.journal.settings, this.now())
    )
  }

  private async finish(
    turn: ActiveTurn,
    outcome: TurnOutcome,
    profile: AgentProfile,
    message: InboxMessage
  ): Promise<void> {
    const row = this.journal.deliveries.get(turn.row.id)
    if (row?.status !== 'running' || row.runId !== turn.row.runId) return
    const result = await completeTurn(this.runtime, this.journal, row, turn, () => this.now(), {
      root: this.root,
      outcome,
      profile,
      message,
      profileOf: (id) => this.input.profile(id),
      live: () => this.isCurrent(row, profile)
    })
    if (result) await this.set(result.row, result.status, result.reason)
  }

  private async set(row: DeliveryRecord, status: DeliveryRecord['status'], reason?: DeliveryReason) {
    const next = transition(row, status, this.now(), reason)
    if (!next || !(await this.journal.append({ deliveries: [next] }))) {
      this.changed()
      return undefined
    }
    this.changed()
    return next
  }
}
