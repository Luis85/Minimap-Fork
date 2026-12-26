/**
 * Der Satz zu den `spec.md`, deren Kopf sich nicht sicher ändern lässt (workflow-board/92). Die Sammelmeldungen am
 * Epic nennen die Features beim Namen; bei diesem Grund steht dahinter, welche Datei es ist und was man tun kann:
 * Ein zweiter Versuch hilft hier nicht.
 */
import type { FeatureEditResult, TicketWriteResult } from '../../../shared/workflow/model'
import { fileProblemMessage } from '../errors/readable-error'

/** Die abgelehnten Dateien mit dem Grund; `undefined`, wenn kein Kopf abgelehnt wurde. */
export function headRefusals(results: readonly (FeatureEditResult | { kind: 'unreachable' })[]): string | undefined {
  const entries = results.flatMap((result) =>
    result.kind === 'failed' && result.reason === 'head' ? [result.entry] : []
  )
  return entries.length ? fileProblemMessage({ reason: 'head', entry: entries.join(', ') }) : undefined
}

/** Dasselbe für ein einzelnes gescheitertes Schreiben am Ticket oder Feature; `''` bei jedem anderen Grund. */
export const headRefusal = (result: TicketWriteResult | FeatureEditResult | undefined): string =>
  result?.kind === 'failed' && result.reason === 'head' ? fileProblemMessage(result) : ''

/** Die Meldung, dahinter der Satz zu den abgelehnten Dateien. */
export const withHeadRefusals = (message: string, refusals: string | undefined): string =>
  refusals ? `${message} ${refusals}` : message
