/**
 * Ein gescheitertes Schreiben kleiner Dateien des Profils, wie es die Ports melden: der Grund für den Aufrufer und dazu der
 * Fehlercode des Systems, damit im Protokoll „Platte voll“ (`ENOSPC`) von „Zugriff verweigert“ (`EACCES`, `EBUSY`) zu
 * unterscheiden ist. Nie die Meldung des Systems, denn sie nennt den Pfad.
 */
export interface WriteFailure {
  readonly reason: 'write-failed'
  /** Fehlt, wenn nicht das System ablehnte, etwa bei einer Datei neuerer Fassung. */
  readonly code?: string
}

/** Was ins Protokoll gehört, etwa `write-failed (ENOSPC)`; mehr weiß es über den Fehler nicht. */
export const withCode = (what: string, failure: { readonly reason: string; readonly code?: string }): string =>
  failure.code === undefined ? what : `${what} (${failure.code})`
