import { isPlaceholderLine } from '../../../shared/screen-settle'
import { exitCodeOfPty, type PtyExit } from '../../../shared/terminal'

/**
 * Was ein Terminal nach `terminal.attach` tut. Ist es inzwischen weg (etwa nach
 * „Neu verbinden“, das ein neues baut), räumt es nur seine zugesagte Verbindung
 * auf. Ein alter Versuch darf weder das Fenster wechseln noch einen Fehler melden.
 */
type AttachOutcome = 'attached' | 'elsewhere' | 'failed'
type AttachFollowUp = 'fit' | 'leave' | 'fail' | 'detach' | 'nothing'

export function attachFollowUp(outcome: AttachOutcome, unmounted: boolean): AttachFollowUp {
  if (unmounted) return outcome === 'attached' ? 'detach' : 'nothing'
  if (outcome === 'attached') return 'fit'
  if (outcome === 'elsewhere') return 'leave'
  return 'fail'
}

/**
 * Was das Ende der Session im Terminal auslöst: nichts (sauberes Ende), den Verlust der Verbindung
 * (die Session läuft weiter, die Meldung kam schon als Ausgabe), ein Ende mit Fehler oder, wenn
 * der abgestürzte Helfer auf „Neu verbinden“ wartet (`restart-blocked`), nur diesen Schritt am
 * Aufbau, ohne Hinweis im Terminal.
 */
export function exitFollowUp(exit: PtyExit): 'quiet' | 'connection-lost' | 'restart-blocked' | 'failed' {
  if (exit.kind === 'host-lost') return exit.restartBlocked ? 'restart-blocked' : 'connection-lost'
  return exitCodeOfPty(exit) === 0 ? 'quiet' : 'failed'
}

/** Der Grund am Schritt, wenn es vor dem ersten Bild endet: die Zeilen des Bildschirms ohne Platzhalter, dann die Meldung (T8). */
export function failureWithScreen(lines: readonly string[], message: string): string {
  return [...lines.filter((line) => !isPlaceholderLine(line)), message].join('\n')
}
