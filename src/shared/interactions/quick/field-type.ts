/**
 * Ein Kurztyp, dessen Antwort aus festen Feldern besteht (agent-driven-interactions/45: sources, bug, handoff).
 * Aus dem Inhalt entsteht ein flacher Compose-Baum, dessen Blatt-IDs die Felder der Antwort sind; Baustein,
 * Entwurf (`values`), Vorschau und Rückweg laufen damit über denselben Weg wie der Compose-Grundbaum aus Ticket 11.
 * Die Antwort trägt genau die Felder des Baums, nichts aus dem Inhalt sonst (keine Namen, Pfade oder Beschreibungen).
 * Ein optionales Textfeld, das der Nutzer nie berührt hat, kommt als leerer Text, damit jede Antwort alle Felder hat.
 * Ein eigenes Nutzschema nimmt ein solcher Typ nicht an (`/schema`).
 */
import type * as v from 'valibot'
import { isRecord } from '../../util/as-object'
import { breach, type Refusal } from '../reasons'
import { answerPathProblem, composePayloadOf, type ComposeLeaf } from './compose-tree'
import type { QuickType } from './quick-type'

interface FieldTypeSpec<T extends string, C extends { type: T }> {
  type: T
  content: v.GenericSchema<unknown, C>
  rules(content: C): Refusal<'invalid_input'> | undefined
  /** Der Betreff als Titel und Frage im Rahmen, wenn der Inhalt einen hat. */
  subject(content: C): string | undefined
  /** Die Felder der Antwort als Blätter; die Beschriftung ist der Feldname, die Oberfläche setzt das Wort ein. */
  fields(content: C): ComposeLeaf[]
}

/** Ein mehrzeiliges Textfeld der Antwort; die Beschriftung ist der Feldname. */
export const notesField = (id: string, optional?: true): ComposeLeaf => ({
  kind: 'text',
  id,
  label: id,
  multiline: true,
  ...(optional && { optional })
})

/** So lang ist ein Titel höchstens (`createFrameSchema`). */
const TITLE_MAX = 200

/** Die Antwort mit einem leeren Text je unberührtem optionalem Textfeld, in der Reihenfolge der Felder. */
function completed(fields: readonly ComposeLeaf[], payload: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    fields.flatMap((leaf) => {
      if (Object.hasOwn(payload, leaf.id)) return [[leaf.id, payload[leaf.id]]]
      return leaf.kind === 'text' ? [[leaf.id, '']] : []
    })
  )
}

export function fieldType<T extends string, C extends { type: T }>(spec: FieldTypeSpec<T, C>): QuickType<T, C> {
  return {
    type: spec.type,
    content: spec.content,
    rules: spec.rules,
    title: (content) => spec.subject(content)?.trim().slice(0, TITLE_MAX),
    checkAnswer(content, payload, base) {
      const problem = answerPathProblem(spec.fields(content), payload, base)
      return problem && breach(problem.path, problem.rule)
    },
    fitsSchema: () => false,
    frame(content) {
      const text = spec.subject(content)
      return {
        question: { id: 'values', ...(text !== undefined && { text }), options: [] },
        compose: spec.fields(content)
      }
    },
    answer(content, selection) {
      const fields = spec.fields(content)
      const payload = isRecord(selection) ? composePayloadOf(fields, selection['values']) : undefined
      return payload && completed(fields, payload)
    }
  }
}
