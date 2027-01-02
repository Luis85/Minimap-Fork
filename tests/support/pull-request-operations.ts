/**
 * Die Operationen `pull-requests.*` mit ihren echten Handlern an einem echten Tor (git/14), über einem Dienst mit
 * Datensätzen, Git und Plattform eines Tests: für den Vergleich von Fenster und CLI und die Probe des Datenordners.
 */
import { createAgentApiGate, type AccessRegister } from '@src/main/agent-api'
import { pullRequestHandlers, type PullRequestHandlerParts } from '@src/main/ipc/plugins/pull-requests/operations'
import { ticketLinks } from '@src/main/ipc/plugins/pull-requests/ticket-links'
import { createPullRequestStreams } from '@src/main/ipc/plugins/pull-requests/streams'
import type { AbsolutePath } from '@src/shared/brands'
import { pullRequestOperations } from '@src/shared/plugins/pull-requests/operations'
import type { PullClaim } from '@src/shared/pull-request-claim'
import { pullRequestService, type GivenService } from './pull-request-service'

export interface GivenPullRequests extends GivenService {
  /** Nach dem Verknüpfen von Tickets. */
  changed?: (root: AbsolutePath) => void
  /** Der Ordner des Backlogs; leer ist es das ganze Projekt. */
  backlog?: string
  /** Die Pause, bevor ein besetzter Pull Request noch einmal versucht wird. */
  wait?: () => Promise<unknown>
  claims?: Partial<PullRequestHandlerParts['claims']>
  /** Was in jedem Ordner beansprucht ist. */
  stands?: {
    environment: AbsolutePath
    repository?: string
    claims: (PullClaim & { key: string })[]
    fastlane: string[]
  }[]
}

const offline = async () => ({ reason: 'offline' }) as const
const everyone: Pick<AccessRegister, 'check' | 'peek' | 'onChange'> = {
  check: () => ({ ok: true, level: 'control' }),
  peek: () => ({ ok: true, level: 'control' }),
  onChange: () => ({ dispose: () => {} })
}

/** Das Tor über diesen Teilen; ohne Register hat jeder jede Stufe. */
export const gateOfPullRequests = (given: GivenPullRequests, access = everyone, service = pullRequestService(given)) =>
  createAgentApiGate({
    operations: pullRequestOperations,
    handlers: pullRequestHandlers({
      readingFor: service.readingFor,
      linkTickets: ticketLinks({
        ...{ service, backlogOf: async () => given.backlog ?? '.scratch', wait: given.wait ?? (async () => undefined) },
        changed: given.changed ?? (() => undefined)
      }),
      claims: { look: offline, read: offline, ...given.claims },
      streams: createPullRequestStreams({
        state: () => ({ on: true, at: 1_700_000_000_000 }),
        stands: () => given.stands ?? [],
        nameOf: () => undefined
      })
    }),
    access
  })
