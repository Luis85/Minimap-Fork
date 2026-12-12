import type { InboxAccess } from '../../agent-inbox'
import type { InboxAccessDecision, InboxAccessResult } from '../../../shared/agent-inbox/access'
import { inboxAccess } from '../../../shared/contract/inbox-access'
import type { AppRouter } from '../sender'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'

interface AccessParts {
  registry: Pick<WindowRegistry, 'environmentOf'>
  inboxAccess: Pick<InboxAccess, 'review'> | undefined
}

// Der Renderer übermittelt weder Stamm noch Identität. Nach der Git-Prüfung erneut ans Fenster binden.
export function routeInboxAccess(router: AppRouter, parts: AccessParts) {
  async function apply(sender: Page, decision?: InboxAccessDecision): Promise<InboxAccessResult> {
    const context = parts.registry.environmentOf(sender)?.path
    if (!context || !parts.inboxAccess) return { reason: 'unavailable' }
    return parts.inboxAccess.review(context, () => parts.registry.environmentOf(sender)?.path === context, decision)
  }
  return router.area(inboxAccess, {
    list: (_, sender) => apply(sender),
    decide: (input, sender) => apply(sender, input)
  })
}
