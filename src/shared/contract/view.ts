/**
 * Vertrag der Ansicht (agenten-zugriff/05): Jedes Fenster meldet, was es zeigt, und den Schalter
 * „Seite mitsenden“; der Hauptprozess hält den letzten Stand je Fenster für die Agenten-API. Zurück geht eine Nachricht,
 * `steer`: Ein Aufrufer mit der Stufe Steuern will dem Nutzer dieses Fensters etwas zeigen (agenten-zugriff/10).
 * `show` ist die Operation `view.show` des Katalogs, vom Fenster selbst gerufen (agenten-zugriff/43).
 */
import * as v from 'valibot'
import { viewShow } from '../agent-api/operations/see-what-the-human-sees'
import { steerActionSchema, steerAnswerSchema, steerCallerSchema } from '../agent-api/steering'
import { viewReportSchema } from '../agent-api/view'
import { event, message } from './define'
import { operationRequest } from './operation-request'
import { requestId } from './values'

export const view = {
  /** Die Ansicht des Fensters hat sich geändert; entprellt, höchstens alle 250 ms. */
  changed: message('view.changed', { in: viewReportSchema }),
  /** Was ein Fenster der eigenen Umgebung zeigt; ohne Kennung das zuletzt fokussierte, nicht unbedingt das rufende. */
  show: operationRequest(viewShow),
  /**
   * Eine Aktion des Steuerns für dieses Fenster; es antwortet mit `steered`. `focused`: Das Fenster hat den Fokus des
   * Systems; die Seite weiß es nicht, wenn ein Gast (Studio) die Tastatur hat. Nach `until` (`Date.now()`) wartet niemand
   * mehr auf die Antwort: Das Fenster lässt die Aktion fallen.
   */
  steer: event(
    'view.steer',
    v.strictObject({
      requestId,
      action: steerActionSchema,
      caller: steerCallerSchema,
      focused: v.boolean(),
      until: v.number()
    }),
    { role: 'command' }
  ),
  /** Was aus der Aktion `requestId` wurde. */
  steered: message('view.steered', { in: v.strictObject({ requestId, answer: steerAnswerSchema }) })
}
