import type { AbsolutePath } from '../../../shared/brands'
import { workflowRuns } from '../../../shared/contract/workflow-runs'
import type { WindowRegistry } from '../../ports/window-registry'
import type { Page } from '../../ports/page'
import type { AppData } from '../../ports/app-data'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { WorkflowCipher } from '../../ports/workflow-cipher'
import { publish } from '../../page/publish'
import {
  createRunMonitor,
  createWorkflowLibrary,
  type WorkflowExecutor,
  type WorkflowAuthority,
  type PrepareWorkspace
} from '../../workflows'
import type { AppRouter } from '../sender'
import { environmentPathIn } from './window'

export interface RunActors {
  prepareWorkspace?: PrepareWorkspace | undefined
  executors: WorkflowExecutor[]
  authority: WorkflowAuthority
}
interface Options {
  files: EnvironmentFiles
  appData: AppData
  registry: WindowRegistry
  workflowCipher?: WorkflowCipher | undefined
  workflowActors?: RunActors | undefined
}

export function routeWorkflowRuns(router: AppRouter, parts: Options) {
  const path = environmentPathIn(parts.registry)
  const monitors = new Map<AbsolutePath, ReturnType<typeof createRunMonitor>>()
  function monitor(sender: Page) {
    const environment = path(sender)
    const existing = monitors.get(environment)
    if (existing) return existing
    const local = createRunMonitor({
      environment,
      owns: (page) => !!page && !page.isDestroyed() && parts.registry.environmentOf(page)?.path === environment,
      data: parts.appData,
      library: createWorkflowLibrary(parts.files, environment),
      cipher: parts.workflowCipher,
      prepareWorkspace: parts.workflowActors?.prepareWorkspace,
      executors: parts.workflowActors?.executors ?? [],
      authority: parts.workflowActors?.authority ?? (() => ({ allowed: false, connected: false, level: 'read-only' })),
      changed(runId) {
        for (const item of parts.registry.environmentPages()) {
          if (item.environment.path === environment) publish(item.page, workflowRuns.changed, runId)
        }
      }
    })
    monitors.set(environment, local)
    return local
  }
  return router.area(workflowRuns, {
    list: (_, sender) => monitor(sender).list(),
    preview: (input, sender) => monitor(sender).preview(input),
    start: (input, sender) => monitor(sender).start(input, sender),
    control: (input, sender) => monitor(sender).control(input, sender),
    revoke: (input, sender) => monitor(sender).revoke(input.file),
    saveSecret: (input, sender) => monitor(sender).saveSecret(input.name, input.value)
  })
}
