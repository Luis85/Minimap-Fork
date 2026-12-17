/**
 * Der Port `InteractionStore` als Ersatz im Speicher (agent-driven-interactions/06),
 * ohne Datei und ohne Quarantäne. Er besteht dieselbe Konformitätssuite wie der
 * Adapter (`tests/interaction-store/conformance.ts`). `memory` überlebt `restart`
 * wie die Datei das Beenden der App; `fail(true)` lässt jedes Schreiben mit
 * `unavailable` scheitern, ohne etwas zu ändern.
 */
import type {
  AnswerWrite,
  CheckpointWrite,
  DeliveryJob,
  InteractionStore,
  PendingDelivery,
  Restored
} from '@src/main/ports/interaction-store'
import { sameJson } from '@src/shared/interactions/canonical-json'
import { readCheckpointView, readStoredInteraction } from '@src/shared/interactions/checkpoint'
import { acknowledge } from '@src/shared/interactions/delivery'

interface Entry {
  restored: Restored
  jobs: DeliveryJob[]
}

export interface InteractionStoreFake {
  store: InteractionStore
  /** Ein neuer Speicher über denselben Daten. */
  restart(): InteractionStore
  /** Lässt Schreiben scheitern (`true`) oder wieder gelingen. */
  fail(on: boolean): void
}

export function memoryInteractionStore(now: () => number = Date.now): InteractionStoreFake {
  const memory = new Map<string, Map<string, Entry>>()
  let failing = false

  const entries = (environment: string): Map<string, Entry> => {
    const found = memory.get(environment)
    if (found) return found
    const made = new Map<string, Entry>()
    memory.set(environment, made)
    return made
  }
  const copy = <T>(value: T): T => structuredClone(value)

  function pendingOf(environment: string): PendingDelivery[] {
    return [...entries(environment).values()].flatMap(({ restored, jobs }) =>
      jobs
        .filter((job) => job.state === 'stored')
        .flatMap((job) => {
          const event = restored.interaction.events[job.sequence - 1]
          return event ? [copy({ job, event })] : []
        })
    )
  }

  /** Prüft einen Stand wie der Adapter: gültig, auf der Basis, Ereignisse nur angehängt, Bestätigung unverändert. */
  function check(environment: string, write: CheckpointWrite): 'invalid' | 'conflict' | Entry | undefined {
    const interaction = readStoredInteraction(copy(write.interaction))
    if (!interaction || !readCheckpointView(copy(write.view))) return 'invalid'
    const entry = entries(environment).get(interaction.id)
    const known = entry?.restored.interaction
    if ((known?.revision ?? 0) !== write.base || interaction.revision < write.base) return 'conflict'
    if (interaction.acknowledged !== (known?.acknowledged ?? 0)) return 'conflict'
    const kept = (known?.events ?? []).every((event, index) => sameJson(event, interaction.events[index]))
    return kept ? entry : 'conflict'
  }

  function put(environment: string, write: CheckpointWrite, jobs: DeliveryJob[]): number {
    const savedAt = now()
    const restored = { interaction: copy(write.interaction), view: copy(write.view), savedAt }
    entries(environment).set(write.interaction.id, { restored, jobs })
    return savedAt
  }

  const store: InteractionStore = {
    load: (environment) => ({
      interactions: [...entries(environment).values()].map(({ restored }) => copy(restored)),
      pending: pendingOf(environment),
      losses: []
    }),
    latest(environment, id) {
      const entry = entries(environment).get(id)
      return entry ? { ...copy(entry.restored), losses: [] } : { reason: 'missing' }
    },
    pending: pendingOf,
    save(environment, write) {
      if (failing) return { reason: 'unavailable' }
      const entry = check(environment, write)
      if (typeof entry === 'string') return { reason: entry }
      return { savedAt: put(environment, write, entry?.jobs ?? []) }
    },
    commit(environment, write: AnswerWrite) {
      if (failing) return { reason: 'unavailable' }
      const known = entries(environment).get(write.interaction.id)
      const earlier = known?.restored.interaction.events.find((event) => event.eventId === write.event.eventId)
      const job = known?.jobs.find((item) => item.eventId === write.event.eventId)
      if (earlier && job)
        return sameJson(earlier, write.event) ? { job: copy(job), repeated: true } : { reason: 'conflict' }
      const entry = check(environment, write)
      if (typeof entry === 'string') return { reason: entry }
      const recipient = write.recipient.length > 0 && write.recipient.length <= 200
      if (!sameJson(write.interaction.events.at(-1), write.event) || !recipient) return { reason: 'invalid' }
      const { interactionId, eventId, sequence } = write.event
      const made: DeliveryJob = {
        interactionId,
        eventId,
        sequence,
        recipient: write.recipient,
        state: 'stored',
        attempts: 0,
        storedAt: now()
      }
      put(environment, write, [...(entry?.jobs ?? []), made])
      return { job: copy(made), repeated: false }
    },
    markAttempt(environment, id, eventId) {
      const job = entries(environment)
        .get(id)
        ?.jobs.find((item) => item.eventId === eventId)
      if (!job) return { reason: 'missing' }
      if (failing) return { reason: 'unavailable' }
      if (job.state === 'stored') Object.assign(job, { attempts: job.attempts + 1, lastAttemptAt: now() })
      return copy(job)
    },
    acknowledge(environment, id, through) {
      const entry = entries(environment).get(id)
      if (!entry) return { reason: 'missing' }
      const acked = acknowledge(entry.restored.interaction, through)
      if ('reason' in acked) return { reason: acked.reason === 'conflict' ? 'conflict' : 'invalid' }
      if (failing) return { reason: 'unavailable' }
      const delivered = entry.jobs.filter((job) => job.state === 'stored' && job.sequence <= through)
      for (const job of delivered) Object.assign(job, { state: 'delivered', deliveredAt: now() })
      entry.restored = { ...entry.restored, interaction: acked }
      return { delivered: copy(delivered), interaction: copy(acked) }
    }
  }

  return { store, restart: () => store, fail: (on) => (failing = on) }
}
