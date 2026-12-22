/** Anfragen der Sandbox-Projekte (ADR 0045): anlegen und wie jeden Ordner öffnen. */
import { sandbox } from '../../../shared/contract/sandbox'
import type { SandboxReply } from '../../../shared/sandbox/model'
import type { EnvironmentOpener } from '../../environment'
import type { Disposable } from '../../ports/disposable'
import type { Sandboxes } from '../../sandbox'
import type { WindowConnection } from '../../ports/connection'
import type { AppRouter } from '../sender'

export function routeSandbox(
  router: AppRouter,
  sandboxes: Pick<Sandboxes, 'create'>,
  opener: Pick<EnvironmentOpener, 'openEnvironment'>
): Disposable {
  async function create(origin: WindowConnection, keepOrigin: boolean): Promise<SandboxReply> {
    const created = await sandboxes.create()
    if ('reason' in created) return created
    await opener.openEnvironment(created.path, origin, { keepOrigin })
    return { created: true }
  }
  return router.area(sandbox, {
    create: (_input, sender) => create(sender, false),
    createBeside: (_input, sender) => create(sender, true)
  })
}
