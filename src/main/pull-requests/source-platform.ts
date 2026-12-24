/**
 * Die Plattform, die eine Erweiterung über `pull-request-source` anbindet (ADR 0052, azure-devops/06), in der Form des
 * Ports `PullRequestPlatform`. Der Anbieter wird bei jedem Aufruf neu gefragt: Ist seine Erweiterung aus, gilt
 * `switched-off`, und es geht nichts hinaus. Veröffentlichen und Merge kommen mit azure-devops/11.
 */
import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { azureOrigin, azureRepository } from '../../shared/azure-devops/origin'
import { writesRemote, type PrInteraction } from '../../shared/pr-remote'
import { allPassed } from '../../shared/pr-checks'
import { sameRepository } from '../../shared/pr-platform'
import type { AbsolutePath } from '../../shared/brands'
import type { ImplOf } from '../../shared/capabilities'
import { remoteProblems, type PrInspection, type PrReason } from '../../shared/pull-requests'
import type { PrSourceDetails } from '../../shared/capabilities/pull-request-source'
import type { PullRequestPlatform } from '../ports/pull-request-platform'
import type { PrReply } from '../ports/pull-request-git'

type Source = ImplOf<'pull-request-source', 'main'>

const unsupported = async () => ({ reason: 'unsupported' }) as const

function ciOf({ items, complete }: PrSourceDetails['checks']) {
  if (items.some(({ state }) => state === 'failed')) return 'failed'
  if (!complete || items.length === 0 || items.some(({ state }) => state === 'unknown')) return 'unknown'
  return allPassed(items) ? 'passed' : 'pending'
}

/** Den Diff kennt nur Git; bis der Git-Adapter ihn ergänzt, fehlt er. */
function inspectionOf(
  { pr, base, messages, login, checks, discussion }: PrSourceDetails,
  repository: string
): PrInspection {
  return {
    head: pr.platform?.head ?? '',
    base,
    repository,
    description: pr.description,
    comments: messages.map(({ author, body }) => author + ' · ' + body),
    messages,
    ...(login !== null && { login }),
    // Der Git-Adapter vergleicht mit der Schreibweise in `origin`, nicht mit der in der Verbindung.
    ...(discussion && { discussion: { ...discussion, repository } }),
    diff: '',
    diffMissing: true,
    commits: [],
    checks: checks.items,
    ...(pr.platform?.signals && { signals: { ...pr.platform.signals, ci: ciOf(checks) } }),
    ...(checks.complete && { checksPassed: allPassed(checks.items) }),
    dirty: false
  }
}

/** Wie bei GitHub: Fehlt die Plattform oder weicht sie ab, bleibt der lokale Vergleich sichtbar und nennt den Grund. */
function onlyLocal(problem: PrReason | 'differs', local?: PrInspection): PrReply<PrInspection> {
  if (local && problem !== 'cancelled')
    return { value: { ...local, remoteProblem: v.is(remoteProblems, problem) ? problem : 'unavailable' } }
  return { reason: problem === 'differs' ? 'stale' : problem }
}

export function sourcePlatform(source: () => Source | undefined, environment: AbsolutePath): PullRequestPlatform {
  /** Ein Aufruf, den `signal` beim Anbieter beendet. */
  async function called<T>(
    signal: AbortSignal | undefined,
    run: (provider: Source, call: string) => Promise<PrReply<T>>
  ): Promise<PrReply<T>> {
    const provider = source()
    if (!provider) return { reason: 'switched-off' }
    if (signal?.aborted) return { reason: 'cancelled' }
    const call = randomUUID()
    const cancel = () => void provider.cancel({ call })
    signal?.addEventListener('abort', cancel, { once: true })
    try {
      return await run(provider, call)
    } finally {
      signal?.removeEventListener('abort', cancel)
    }
  }
  /** Wirft der Anbieter, statt einen Grund zu nennen, kann schon etwas geschrieben sein. */
  async function interacted(request: PrInteraction): Promise<PrReply<null>> {
    try {
      return await called(undefined, (provider, call) => provider.interact({ environment, call, request }))
    } catch {
      return { reason: writesRemote(request) ? 'maybe-written' : 'unavailable' }
    }
  }
  return {
    kind: 'azure-devops',
    repositoryOf(url) {
      const origin = azureOrigin(url)
      return origin && azureRepository(origin)
    },
    account: async () => undefined,
    tip: async () => undefined,
    list: (_repository, signal, numbers = []) =>
      called(signal, (provider, call) => provider.list({ environment, call, numbers: [...numbers] })),
    async inspect(repository, pr, local, signal) {
      if (!pr.platform) return { reason: 'invalid' }
      // Seit dem letzten Abgleich zeigt `origin` woanders hin; dort kann dieselbe Nummer ein anderer PR sein.
      if (!sameRepository(pr.platform, { repository })) return { reason: 'stale' }
      const { number } = pr.platform
      const read = await called(signal, (provider, call) => provider.inspect({ environment, call, number }))
      if ('reason' in read) return onlyLocal(read.reason, local)
      const online = inspectionOf(read.value, repository)
      if (!local) return { value: online }
      if (local.head !== online.head || local.base !== online.base) return onlyLocal('differs', local)
      const { diffMissing: _missing, diff: _diff, commits: _commits, dirty: _dirty, ...rest } = online
      return { value: { ...local, ...rest } }
    },
    publish: unsupported,
    merge: unsupported,
    async pair(pr, request) {
      const { branch, base } = pr
      if (!branch || !base) return { reason: 'invalid' }
      const found = await called(undefined, (provider, call) =>
        provider.pair({ environment, call, request, branch, base })
      )
      return 'reason' in found ? found : { value: { ...pr, platform: found.value.platform, approval: null } }
    },
    async interact(pr, request) {
      if (request.op !== 'comment' && (!pr.local || pr.description !== request.local)) return { reason: 'stale' }
      const done = await interacted(request)
      if ('reason' in done) return done
      return { value: request.op === 'pull' ? { ...pr, description: request.previous, approval: null } : pr }
    }
  }
}
