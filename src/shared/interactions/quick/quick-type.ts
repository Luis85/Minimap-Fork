/**
 * Ein Kurztyp des MCP-Kurzformats (agent-driven-interactions/42, specs/mcp/README.md):
 * was Minimap zu einem `content.type` wissen muss, damit ein Agent nur
 * `requestKey` und `content` senden kann. Rein, ohne Uhr, ohne Sprache: Der
 * lokalisierte Komponentenname kommt erst in der Oberfläche dazu, nie in den
 * gespeicherten Inhalt, denn der Inhalt gehört zum Fingerabdruck des requestKey.
 *
 * Darstellung (Q89): Ein Kurztyp rendert als typisierter Vue-Baustein im
 * App-Rahmen, nicht im Gast. Der Baustein liefert seine Auswahl als `selection`;
 * `answer` macht daraus die Nutzlast des Ereignisses `answer`.
 */
import type * as v from 'valibot'
import type { AnswerSchema } from '../answer-schema'
import type { Refusal } from '../reasons'

export interface QuickType<T extends string = string, C extends { type: T } = { type: T }> {
  type: T
  /** Die Form des Inhalts; fremde Felder sind `invalid_input` mit `unknown_field`. */
  content: v.GenericSchema<unknown, C>
  /** Fachliche Regeln nach der Form, etwa eindeutige IDs; Pfad ab `/content`, Regel aus `INPUT_RULES`. */
  rules(content: C): Refusal<'invalid_input'> | undefined
  /** Der Titel, wenn der Aufruf keinen nennt: aus dem Inhalt (question, subject, title), sonst keiner. */
  title(content: C): string | undefined
  /** Prüft eine Antwort ohne eigenes Nutzschema; Pfad relativ zu `base`. */
  checkAnswer(
    content: C,
    payload: Readonly<Record<string, unknown>>,
    base: string
  ): Refusal<'invalid_input'> | undefined
  /**
   * Ob der Baustein mit diesem eigenen Nutzschema jede seiner Antworten geben
   * kann (ausführlicher v1-Aufruf). Ohne die Prüfung gilt jedes Schema; `false`
   * ist `invalid_input` an `/schema`, sonst bliebe die Seite unbeantwortbar.
   */
  fitsSchema?(content: C, schema: AnswerSchema): boolean
  /**
   * Die Nutzlast zu einer Auswahl im Baustein, mit eigenem Nutzschema in dessen
   * Form; `undefined`, wenn die Auswahl nicht zum Inhalt oder Schema passt.
   */
  answer(content: C, selection: unknown, schema?: AnswerSchema): Record<string, unknown> | undefined
}

/** Ein Kurztyp ohne seine genaue Inhaltsform, wie das Verzeichnis ihn führt. */
export type AnyQuickType = QuickType<string, { type: string } & Record<string, unknown>>
