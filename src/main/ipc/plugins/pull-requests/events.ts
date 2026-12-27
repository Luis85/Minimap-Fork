/**
 * `pull-requests.*` (workflows/71, ADR 0050): Die Erweiterung liest GitHub regelmäßig, solange in der Umgebung ein
 * Autopilot oder ein wartender Lauf auf sie hört oder ein Schritt seine Bedingungen prüft (`createPullRequestWatch`), und
 * meldet, was der Vergleich findet. Ob etwas zuhört, prüft sie nach jeder Änderung an Aktivierungen und Läufen. Im selben
 * Durchgang liest sie die Ansprüche der Rechner (workflows/85) und die Features der Pull Requests (workflows/88), bevor ein
 * Ereignis einen Autopiloten weckt. Ebenso liest sie, solange ein Chat ein solches Ereignis abonniert hat (remote-control/138), und die Branches, auf
 * deren Commits jemand hört (236).
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../../../shared/brands'
import { pullRequests } from '../../../../shared/contract/pull-requests'
import type { pullRequestsPlugin } from '../../../../shared/plugins/pull-requests'
import type { Settings } from '../../../settings'
import type { WindowRegistry } from '../../../ports/window-registry'
import type { PullRequestGit } from '../../../ports/pull-request-git'
import type { PullRequestProfile } from '../../../ports/pull-request-profile'
import type { ChatWakes } from '../../../ports/chat-wakes'
import type { WorkflowProfile } from '../../../ports/workflow-profile'
import { carriesPull } from '../../../../shared/workflows/trigger-events'
import { branchOf } from '../../../../shared/workflows/required-filter'
import { branchName, commitCount } from '../../../../shared/git/checkout-ids'
import { publish as publishTo } from '../../../page/publish'
import {
  createPullRequestWatch,
  type createPullRequestClaims,
  type createRecordFeatures,
  type BranchChange,
  type PullChange
} from '../../../pull-requests'
import { autopilotOnPulls, awaitedBranches, awaitedPulls, awaitsPulls } from '../../../workflows'
import type { PluginScope } from '../define'

interface EventParts {
  prProfile: Pick<PullRequestProfile, 'watch'>
  workflows: WorkflowProfile
  ports: { pullRequestGit: Pick<PullRequestGit, 'watched'> }
  registry: Pick<WindowRegistry, 'environmentPages'>
  /** Jede offene Umgebung, auch ohne Fenster (remote-control/145). */
  opener: { openEnvironments(): readonly AbsolutePath[] }
  settings: Pick<Settings, 'get'>
  chatWakes: Pick<ChatWakes, 'of' | 'sessions' | 'onSaved'>
}

/** Die Ereignisse, die Chats der Umgebung gerade abonniert haben. */
function heardByChats({ of, sessions }: EventParts['chatWakes'], root: AbsolutePath) {
  return sessions().flatMap((session) => {
    const events = of(session)?.events
    if (events?.environment !== root) return []
    return events.items.flatMap(({ to, until }) => {
      if (until <= Date.now() || 'file' in to) return []
      return 'event' in to ? [to] : to.heard.flatMap((link) => link.events)
    })
  })
}

/** Was die Aktivierungen und Läufe der Umgebung ändert. */
const DEMAND = [
  'workflow.activation-changed',
  'workflow.run-waiting',
  'workflow.run-resumed',
  'workflow.run-ended'
] as const

interface Claims extends Pick<ReturnType<typeof createPullRequestClaims>, 'refresh' | 'tidy'> {
  /** Die Pull Requests sind neu gelesen: Auch der Stand der Ansprüche ist vielleicht ein anderer. */
  told(): void
}

export function createPullRequestEvents(
  core: EventParts,
  scope: PluginScope<typeof pullRequestsPlugin>,
  claims: Claims,
  features: Pick<ReturnType<typeof createRecordFeatures>, 'refresh'>
) {
  function publish(environment: AbsolutePath, change: PullChange) {
    const pull = { environment, ...change.pull }
    switch (change.kind) {
      case 'label-added':
        return scope.publish('pull-requests.label-added', { ...pull, label: change.label })
      case 'label-removed':
        return scope.publish('pull-requests.label-removed', { ...pull, label: change.label })
      case 'opened':
        return scope.publish('pull-requests.opened', pull)
      case 'commit-pushed':
        return scope.publish('pull-requests.commit-pushed', pull)
      case 'ready-for-review':
        return scope.publish('pull-requests.ready-for-review', pull)
      case 'converted-to-draft':
        return scope.publish('pull-requests.converted-to-draft', pull)
      case 'check-failed':
        return scope.publish('pull-requests.check-failed', pull)
      case 'checks-finished':
        return scope.publish('pull-requests.checks-finished', { ...pull, result: change.result })
      case 'review-submitted':
        return scope.publish('pull-requests.review-submitted', { ...pull, verdict: change.verdict })
      case 'review-requested':
        return scope.publish('pull-requests.review-requested', pull)
      case 'comment-added':
        return scope.publish('pull-requests.comment-added', { ...pull, author: change.author })
      case 'conflict-changed':
        return scope.publish('pull-requests.conflict-changed', { ...pull, conflict: change.conflict })
      case 'merged':
        return scope.publish('pull-requests.merged', pull)
      case 'closed':
        return scope.publish('pull-requests.closed', pull)
    }
  }
  function publishBranch(environment: AbsolutePath, { commits, ...change }: BranchChange) {
    const count = commits === undefined ? {} : { commits: v.parse(commitCount, String(commits)) }
    return scope.publish('pull-requests.branch-pushed', { environment, ...change, ...count })
  }
  /** Jeder Branch einmal; einen Namen, den Git nicht annähme, liest niemand. */
  function branches(root: AbsolutePath) {
    const chats = heardByChats(core.chatWakes, root).flatMap((heard) => branchOf(heard) ?? [])
    const names = new Set([...chats, ...awaitedBranches(core.workflows, root)])
    return [...names].flatMap((name) => {
      const branch = v.safeParse(branchName, name)
      return branch.success ? [branch.output] : []
    })
  }
  const watch = createPullRequestWatch({
    interval: () => core.settings.get('pullRequestsInterval') * 60_000,
    branches,
    publishBranch,
    read: async (root, known, heads) => {
      const open = known && [...new Set([...known.open, ...awaitedPulls(core.workflows, root)])]
      const reply = await core.ports.pullRequestGit.watched(root, known && open && { ...known, open }, heads)
      if ('value' in reply) await Promise.all([claims.refresh(root), features.refresh(root, reply.value)])
      return reply
    },
    tidy: (root, wanted) => claims.tidy(root, () => wanted() && autopilotOnPulls(core.workflows, root)),
    store: core.prProfile.watch,
    needed: (root) =>
      branches(root).length > 0 ||
      heardByChats(core.chatWakes, root).some(({ event }) => carriesPull(event)) ||
      awaitsPulls(core.workflows, root),
    publish,
    changed: (root, state) => {
      claims.told()
      for (const { page, environment } of core.registry.environmentPages())
        if (environment.path === root) publishTo(page, pullRequests.watchChanged, state)
    }
  })
  for (const name of DEMAND)
    scope.events.on(name, ({ payload }) => {
      if (payload.environment) watch.wake(payload.environment)
    })
  scope.own(
    core.chatWakes.onSaved(() => {
      for (const root of core.opener.openEnvironments()) watch.wake(root)
    })
  )
  return watch
}
