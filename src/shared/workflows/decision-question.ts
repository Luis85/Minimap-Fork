/**
 * Die Frage eines Schritts, der auf eine benannte Entscheidung der Interaktionsseiten wartet
 * (agent-driven-interactions/22), wie sie als Frage-ID im Laufjournal steht. Der Hauptprozess schreibt sie
 * (`main/workflows/triggers/decision-wait.ts`), das Fenster liest daraus, worauf der Lauf wartet. Rein.
 */
import * as v from 'valibot'

/** Kennungen der Interaktionsseiten: von Interaktionen und ihren Ereignissen. */
export const DECISION_ID = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/
const id = v.pipe(v.string(), v.regex(DECISION_ID))

const decisionQuestion = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    decision: v.literal(true),
    interactionId: id,
    /**
     * Die Antwort, die für diesen Lauf nicht zählt: Bei fester ID galt sie schon, als der Schritt zu warten begann, oder
     * ein anderer Lauf hat sie genutzt (E322). Der Schritt wartet dann auf eine neue; der Mensch
     * gibt sie auch an der beantworteten Frage („Noch einmal freigeben“).
     */
    spent: v.optional(id)
  })
)
export type DecisionQuestion = v.InferOutput<typeof decisionQuestion>

export function readDecisionQuestion(questionId: string | undefined): DecisionQuestion | undefined {
  const parsed = v.safeParse(decisionQuestion, questionId)
  return parsed.success ? parsed.output : undefined
}
