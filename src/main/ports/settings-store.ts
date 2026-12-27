import type { SettingChange, SettingKey, SettingValues } from '../../shared/settings'
import type { StoredFailure } from './stored-content'

type Failure = { readonly reason: StoredFailure }
/** Warum eine Änderung nicht steht: die Datei, oder die Einstellungsschicht nahm sie nicht an (`refused`). */
type Saved = { readonly reason: StoredFailure | 'refused' } | undefined

/** Ein bereits geladener Stand genügt für den synchronen Sprach- und Menüstart.
 * Jede Änderung gilt genau einem Schlüssel. Erst nach Bestätigung folgt die nächste. */
export interface SettingsStore {
  /** `kept`: was trotz des Grunds gilt, weil es an einer anderen Stelle liegt (app-rahmen/120). */
  load():
    | { values: SettingValues; invalid: readonly SettingKey[] }
    | (Failure & { readonly kept?: Partial<SettingValues> })
  save(change: SettingChange): Saved | Promise<Saved>
  /** Hört Änderungen, die nicht über `save` kamen. Ohne die Methode gibt es keine. */
  follow?(listener: (change: SettingChange) => void): void
}

/** Die alte Datei, wie sie dasteht: die Quelle des Umzugs in die Einstellungsschicht (app-rahmen/120, A28). */
export interface SettingsSource {
  /** Ungeprüft und mit unbekannten Schlüsseln; `undefined` ohne Datei. */
  stored(): { readonly values: Readonly<Record<string, unknown>> | undefined } | Failure
  /**
   * Legt vor dem Schritt `version` eine Kopie daneben, mit dem, was `part` aus der Datei nimmt: Der Rest kann Geheimnisse
   * im Klartext enthalten. Eine vorhandene Kopie bleibt; sie zeigt den ältesten Stand.
   */
  backUp(
    version: number,
    part: (stored: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>>
  ): Failure | undefined
}
