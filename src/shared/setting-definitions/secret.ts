/**
 * Was von einem Geheimnis außerhalb des Schlüsselbunds steht (app-rahmen/123, E82, E134): der Verweis in der Datei der
 * Einstellungen, „gesetzt“ oder „nicht gesetzt“ als Antwort und das Ergebnis eines Umzugs. Der Wert steht nie dabei.
 */
import * as v from 'valibot'
import type { Refused } from '../file-problem'

/** Der Verweis in der Datei. Er ist zufällig und sagt nichts über den Wert. */
export const secretRefSchema = v.strictObject({ secret: v.pipe(v.string(), v.uuid()) })
export type SecretRef = v.InferOutput<typeof secretRefSchema>

/**
 * Was jede Tür über ein Geheimnis erfährt. `invalid`: In der Datei steht etwas, das zu keinem Wert im Schlüsselbund
 * führt, oder die Datei lässt sich gerade nicht lesen; es gilt als nicht gesetzt.
 */
export interface SecretReading {
  readonly secret: 'set' | 'unset'
  readonly invalid?: true
}

/** `unavailable`: Es gibt keinen Schlüsselbund, etwa unter Linux ohne Anzeige. `failed`: Speichern oder Lesen scheiterte. */
export type SecretFailure = 'unavailable' | 'failed'

/**
 * Was aus Geheimnissen im Klartext wurde. Mit `unavailable` und `failed` ist nichts umgezogen, der alte Wert liegt
 * unverändert da. `plaintext-left`: Die Werte gelten aus dem Schlüsselbund, der Klartext liegt aber noch da, weil er sich
 * nicht entfernen ließ (der nächste Lauf holt es nach) oder weil er vom abgelegten Wert abweicht.
 */
export type SecretMoveResult = { readonly moved: true } | Refused<SecretFailure | 'plaintext-left'>
