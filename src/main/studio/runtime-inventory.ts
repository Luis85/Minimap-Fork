import { randomUUID } from 'node:crypto'
import type { AbsolutePath } from '../../shared/brands'
import type { ProvidersCheckStatus } from '../../shared/agent-provider'
import { targets } from '../../shared/provider-settings'
import type { LocalEvents } from '../page/local-events'

type Kind = 'terminal' | 'host' | 'session' | 'workflow'
type Outcome = 'ended' | 'unknown'
type Availability = 'registered' | 'unavailable' | 'ready' | 'signed-out' | 'checking'
interface Instance {
  instance: string
  kind: Kind
  owner: string
  environment: AbsolutePath | undefined
  state: 'running' | 'waiting' | Outcome
}

// Nur der aktuelle Start je fachlichem Schlüssel. Späte Endmeldungen eines
// Vorgängers dürfen einen neu gestarteten Prozess nicht mehr erreichen.
function instances() {
  const active = new Map<string, Instance>()
  const recent = new Map<string, Instance>()
  let closed = false

  function finish(key: string, outcome: Outcome, expected?: Instance) {
    const row = active.get(key)
    if (!row || (expected && row !== expected)) return
    active.delete(key)
    recent.set(key, { ...row, state: outcome })
    if (recent.size > 256) recent.delete(recent.keys().next().value ?? '')
  }

  function start(key: string, kind: Kind, owner: string, environment?: AbsolutePath) {
    if (closed) return () => {}
    recent.delete(key)
    const row: Instance = { instance: randomUUID(), kind, owner, environment, state: 'running' }
    active.set(key, row)
    return (outcome: Outcome) => finish(key, outcome, row)
  }

  function resume(key: string) {
    const row = active.get(key)
    if (row) row.state = 'running'
    else {
      const previous = recent.get(key)
      if (previous) start(key, previous.kind, previous.owner, previous.environment)
    }
  }

  return {
    active,
    start,
    finish,
    resume,
    read(environment?: AbsolutePath) {
      return [...active.values(), ...recent.values()]
        .filter((row) => row.environment === environment)
        .map((row) => ({ ...row }))
    },
    close() {
      closed = true
      active.clear()
      recent.clear()
    }
  }
}

function followSessions(events: Pick<LocalEvents, 'on'>, store: ReturnType<typeof instances>) {
  const keyOf = (p: { kind: string; sessionId: string }) => `session:${p.kind}:${p.sessionId}`
  return [
    events.on('session.status-changed', ({ payload: p }) => {
      const key = keyOf(p)
      if (p.status === 'free') return store.finish(key, 'ended')
      if (!store.active.has(key))
        store.start(key, 'session', p.provider ?? (p.kind === 'cli' ? 'claude' : 'unknown'), p.environment)
      const row = store.active.get(key)
      if (row) {
        row.environment = p.environment ?? row.environment
        row.state = p.status === 'needs-you' ? 'waiting' : 'running'
      }
    }),
    events.on('session.run-finished', ({ payload }) =>
      store.finish(keyOf(payload), payload.result === 'unknown' ? 'unknown' : 'ended')
    ),
    events.on('session.ended', ({ payload }) => store.finish(keyOf(payload), 'ended'))
  ]
}

function followWorkflows(events: Pick<LocalEvents, 'on'>, store: ReturnType<typeof instances>) {
  const keyOf = (run: string) => `workflow:${run}`
  return [
    events.on('workflow.run-started', ({ payload }) => {
      const key = keyOf(payload.run)
      if (!store.active.has(key)) store.start(key, 'workflow', payload.workflow, payload.environment)
    }),
    events.on('workflow.run-waiting', ({ payload }) => {
      const row = store.active.get(keyOf(payload.run))
      if (row) row.state = 'waiting'
    }),
    events.on('workflow.run-resumed', ({ payload }) => store.resume(keyOf(payload.run))),
    events.on('workflow.run-ended', ({ payload }) => {
      if (payload.outcome !== 'rejected')
        store.finish(keyOf(payload.run), payload.outcome === 'unknown' ? 'unknown' : 'ended')
    })
  ]
}

/** Eine Sicht je App-Start. Ohne Umgebung sind nur prozessweite Einträge sichtbar.
 * Die Registrierung eines Anbieters belegt weder seine Anmeldung noch einen Lauf. */
export function createRuntimeInventory(events: Pick<LocalEvents, 'on'>, registered: readonly string[], host: boolean) {
  const providers = new Map<string, Availability>()
  for (const { instanceId } of Object.values(targets)) providers.set(instanceId, 'unavailable')
  for (const id of registered) providers.set(id, 'registered')
  const store = instances()
  const stops = [...followSessions(events, store), ...followWorkflows(events, store)]
  const observer = (kind: 'terminal' | 'host') => (id: string, environment?: AbsolutePath) =>
    store.start(`${kind}:${id}`, kind, kind, environment)
  return {
    terminal: observer('terminal'),
    host: observer('host'),
    checked(status: ProvidersCheckStatus) {
      for (const { id, state } of status.providers) if (providers.has(id)) providers.set(id, state)
    },
    read(environment?: AbsolutePath) {
      return {
        providers: Array.from(providers, ([id, availability]) => ({ id, availability })),
        host,
        instances: store.read(environment)
      }
    },
    dispose() {
      for (const stop of stops.splice(0)) stop()
      providers.clear()
      store.close()
    }
  }
}
