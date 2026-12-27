/**
 * Die Ansicht je Fenster (agenten-zugriff/05): Das Fenster meldet, was es zeigt, und den Schalter
 * „Seite mitsenden“; dazu, was aus einer Aktion des Steuerns wurde (agenten-zugriff/10). `view.show` fragt das Tor der
 * Agenten-API (agenten-zugriff/43).
 */
import { view as contract } from '../../../shared/contract/view'
import type { Disposable } from '../../ports/disposable'
import type { ShownFilesQuestions, Steering, Views } from '../../view'
import type { AppRouter } from '../sender'
import { askGate, type AgentOperationParts } from './agent-operations'

type ViewAnswers = Pick<Views, 'changed'> & Pick<Steering, 'steered'> & Partial<Pick<ShownFilesQuestions, 'answered'>>

export function routeView(router: AppRouter, views: ViewAnswers, operations: AgentOperationParts): Disposable {
  return router.area(contract, {
    changed: (report, sender) => views.changed(sender, report),
    show: askGate(operations, contract.show),
    steered: (answer, sender) => views.steered(sender, answer),
    shownFiles: (answer, sender) => views.answered?.(sender, answer)
  })
}
