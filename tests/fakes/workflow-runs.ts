import { createEnvironmentServices } from '@src/main/environment'
import type { AppRouter } from '@src/main/ipc/sender'
import { routeWorkflowRuns } from '@src/main/ipc/routes/workflow-runs'
import { disposeAll } from '@src/main/lifecycle'
import type { WindowConnection } from '@src/main/ports/connection'
import type { EnvironmentServices, KernelServices, ServiceDefinitions } from '@src/main/ports/environment-services'
import type { WindowRegistry } from '@src/main/ports/window-registry'
import type { WorkflowRuns } from '@src/main/ports/workflow-runs'
import { createEnvironmentRuns, type RunParts } from '@src/main/workflow'
import type { AbsolutePath } from '@src/shared/brands'
import { windowOperations } from '@tests/support/window-operations'

/** Was ein Test nennt; ohne `opener` ist offen, was ein Fenster zeigt. */
export type RunsGiven = Omit<RunParts, 'opener' | 'closedEvent' | 'log' | 'registry'> &
  Partial<Pick<RunParts, 'opener' | 'closedEvent'>> & {
    registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  }

const log = { error: () => {} }

/** Die Läufe hinter dem echten Auflöser; was schon offen ist, hat seinen Dienst. `environmentOpened` und `environmentClosed` melden Änderungen. */
export function workflowRunServices(given: RunsGiven) {
  const opener = given.opener ?? {
    openEnvironments: () => given.registry.environmentPages().map(({ environment }) => environment.path)
  }
  const runs = createEnvironmentRuns({ closedEvent: async () => false, ...given, opener, log })
  const definitions: Pick<ServiceDefinitions<KernelServices>, 'workflowRuns'> = {
    workflowRuns: { fromOpening: true, create: runs.create }
  }
  const services = createEnvironmentServices<Pick<KernelServices, 'workflowRuns'>>({
    services: definitions,
    openEnvironments: opener.openEnvironments,
    extensionOn: () => false,
    pathPlatform: 'posix',
    log
  })
  services.environmentOpened()
  return {
    runs,
    services,
    /** Fragt den Dienst als CLI: ohne Fenster. */
    ask: <Answer>(environment: AbsolutePath, run: (service: WorkflowRuns) => Answer | Promise<Answer>) =>
      services.use('workflowRuns', { caller: { kind: 'external' }, environment }, async (service) => run(service)),
    dispose() {
      runs.dispose()
      services.dispose()
    }
  }
}

/** Dazu die Routen der Fenster. */
export function boundWorkflowRuns(router: AppRouter, given: RunsGiven) {
  const { runs, services: own, dispose } = workflowRunServices(given)
  const services = own as unknown as EnvironmentServices
  const operations = windowOperations(services, given.registry)
  const routes = disposeAll(
    [{ dispose }, routeWorkflowRuns(router, { registry: given.registry, services }, operations)],
    log
  )
  return { reviewBusy: runs.reviewBusy, services, dispose: () => routes.dispose() }
}

/** Die Fenster einer Umgebung für den Laufmonitor: höchstens eines, das der Test bei jeder Frage nennt. */
export const windowsOf = (page: () => WindowConnection | undefined) => ({
  current: page,
  shows: ({ id }: WindowConnection) => page()?.id === id && !page()?.isClosed()
})
