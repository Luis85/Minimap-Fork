/**
 * Anfragen des Prüftabs (design-studio/20): Stand, „Freigeben“ und
 * „Widerrufen“; jede gilt nur für den Prüftab des eigenen Fensters.
 */
import { studioCheck } from '../../../../shared/contract/studio-check'
import type { CheckApprovals } from '../../../studio'
import { windowSnapshot, type AgentOperationParts } from '../../routes/agent-operations'
import { studioCheckStream as checkStream } from '../../../../shared/plugins/design-studio/operations'
import type { AppRouter } from '../../sender'

/** `approvals` erst bei einer Anfrage gefragt; freigeben nur in der Umgebung des Fensters. */
export function routeStudioCheck(
  router: AppRouter,
  approvals: () => Pick<CheckApprovals, 'state' | 'approve' | 'revoke'>,
  parts: AgentOperationParts
) {
  const snapshot = windowSnapshot(parts, checkStream)
  return router.area(studioCheck, {
    show: async (_input, sender) => (await snapshot({}, sender)) ?? null,
    approve: (input, sender) => approvals().approve(sender, input, parts.registry.environmentOf(sender)?.path),
    revoke: (_input, sender) => approvals().revoke(sender)
  })
}
