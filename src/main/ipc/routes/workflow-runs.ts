/**
 * Die Workflow-Läufe für ein Fenster: Jede Anfrage geht an den Dienst seiner Umgebung (`ports/workflow-runs.ts`,
 * workflow-board/77). Er lebt mit der Umgebung; hier hängt nichts an einem Fenster außer dem Stapel, den es zeigt.
 */
import { workflowRuns } from '../../../shared/contract/workflow-runs'
import { Failed } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import { disposeAll } from '../../lifecycle'
import type { WindowConnection } from '../../ports/connection'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { WindowRegistry } from '../../ports/window-registry'
import type { WorkflowRuns } from '../../ports/workflow-runs'
import type { EnvironmentRuns } from '../../workflow'
import type { AppRouter } from '../sender'
import { windowServices, type WindowServiceParts } from './agent-operations'
import { environmentPathIn } from './window'
import { createStackViews } from './workflow-stack'

interface Parts extends WindowServiceParts {
  registry: Pick<WindowRegistry, 'environmentOf' | 'environmentPages'>
  log: Pick<Logger, 'error'>
}

export function routeWorkflowRuns(
  router: AppRouter,
  parts: Parts,
  work: Pick<EnvironmentRuns, 'stack'>['stack']
): Disposable {
  const path = environmentPathIn(parts.registry)
  const servicesOf = windowServices(parts)
  const stack = createStackViews(work.overview, parts.registry)

  /** Fragt den Dienst der Umgebung, die das Fenster zeigt; ohne Umgebung scheitert die Anfrage wie jede andere. */
  async function ask<Answer>(sender: WindowConnection, run: (runs: WorkflowRuns) => Answer | Promise<Answer>) {
    const opened = servicesOf(sender)
    const answer =
      'reason' in opened ? opened : await opened.use('workflowRuns', async (runs) => ({ value: await run(runs) }))
    if ('value' in answer) return answer.value
    throw new Failed('gone', messages().failures.common.noEnvironment)
  }

  const routes = router.area(workflowRuns, {
    basis: ({ runId, head }, sender) => ask(sender, (runs) => runs.basis(runId, head)),
    repeat: (input, sender) => ask(sender, (runs) => runs.repeat(input, sender)),
    stack: (_, sender) => stack.view(sender, path(sender)),
    triggers: (_, sender) => ask(sender, (runs) => runs.triggers()),
    activate: (input, sender) => ask(sender, (runs) => runs.activate(input)),
    deactivate: (input, sender) => ask(sender, (runs) => runs.deactivate(input.file)),
    catchUp: (input, sender) => ask(sender, (runs) => runs.catchUp(input, sender)),
    list: (_, sender) => ask(sender, (runs) => runs.list()),
    agents: (_, sender) => ask(sender, (runs) => [...runs.agents()]),
    preview: (input, sender) => ask(sender, (runs) => runs.preview(input)),
    testService: (input, sender) => ask(sender, (runs) => runs.testService(input, sender)),
    start: (input, sender) => ask(sender, (runs) => runs.start(input, sender)),
    control: (input, sender) => ask(sender, (runs) => runs.control(input, sender)),
    revoke: (input, sender) => ask(sender, (runs) => runs.revoke(input.file)),
    saveSecret: (input, sender) => ask(sender, (runs) => runs.saveSecret(input.name, input.value))
  })
  return disposeAll([work.onTick(stack.tell), routes], parts.log)
}
