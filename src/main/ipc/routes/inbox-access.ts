import type { InboxAccess } from '../../agent-inbox'
import type { AbsolutePath } from '../../../shared/brands'
import type { InboxAccessDecision, InboxAccessResult } from '../../../shared/agent-inbox/access'
import { inboxAccess } from '../../../shared/contract/inbox-access'
import type { AppRouter } from '../sender'
import type { Page } from '../../ports/page'
import type { WindowRegistry } from '../../ports/window-registry'

interface AccessParts {
  registry: Pick<WindowRegistry, 'environmentOf'>
  inboxAccess: InboxAccess
  inboxCoordinator?: {
    resolve(context: AbsolutePath): Promise<{ value: { id: string } } | { reason: string }>
  }
}

// Der Renderer übermittelt weder Stamm noch Identität. Nach der Git-Prüfung erneut ans Fenster binden.
export function routeInboxAccess(router: AppRouter, parts: AccessParts) {
  async function apply(sender: Page, decision?: InboxAccessDecision): Promise<InboxAccessResult> {
    const context = parts.registry.environmentOf(sender)?.path
    if (!context || !parts.inboxCoordinator) return { reason: 'unavailable' }
    const result = await parts.inboxCoordinator.resolve(context)
    if ('reason' in result || parts.registry.environmentOf(sender)?.path !== context) return { reason: 'unavailable' }
    return decision ? parts.inboxAccess.decide(result.value.id, decision) : parts.inboxAccess.list(result.value.id)
  }
  return router.area(inboxAccess, {
    list: (_, sender) => apply(sender),
    decide: (input, sender) => apply(sender, input)
  })
}
