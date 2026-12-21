import type { AbsolutePath } from '../../shared/brands'
import type { PrBatch, PrBinding, PrOutcome, PrPreview, PrRefusal } from '../../shared/autopilot/pull-request'
import { occupiedSlots } from '../../shared/autopilot/slots'
import { ticketsToStart, type WatchFacts } from '../../shared/autopilot/watch'
import type { UnattendedStartOutcome } from '../../shared/autopilot/unattended-start'
import { selectedSettings } from './start-selection'
import type { TicketStartSettings } from './start-ticket'

type Scope = { binding: PrBinding; paths: string[]; verify: (path: string, hash: string) => Promise<boolean> }
type Check = () => Promise<Scope | PrRefusal>

export function planSelection(scope: Scope, facts: WatchFacts): PrPreview {
  if (facts.config.on) return { reason: 'busy' }
  if (facts.memory.paused) return { reason: 'inactive' }
  const { queue, config } = facts
  const free = Math.max(0, config.concurrency - occupiedSlots(facts))
  const allowed = new Map<string, (typeof queue.pickable)[number]>(
    queue.pickable.filter((x) => !x.worktree && x.ticket.status === 'ready-for-agent').map((x) => [x.ticket.path, x])
  )
  const tickets = [...new Set(scope.paths)].map((path) => {
    const item = allowed.get(path)
    if (!item) return { path, title: path, hash: '-', eligible: false }
    // Die Begrenzung auf einen Kandidaten prüft die Sperren, ohne andere Tickets des Ordners zu wählen.
    const eligible = ticketsToStart({
      ...facts,
      config: { ...config, on: true },
      queue: { ...queue, pickable: [item] }
    }).includes(path)
    return { path, title: item.ticket.title, hash: item.ticket.hash, eligible }
  })
  return { binding: scope.binding, tickets, free }
}

function validSelection(plan: PrPreview, batch: PrBatch): PrRefusal | undefined {
  if ('reason' in plan) return plan
  if (!sameBinding(plan.binding, batch.binding)) return { reason: 'stale' }
  if (batch.tickets.length > plan.free) return { reason: 'capacity' }
  if (new Set(batch.tickets.map((t) => t.path)).size !== batch.tickets.length) return { reason: 'blocked' }
  const candidates = new Map(plan.tickets.filter((t) => t.eligible).map((t) => [t.path, t.hash]))
  if (!batch.tickets.every((t) => candidates.get(t.path) === t.hash)) return { reason: 'stale' }
  return
}

function sameBinding(a: PrBinding, b: PrBinding) {
  return a.id === b.id && a.contextId === b.contextId && a.branch === b.branch && a.head === b.head
}

export function createPrSelection(
  factsOf: (env: AbsolutePath) => Promise<(() => WatchFacts) | undefined>,
  launch: (
    env: AbsolutePath,
    ticket: string,
    options: { manual: boolean; settings: TicketStartSettings }
  ) => Promise<UnattendedStartOutcome>
) {
  return async function select(env: AbsolutePath, check: Check, batch?: PrBatch): Promise<PrPreview | PrOutcome> {
    const scope = await check()
    if ('reason' in scope) return scope
    if (batch) {
      if (!sameBinding(scope.binding, batch.binding)) return { reason: 'stale' }
      for (const row of batch.tickets)
        if (!scope.paths.includes(row.path) || !(await scope.verify(row.path, row.hash))) return { reason: 'stale' }
    }
    const facts = (await factsOf(env))?.()
    if (!facts) return { reason: 'unavailable' }
    const plan = planSelection(scope, facts)
    if (!batch) return plan
    const refusal = validSelection(plan, batch)
    if (refusal) return refusal
    const tasks = batch.tickets.map(({ path, hash }) => {
      const settings = selectedSettings(path, facts.queue, facts.config, async () => {
        const fresh = await check()
        if ('reason' in fresh || !sameBinding(fresh.binding, scope.binding) || !fresh.paths.includes(path)) return
        if (!(await fresh.verify(path, hash))) return
        const current = (await factsOf(env))?.()
        if (!current || current.config.on || current.memory.paused) return
        return current.queue
      })
      if (!settings) return
      // launch reserviert den Pfad synchron vor dem ersten await.
      return launch(env, path, { manual: true, settings: { ...settings, pullRequest: scope.binding } })
    })
    const started: string[] = [],
      failed: string[] = []
    const results = await Promise.all(tasks)
    results.forEach((result, index) => {
      const list = result && !('reason' in result) ? started : failed
      list.push(batch.tickets[index]!.path)
    })
    return { started, failed }
  }
}
