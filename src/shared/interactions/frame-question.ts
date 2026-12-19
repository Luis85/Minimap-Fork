/**
 * Was der App-Rahmen zu einer Interaktion zeigt (agent-driven-interactions/04, 11, Q89): die Frage einer
 * Custom-Seite, deren Seite im isolierten Gast läuft, oder die Frage eines Kurztyps, den ein typisierter
 * Baustein im Rahmen selbst rendert (`block`). `question.id` ist in beiden Fällen das Feld, unter dem die
 * Antwort die gewählte Option trägt; Auswahl im Checkpoint, Vorschau und gesendete Antwort lesen es so.
 */
import { pageOf } from './custom-page'
import type { Interaction } from './interaction'
import { QUICK_TYPE_NAMES, type QuickTypeName } from './quick/index'
import type { QuickFrame } from './quick/quick-type'
import { quickFrameOf } from './quick/read'

export interface FrameQuestion extends QuickFrame {
  /** Der Baustein im Rahmen; fehlt bei einer Custom-Seite, die im Gast läuft. */
  block?: QuickTypeName
}

/** Der Baustein eines Kurztyps; `undefined` bei einer Custom-Seite oder einem Typ ohne Eintrag. */
export const blockOf = (interaction: Interaction): QuickTypeName | undefined =>
  QUICK_TYPE_NAMES.find((name) => name === interaction.content.type)

/** Die Frage im Rahmen; `undefined`, wenn der Rahmen die Interaktion nicht zeigen kann. */
export function frameQuestionOf(interaction: Interaction): FrameQuestion | undefined {
  const page = pageOf(interaction)
  if (page) return { question: page.question }
  const block = blockOf(interaction)
  const quick = block && quickFrameOf(interaction.content, interaction.schema)
  return quick && { ...quick, block }
}
