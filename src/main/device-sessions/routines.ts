import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { routineKey, routineRunKey } from '../../shared/contract/events/workflow'
import { createStateSource } from '../page/state-source'
import type { CoreEvent } from '../../shared/contract/events'
import type { RoutineOrder, RoutineReply, RoutineRun } from '../../shared/remote/routines'
import { hasCredentials } from '../../shared/util/credentials'
import type { EventSink } from '../ports/event-sink'
import type { ProfileDocument } from '../ports/profile-document'
import { routineStore, type StoredRoutine } from './routine-store'
import { routineTurn, type TurnParts, type Outcome } from './routine-turn'
import type { WakeFeed } from './sources'

interface Parts extends TurnParts {
  file: ProfileDocument
  events: EventSink
  feed: Pick<WakeFeed, 'every'> | undefined
  open(): readonly AbsolutePath[]
}
const eventData = v.object({
  environment: v.string(),
  ticket: v.optional(v.string()),
  feature: v.optional(v.string()),
  epic: v.optional(v.string())
})
type Action = RoutineOrder['action']
const storage = { reason: 'storage' } as const
const conflict = { reason: 'conflict' } as const
export type RoutineService = ReturnType<typeof createRoutines>

export function createRoutines(parts: Parts) {
  const changes = createStateSource<[]>()
  const store = routineStore(parts.file, changes.emit)
  const active = new Map<string, AbortController>()
  let disposed = false
  const open = (root: AbsolutePath) => !disposed && parts.open().includes(root)
  // Ein unterbrochener Start bleibt im Protokoll und wird nie automatisch wiederholt.
  store.recover()
  const unsaved = new Set<string>()

  function finish(id: string, runId: string, outcome: Outcome) {
    const rows = store.read()
    const row = rows?.find((item) => item.id === id)
    const run = row?.runs[0]
    if (!rows) {
      unsaved.add(id)
      changes.emit()
      return
    }
    if (!row || !run || run.id !== runId) return
    Object.assign(run, outcome, { ended: Date.now() })
    if (!store.write(rows)) {
      unsaved.add(id)
      changes.emit()
      return
    }
    if (outcome.status === 'done') {
      parts.events.publish('routine.completed', {
        environment: row.root,
        routine: v.parse(routineKey, id),
        run: v.parse(routineRunKey, runId)
      })
    }
  }

  async function execute(row: StoredRoutine, run: RoutineRun, data: string, control: AbortController) {
    const { root, config, id } = row
    const signal = control.signal
    const timeout = setTimeout(() => control.abort(), 10 * 60_000)
    let result: Outcome
    try {
      result = await routineTurn(parts, { root, config, run, data, signal, current: () => open(root) })
    } catch {
      result = { status: 'failed' }
    } finally {
      clearTimeout(timeout)
      active.delete(id)
    }
    finish(id, run.id, signal.aborted || !open(root) ? { status: 'interrupted' } : result)
  }

  function start(rows: StoredRoutine[], row: StoredRoutine, source: RoutineRun['source'], data = '', day?: string) {
    if (!open(row.root) || active.has(row.id) || unsaved.has(row.id)) return conflict
    const run: RoutineRun = {
      id: randomUUID(),
      source,
      revision: row.revision,
      agent: row.config.agent,
      started: Date.now(),
      status: 'running'
    }
    if (day) row.day = day
    row.runs = [run, ...row.runs].slice(0, 10)
    if (!store.write(rows)) return storage
    const control = new AbortController()
    active.set(row.id, control)
    void execute(row, run, data, control)
    return store.list(rows, row.root)
  }

  function order(root: AbsolutePath, action: Action): RoutineReply {
    if (!open(root)) return { reason: 'unavailable' }
    const rows = store.read()
    if (!rows) return storage
    if (action.kind === 'list') {
      const shown = store.list(rows, root)
      for (const item of shown.rows) {
        const run = item.runs[0]
        if (run && unsaved.has(item.id)) run.status = 'storage'
      }
      return shown
    }
    const target = action.kind === 'save' ? action.previous : action
    const row = rows.find((item) => item.root === root && item.id === target?.id)
    if (target && (!row || row.revision !== target.revision || active.has(row.id))) return conflict
    if (action.kind === 'save') {
      const { config } = action
      if (hasCredentials(JSON.stringify(config))) return { reason: 'invalid' }
      if (row) {
        row.config = config
        row.revision++
      } else {
        if (rows.filter((item) => item.root === root).length >= 20) return { reason: 'limit' }
        rows.push({ id: randomUUID(), root, config, revision: 1, runs: [] })
      }
    } else if (row) {
      if (action.kind === 'run') return start(rows, row, 'manual')
      if (action.kind === 'remove') {
        rows.splice(rows.indexOf(row), 1)
        unsaved.delete(row.id)
      } else {
        row.config.enabled = !row.config.enabled
        row.revision++
      }
    }
    return store.write(rows) ? store.list(rows, root) : storage
  }

  function tick() {
    if (!parts.open().length) return
    const now = new Date()
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-')
    const time = now.toTimeString().slice(0, 5)
    const rows = store.read() ?? []
    for (const row of rows) {
      const { config } = row
      if (config.enabled && config.trigger === 'daily' && config.time === time && row.day !== day)
        start(rows, row, 'daily', '', day)
    }
  }
  function hear({ name, payload }: CoreEvent) {
    if (name !== 'ticket.created' && name !== 'feature.completed' && name !== 'epic.completed') return
    const parsed = v.safeParse(eventData, payload)
    if (!parsed.success) return
    const { environment, ticket, feature, epic } = parsed.output
    const rows = store.read() ?? []
    for (const row of rows) {
      if (row.root === environment && row.config.enabled && row.config.trigger === name)
        start(rows, row, name, ticket ?? feature ?? epic ?? '')
    }
  }
  const stop = parts.feed?.every(hear)
  const timer = setInterval(tick, 15000)
  return {
    order,
    onChanged: changes.on,
    dispose() {
      disposed = true
      clearInterval(timer)
      stop?.()
      for (const control of active.values()) control.abort()
    }
  }
}
