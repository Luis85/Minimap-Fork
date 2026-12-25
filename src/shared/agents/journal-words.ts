/**
 * Der Rückweg des Journals (M2-22): Eine ältere Fassung liest, was eine neuere schrieb. Zwei Regeln:
 *
 * - **Lesen:** Einen Grund, den diese Fassung nicht kennt, liest sie als allgemeinen (`journalFault`, `journalStop`),
 *   einen unbekannten Schritt von „Warum?“ lässt sie weg (`journalSteps`). Ein unbekannter Stand oder eine unbekannte
 *   Wirkung macht das Journal weiter unlesbar: Nach ihnen richtet sich, was der Agent tut.
 * - **Schreiben:** Die Fassungen vor dieser Regel lesen einen neuen Grund gar nicht. Er steht darum unter dem nächsten
 *   Wort, das sie kennen, und genau in `exact` daneben (`journalWords`); `exactWords` setzt ihn beim Lesen wieder ein.
 *   Wer `AgentFault` erweitert, braucht das nicht mehr, denn jede Fassung ab hier liest ihn als allgemeinen.
 */
import * as v from 'valibot'
import { agentFaultSchema, agentStepSchema, brainStopSchema, type AgentFault } from '../contract/minimap-agents'
import { isRecord } from '../util/as-object'

export const journalFault = v.fallback(agentFaultSchema, 'unclear')
/** Ohne Grund nennt die Antwort keinen; geraten wird er nicht. */
export const journalStop = v.fallback(v.optional(brainStopSchema), undefined)
export const journalSteps = v.pipe(
  v.array(v.fallback(v.nullable(agentStepSchema), null)),
  v.transform((steps) => steps.filter((step) => step !== null))
)

/** Gründe, die das Journal vor dieser Regel nicht kannte, und das Wort, das dort dasselbe bewirkt. */
const OLDER: Partial<Record<AgentFault, AgentFault>> = { 'folder-missing': 'canceled' }
const isOlder = (value: unknown): value is keyof typeof OLDER =>
  typeof value === 'string' && Object.hasOwn(OLDER, value)
/** Wo im Journal ein Grund steht; ein Eintrag hat höchstens eines davon. */
const FIELDS = ['fault', 'reason'] as const

/** Für `JSON.stringify`: ein Eintrag mit einem neueren Grund, wie ihn auch eine ältere Fassung liest. */
export function journalWords(value: unknown): unknown {
  if (!isRecord(value)) return value
  const field = FIELDS.find((name) => isOlder(value[name]))
  if (!field) return value
  const exact = value[field] as keyof typeof OLDER
  return { ...value, [field]: OLDER[exact], exact }
}

/** Für `JSON.parse`: der genaue Grund, wenn diese Fassung ihn kennt, sonst das ältere Wort. */
export function exactWords(_key: string, value: unknown): unknown {
  if (!isRecord(value) || !v.is(agentFaultSchema, value['exact'])) return value
  const field = FIELDS.find((name) => typeof value[name] === 'string')
  return field ? { ...value, [field]: value['exact'] } : value
}
