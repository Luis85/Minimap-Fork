import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/** So lange wartet ein Start auf einen anderen, der gerade dran ist; das Anfordern selbst dauert Millisekunden. */
const TURN_WITHIN_MS = 5_000

/**
 * Lässt Starts mit demselben Profil einzeln durch `run` (agenten-zugriff/33). Electrons Einzelinstanz ist unter Linux
 * nicht atomar: Fordern zwei Prozesse sie im selben Augenblick an, bekommen sie manchmal beide (gemessen mit Electron 45
 * in 35 von 1057 Paaren, so in keinem von 1056), und zwei Kerne schrieben dieselben Dateien.
 *
 * Gehalten wird die Sperre nur während `run`, wie in `instance-lock.ts` von SQLite: Nach einem Absturz ist sie frei. Geht
 * sie nicht (kein Schreibrecht, Frist um), läuft `run` trotzdem; dann gilt, was Electron allein kann.
 */
export function startTurn<Result>(file: string, run: () => Result): Result {
  let turn: DatabaseSync | undefined
  try {
    mkdirSync(dirname(file), { recursive: true })
    turn = new DatabaseSync(file, { timeout: TURN_WITHIN_MS })
    turn.exec('BEGIN IMMEDIATE')
  } catch {
    // Ohne Sperre weiter: Eine App, die gar nicht startet, wäre schlimmer als der seltene doppelte Start.
  }
  try {
    return run()
  } finally {
    turn?.close()
  }
}
