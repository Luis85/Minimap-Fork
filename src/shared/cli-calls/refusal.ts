/**
 * Ein Grund des Startdiensts als Fehler für die Oberfläche (cli-aufrufe/08): die Art aus `FailureKind`, die Meldung das
 * Wort des Teils „Aufruf“ (`cliCalls.view.reasons`), damit Dialog, Autopilot und `attach` „Flag gesperrt“ zeigen statt
 * eines gescheiterten Prozesses. `program-missing` (als Grund eines Laufs `not-installed`) ist `not-started`: Es lief sicher kein Prozess. `too-large` ist kein
 * Grund des Startdiensts, sondern des Prompts (P6), und nimmt denselben Weg.
 */
import type { Failure } from '../failure'
import { cliCallMessages } from '../i18n/cli-calls'
import { messages, processLanguage } from '../i18n/current'
import type { CallRefusal, CliCallReason } from './types'

export function refusalFailure(reason: CliCallReason | CallRefusal): Failure {
  if (reason === 'too-large') return { kind: reason, message: messages().failures.newSession.promptTooLong }
  const missing = reason === 'program-missing' || reason === 'not-installed'
  const word = missing ? 'program-missing' : reason
  const message = cliCallMessages[processLanguage()].cliCalls.view.reasons[word]
  return { kind: missing ? 'not-started' : reason, message }
}
