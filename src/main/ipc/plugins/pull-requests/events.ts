/**
 * `pull-requests.*` (workflows/71, ADR 0050): Die Erweiterung liest GitHub regelmäßig, solange in der Umgebung ein
 * Autopilot oder ein wartender Lauf auf sie hört oder ein Schritt seine Bedingungen prüft (`createPullRequestWatch`), und
 * meldet, was der Vergleich findet. Ob
 * etwas zuhört, prüft sie nach jeder Änderung an Aktivierungen und Läufen.
 */
import type { AbsolutePath } from '../../../../shared/brands'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { PullRequestGit } from '../../../ports/pull-request-git'
import type { PullRequestProfile } from '../../../ports/pull-request-profile'
import type { WorkflowProfile } from '../../../ports/workflow-profile'
import { publish as publishTo } from '../../../page/publish'
import { createPullRequestWatch, type PullChange } from '../../../pull-requests'
import { awaitedMerges, awaitsEvent } from '../../../workflows'
import type { PluginScope } from '../define'

interface EventParts {
  prProfile: Pick<PullRequestProfile, 'watch'>
  workflows: WorkflowProfile
  ports: { pullRequestGit: Pick<PullRequestGit, 'watched'> }
  registry: Pick<WindowRegistry, 'environmentPages'>
}

/** Was die Aktivierungen und Läufe der Umgebung ändert. */
const DEMAND = [
  'workflow.activation-changed',
  'workflow.run-waiting',
  'workflow.run-resumed',
  'workflow.run-ended'
] as const

export function createPullRequestEvents(core: EventParts, scope: PluginScope<typeof pullRequestsPlugin>) {
  function publish(environment: AbsolutePath, change: PullChange) {
    const pull = { environment, ...change.pull }
    switch (change.kind) {
      case 'label-added':
        return scope.publish('pull-requests.label-added', { ...pull, label: change.label })
      case 'opened':
        return scope.publish('pull-requests.opened', pull)
      case 'ready-for-review':
        return scope.publish('pull-requests.ready-for-review', pull)
      case 'checks-finished':
        return scope.publish('pull-requests.checks-finished', { ...pull, result: change.result })
      case 'review-submitted':
        return scope.publish('pull-requests.review-submitted', { ...pull, verdict: change.verdict })
      case 'merged':
        return scope.publish('pull-requests.merged', pull)
    }
  }
  const watch = createPullRequestWatch({
    read: (root, known) => {
      const open = known && [...new Set([...known.open, ...awaitedMerges(core.workflows, root)])]
      return core.ports.pullRequestGit.watched(root, known && open && { ...known, open })
    },
    store: core.prProfile.watch,
    needed: (root) => awaitsEvent(core.workflows, root, 'pull-requests.', { facts: true }),
    publish,
    changed: (root, state) => {
      for (const { page, environment } of core.registry.environmentPages())
        if (environment.path === root) publishTo(page, pullRequests.watchChanged, state)
    }
  })
  for (const name of DEMAND)
    scope.events.on(name, ({ payload }) => {
      if (payload.environment) watch.wake(payload.environment)
    })
  return watch
}
