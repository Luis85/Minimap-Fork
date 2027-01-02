/**
 * Meldet, was sich an Arbeitsständen änderte (remote-control/239): neuer Inhalt und entzogene Rechte. Gemeldet wird
 * erst, was gespeichert ist; eine abgelehnte Änderung und ein bloßer Vorschlag melden nichts.
 */
import { sessionIdFrom, type SessionId } from '../../shared/brands'
import type { Recipient } from '../../shared/work-contexts/access'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import type { Disposable } from '../ports/disposable'

export interface ContextChange {
  kind: 'content' | 'access-revoked'
  environment: string
  id: string
  /** Die Session, deren Agent schrieb. */
  session?: SessionId | undefined
}

export function contextChanges() {
  const listeners = new Set<(change: ContextChange) => void>()
  return {
    onChanged(listener: (change: ContextChange) => void): Disposable {
      listeners.add(listener)
      return { dispose: () => void listeners.delete(listener) }
    },
    /** Dieselbe Methode; hat sie gewirkt, hören es die Zuhörer. `effective` sagt es, wenn der Erfolg allein nicht genügt. */
    telling<A extends unknown[], T>(
      kind: ContextChange['kind'],
      work: (environment: string, id: string, ...args: A) => Promise<WorkContextAccess<T>>,
      { by, effective = () => true }: { by?: Recipient; effective?: (value: T, ...args: A) => boolean } = {}
    ) {
      const session = by?.kind === 'agent' ? sessionIdFrom(by.session) : undefined
      return async (environment: string, id: string, ...args: A): Promise<WorkContextAccess<T>> => {
        const reply = await work(environment, id, ...args)
        if ('value' in reply && effective(reply.value, ...args))
          for (const listener of listeners) listener({ kind, environment, id, ...(session && { session }) })
        return reply
      }
    }
  }
}
