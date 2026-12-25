/**
 * Die Grenzen der Eingabe für ein neues Ticket, einmal für alle Wege (workflow-board/67): den Vertrag des Fensters
 * (`workflow.create-ticket`) und die Operationen der Agenten-API. Auch das Kürzen des Titels steht hier, damit dieselbe
 * Eingabe überall dieselbe Datei ergibt.
 */
import * as v from 'valibot'
import { singleLine } from '../text-shape'

/** Die Felder, die jedes neue Ticket trägt. Als Felder, nicht als Objekt: Wer sie nutzt, wählt `object` oder `strictObject`. */
export const newTicketFields = {
  /** Der Ordnername des Features. „Ohne Feature“ kennt bisher nur der Vertrag des Fensters. */
  feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
  title: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(),
    v.maxLength(200),
    // Was beim Schreiben wegfällt (NUL, ein Trenner), ergibt keinen Titel.
    v.check((title) => singleLine(title) !== '')
  ),
  type: v.pipe(v.string(), v.regex(/^[a-z][a-z-]{0,30}$/)),
  description: v.pipe(v.string(), v.maxLength(5_000))
}
