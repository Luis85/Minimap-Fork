/**
 * `pull-requests.*` (workflows/71, ADR 0050): Die Erweiterung liest GitHub regelmäßig, solange in der Umgebung ein
 * Autopilot oder ein wartender Lauf auf sie hört (`createPullRequestWatch`), und meldet, was der Vergleich findet. Ob
 * etwas zuhört, prüft sie nach jeder Änderung an Aktivierungen und Läufen.
 */
import type { AbsolutePath } from '../../../../shared/brands'
import type { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import { afterTimeout } from '../../../autopilot/sync'
import type { PullRequestGit } from '../../../ports/pull-request-git'
import type { PullRequestProfile } from '../../../ports/pull-request-profile'
import type { WorkflowProfile } from '../../../ports/workflow-profile'
import { createPullRequestWatch } from '../../../pull-requests/watch'
import type { PullChange } from '../../../pull-requests/watch-compare'
import { awaitsEvent } from '../../../workflows'
import type { PluginScope } from '../define'

interface EventParts {
  prProfile: Pick<PullRequestProfile, 'watch'>
  workflows: WorkflowProfile
  ports: { pullRequestGit: Pick<PullRequestGit, 'watched'> }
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
    read: (root, known) => core.ports.pullRequestGit.watched(root, known),
    store: core.prProfile.watch,
    needed: (root) => awaitsEvent(core.workflows, root, 'pull-requests.'),
    publish,
    later: afterTimeout,
    now: Date.now
  })
  for (const name of DEMAND)
    scope.events.on(name, ({ payload }) => {
      if (payload.environment) watch.wake(payload.environment)
    })
  return watch
}
