/**
 * Die Operationen der Kern-Erweiterungen im Hauptprozess (agenten-zugriff/24, ADR 0047): Welche es gibt, steht im
 * Katalog; hier melden laufende Erweiterungen ihre Handler an (`switchMainPlugins`) und ab, wenn sie enden. Das Tor
 * fragt `handlerFor`: Ohne Antwort ist die Erweiterung aus, global oder für diese Umgebung (`extension-off`).
 *
 * `onChange` meldet jede Änderung, nach der ein Aufrufer andere Operationen sehen kann; wer zuhört, vergleicht selbst.
 */
import { operationsOf } from '../../shared/agent-api/catalog'
import type { OperationCatalog } from '../../shared/agent-api/define-operation'
import type { AbsolutePath } from '../../shared/brands'
import { corePlugins } from '../../shared/plugins'
import type { Disposable } from '../ports/disposable'
import type { OperationHandler } from './gate'

/** Was eine laufende Erweiterung anmeldet. */
export interface OperationOffer {
  /** Je Kennung ihr Handler. */
  readonly handlers: Readonly<Record<string, OperationHandler>>
  /** Ist sie für diese Umgebung an? Ohne: für jede, solange sie läuft. */
  enabled?(environment: AbsolutePath): boolean
  /** Meldet, dass `enabled` jetzt anders antworten kann. */
  onChange?(listener: () => void): Disposable
}

export interface ContributedOperations {
  /** Alle, auch die ausgeschalteter Erweiterungen. */
  readonly operations: OperationCatalog
  add(offer: OperationOffer): Disposable
  /** Der Handler, wenn die Erweiterung läuft und für `environment` an ist; ohne Umgebung zählt nur, ob sie läuft. */
  handlerFor(operation: string, environment?: AbsolutePath): OperationHandler | undefined
  onChange(listener: () => void): Disposable
}

export function createContributedOperations(
  operations: OperationCatalog = operationsOf(corePlugins)
): ContributedOperations {
  const offers = new Set<OperationOffer>()
  const listeners = new Set<() => void>()
  const changed = (): void => {
    for (const listener of [...listeners]) listener()
  }
  return {
    operations,
    add(offer) {
      offers.add(offer)
      const watched = offer.onChange?.(changed)
      changed()
      return {
        dispose() {
          if (!offers.delete(offer)) return
          watched?.dispose()
          changed()
        }
      }
    },
    handlerFor(operation, environment) {
      const offer = [...offers].find(({ handlers }) => Object.hasOwn(handlers, operation))
      if (environment !== undefined && offer?.enabled?.(environment) === false) return undefined
      return offer?.handlers[operation]
    },
    onChange(listener) {
      // Je Anmeldung ein eigener Eintrag, auch für dieselbe Funktion.
      const entry = () => listener()
      listeners.add(entry)
      return { dispose: () => void listeners.delete(entry) }
    }
  }
}
