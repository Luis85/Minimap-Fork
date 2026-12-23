/**
 * Die Vorkommnisse, für die eine Aktivierung noch keinen Lauf gestartet hat (workflows/74). Sie stehen mit dem Cursor in
 * derselben Ablage: Was wartet, geht mit der App nicht verloren, und was hier gestrichen ist, startet nie wieder.
 */
import type { EngineValues } from '../../../shared/workflows/engine'
import { pullOf } from '../../../shared/workflows/trigger-events'
import type { Trigger } from '../../../shared/workflows/triggers'
import type { Update } from './events'
import type { Activation } from './storage'

export type Deferred = NonNullable<Activation['deferred']>[number]

/** Mehr wartet nicht; danach setzt die Aktivierung aus, statt etwas fallen zu lassen. */
const MOST = 100

/** Nur Werte, nie die Nutzlast: Beim Start zählt, was der Auslöser zuordnet. */
export function deferredOf(event: Update['events'][number], values: EngineValues): Deferred {
  const pull = event.signal && pullOf(event.signal)
  const { key, lineage, promised } = event
  return { key, lineage, values, ...(pull && { pull }), ...(promised && { promised }) }
}

/**
 * Was nach neuen Vorkommnissen wartet. Je Pull Request bleibt nur das jüngste: Der Lauf liest ohnehin dessen
 * aktuellen Stand. Auch ein Zeitplan und eine Kurzform mit Stempel meinen den Stand von jetzt; nur zugesagte
 * Nachholtermine bleiben und starten nacheinander, der nächste Termin nach ihnen. `undefined`: zu viele.
 */
export function queued(row: Pick<Activation, 'deferred'>, trigger: Trigger, fresh: Deferred[]): Deferred[] | undefined {
  if (!fresh.length) return row.deferred ?? []
  const each = trigger.kind === 'event' || trigger.kind === 'completion'
  const next = (row.deferred ?? []).filter(({ promised }) => each || promised)
  for (const item of fresh) {
    const older = next.findIndex(({ pull }) => pull && pull.number === item.pull?.number)
    if (older >= 0) next.splice(older, 1)
    next.push(item)
  }
  // Ein Zeitplan sagt bis zu 100 Termine auf einmal zu (`limit`); daneben ist noch Platz für die nächsten.
  return next.length <= (each ? MOST : 2 * MOST) ? next : undefined
}

export const without = (row: Pick<Activation, 'deferred'>, item: Deferred) =>
  (row.deferred ?? []).filter(({ key }) => key !== item.key)
