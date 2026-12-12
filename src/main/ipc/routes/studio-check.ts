/**
 * Anfragen des Prüftabs (design-studio/20): Stand, „Freigeben“ und
 * „Widerrufen“; jede gilt nur für den Prüftab des eigenen Fensters.
 */
import { studioCheck } from '../../../shared/contract/studio-check'
import type { CheckApprovals } from '../../studio'
import type { AppRouter } from '../sender'

/** `approvals` erst bei einer Anfrage gefragt. */
export function routeStudioCheck(
  router: AppRouter,
  approvals: () => Pick<CheckApprovals, 'state' | 'approve' | 'revoke'>
) {
  return router.area(studioCheck, {
    show: (_input, sender) => approvals().state(sender),
    approve: (input, sender) => approvals().approve(sender, input),
    revoke: (_input, sender) => approvals().revoke(sender)
  })
}
