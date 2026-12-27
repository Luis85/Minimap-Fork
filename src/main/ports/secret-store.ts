/**
 * Port „Schlüsselbund“ (app-rahmen/123, E4, E134): Er nimmt einen Wert und gibt einen Verweis; nur der Verweis darf in
 * eine Datei. Umgesetzt in `adapters/app-data/secret-store.ts`, der Ersatz ist `tests/fakes/secret-store.ts`; beide
 * bestehen `tests/secret-store/conformance.ts`.
 *
 * Ohne Schlüsselbund des Systems antworten `put` und `read` mit `unavailable`. Kein Aufruf wirft, und kein Grund und kein
 * Eintrag im Protokoll nennt den Wert.
 */
import type { SecretFailure, SecretRef } from '../../shared/setting-definitions/secret'

export interface SecretStore {
  /** Legt den Wert unter einem neuen Verweis ab; ein älterer bleibt, bis `remove` ihn entfernt. */
  put(value: string): Promise<{ readonly ref: SecretRef } | { readonly reason: SecretFailure }>
  /** Der Wert, nur für den Kern selbst. `missing`: Unter dem Verweis liegt nichts. */
  read(ref: SecretRef): Promise<{ readonly value: string } | { readonly reason: SecretFailure | 'missing' }>
  /** Ob unter dem Verweis etwas liegt, ohne es zu öffnen: So fragt das System den Nutzer nicht nach dem Zugriff. */
  has(ref: SecretRef): boolean
  /** Entfernt den Wert, auch ohne Schlüsselbund. Ein unbekannter Verweis ist kein Fehler. */
  remove(ref: SecretRef): { readonly reason: 'failed' } | undefined
}
