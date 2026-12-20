/**
 * Anfragen des Prüftabs (design-studio/20): Stand, „Freigeben“ und
 * „Widerrufen“; jede gilt nur für den Prüftab des eigenen Fensters.
 */
import { studioCheck } from '../../../shared/contract/studio-check'
import type { CheckApprovals } from '../../studio'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'
import type { Disposable } from '../../ports/disposable'
import { routeStudioDev, type StudioDevParts } from './studio-dev'

/** `approvals` erst bei einer Anfrage gefragt; freigeben nur in der Umgebung des Fensters. */
function routeStudioCheck(
  router: AppRouter,
  approvals: () => Pick<CheckApprovals, 'state' | 'approve' | 'revoke'>,
  registry: Pick<WindowRegistry, 'environmentOf'>
) {
  return router.area(studioCheck, {
    show: (_input, sender) => approvals().state(sender),
    approve: (input, sender) => approvals().approve(sender, input, registry.environmentOf(sender)?.path),
    revoke: (_input, sender) => approvals().revoke(sender)
  })
}

/** Was die Routen des Werkzeugs „studio“ brauchen: Prüftab-Freigaben und Dev-Browser (agent-driven-interactions/61). */
export type StudioToolRoutes = {
  checks: Pick<CheckApprovals, 'state' | 'approve' | 'revoke' | 'adopt'>
} & StudioDevParts

/** Prüftab und Dev-Browser zusammen: beide hängen am Server „studio“ und an der Umgebung des Fensters. */
export function routeStudioTool(
  router: AppRouter,
  tool: () => StudioToolRoutes,
  registry: Pick<WindowRegistry, 'environmentOf'>
): Disposable {
  const routes = [routeStudioCheck(router, () => tool().checks, registry), routeStudioDev(router, tool, registry)]
  return { dispose: () => routes.forEach((route) => route.dispose()) }
}
