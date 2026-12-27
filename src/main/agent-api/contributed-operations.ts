/**
 * Die Operationen der Kern-Erweiterungen im Hauptprozess (agenten-zugriff/24, ADR 0047): Welche es gibt, steht im
 * Katalog; hier melden laufende Erweiterungen ihre Handler an (`switchMainPlugins`) und ab, wenn sie enden. Das Tor
 * fragt `handlerFor`: Ohne Antwort ist die Erweiterung aus, global oder für diese Umgebung (`extension-off`).
 *
 * Hier steht auch, welche Erweiterungen selbst rufen dürfen und was (agenten-zugriff/48): Jede laufende meldet Kennung und
 * `calls` an, auch wenn sie keine Operation beiträgt. Abgeschaltet steht sie hier nicht und erreicht das Tor nicht.
 *
 * `onChange` meldet jede Änderung, nach der ein Aufrufer andere Operationen sehen kann; wer zuhört, vergleicht selbst.
 */
import { operationsOf } from '../../shared/agent-api/catalog'
import type { OperationCatalog } from '../../shared/agent-api/define-operation'
import type { AbsolutePath } from '../../shared/brands'
import { corePluginsWithContract } from '../../shared/plugins/contracts'
import type { Disposable } from '../ports/disposable'
import type { AnyOperationHandler } from './gate'

/** Was eine laufende Erweiterung anmeldet. */
export interface OperationOffer {
  /**
   * Wer sie ist und welche Operationen des Katalogs sie ruft. `id` nennt die Instanz: Aus einem Ordner trägt sie dessen
   * Zusatz (`<id>.<scope>`), damit zwei gleichnamige nie die Rechte der anderen bekommen.
   */
  readonly extension?: {
    readonly id: string
    readonly calls: readonly string[]
    /** Darf sie hier rufen, ohne Umgebung für das ganze Profil? Ohne gilt `enabled`. */
    appliesIn?(environment: AbsolutePath | undefined): boolean
  }
  /** Je Kennung ihr Handler. */
  readonly handlers: Readonly<Record<string, AnyOperationHandler>>
  /** Ist sie für diese Umgebung an? Ohne: für jede, solange sie läuft. */
  enabled?(environment: AbsolutePath): boolean
  /** Meldet, dass `enabled` jetzt anders antworten kann. */
  onChange?(listener: () => void): Disposable
  /** Was die Anweisung des Servers `minimap` in dieser Umgebung über sie sagt; ohne nichts. */
  instructions?(environment: AbsolutePath): string | undefined
}

export interface ContributedOperations {
  /** Alle, auch die ausgeschalteter Erweiterungen. */
  readonly operations: OperationCatalog
  add(offer: OperationOffer): Disposable
  /** Der Handler, wenn die Erweiterung läuft und für `environment` an ist; ohne Umgebung zählt nur, ob sie läuft. */
  handlerFor(operation: string, environment?: AbsolutePath): AnyOperationHandler | undefined
  /** Die Kennung der laufenden Erweiterung, die diese Operation beiträgt. */
  extensionOf(operation: string): string | undefined
  /**
   * Was die Instanz `extension` rufen darf, wenn sie läuft und für `environment` gilt; ohne Umgebung: für das ganze Profil.
   * `undefined`: Sie ist aus.
   */
  callsOf(extension: string, environment?: AbsolutePath): readonly string[] | undefined
  onChange(listener: () => void): Disposable
  /** Die Sätze der für `environment` eingeschalteten Erweiterungen, die eine der Operationen `ids` anbieten. */
  instructionsFor(environment: AbsolutePath, ids: readonly string[]): string[]
}

const mayCall = ({ extension, enabled }: OperationOffer, environment: AbsolutePath | undefined): boolean =>
  extension?.appliesIn?.(environment) ?? (environment === undefined || enabled?.(environment) !== false)

export function createContributedOperations(
  operations: OperationCatalog = operationsOf(corePluginsWithContract)
): ContributedOperations {
  const offers = new Set<OperationOffer>()
  const listeners = new Set<() => void>()
  const changed = (): void => {
    for (const listener of [...listeners]) listener()
  }
  const offering = (operation: string) => [...offers].find(({ handlers }) => Object.hasOwn(handlers, operation))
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
    extensionOf: (operation) => offering(operation)?.extension?.id,
    callsOf: (id, environment) =>
      [...offers].find((offer) => offer.extension?.id === id && mayCall(offer, environment))?.extension?.calls,
    handlerFor(operation, environment) {
      const offer = offering(operation)
      if (environment !== undefined && offer?.enabled?.(environment) === false) return undefined
      return offer?.handlers[operation]
    },
    instructionsFor: (environment, ids) =>
      [...offers].flatMap((offer) => {
        const seen = ids.some((id) => Object.hasOwn(offer.handlers, id)) && offer.enabled?.(environment) !== false
        const text = seen ? offer.instructions?.(environment) : undefined
        return text ? [text] : []
      }),
    onChange(listener) {
      // Je Anmeldung ein eigener Eintrag, auch für dieselbe Funktion.
      const entry = () => listener()
      listeners.add(entry)
      return { dispose: () => void listeners.delete(entry) }
    }
  }
}
