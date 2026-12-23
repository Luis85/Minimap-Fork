/**
 * Rückfragen des Autopiloten, deren Antwort sicher nicht hinausging (cli-aufrufe/57): je Nachricht der Grund, mit dem
 * Wort aus `failures.refusals`. Die Unterhaltung zeigt ihn an der Frage.
 */
import * as v from 'valibot'
import { CALL_REFUSALS } from '../cli-calls/types'

export const questionFailuresSchema = v.record(v.string(), v.picklist(CALL_REFUSALS))
export type QuestionFailures = v.InferOutput<typeof questionFailuresSchema>
