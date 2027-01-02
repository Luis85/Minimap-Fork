/**
 * Anfragen des Dev-Browsers (agent-driven-interactions/61): die Antwort eines Fensters auf `studio-dev.show` und
 * der Einstieg des Nutzers. Das Ziel gilt nur in der Umgebung des Fensters und nur aus dem Studio-Register.
 * „Übernehmen“ einer neuen Fassung gilt nur dem Prüftab dieses Fensters (agent-driven-interactions/63).
 */
import { studioDev } from '../../../../shared/contract/studio-dev'
import type { CheckApprovals, DevViews } from '../../../studio'
import type { AgentOperationParts } from '../../routes/agent-operations'
import { askOperation } from '../../routes/gate-answers'
import { studioDevTarget } from '../../../../shared/plugins/design-studio/operations'
import type { AppRouter } from '../../sender'

/** Was die Route vom Studio-Werkzeug braucht. */
export interface StudioDevParts {
  devViews: Pick<DevViews, 'shown'>
  /** „Übernehmen“ der geprüften Fassung in die Nutzeransicht (agent-driven-interactions/63). */
  checks: Pick<CheckApprovals, 'adopt'>
}

export function routeStudioDev(router: AppRouter, tool: () => StudioDevParts, parts: AgentOperationParts) {
  const target = askOperation(parts, studioDevTarget)
  return router.area(studioDev, {
    shown: ({ view, outcome }, sender) => tool().devViews.shown(sender, view, outcome),
    adopt: ({ prototypeId, version }, sender) => tool().checks.adopt(sender, prototypeId, version),
    target: (input, sender) =>
      parts.registry.environmentOf(sender) ? target(input, sender) : { reason: 'no-environment' as const }
  })
}
