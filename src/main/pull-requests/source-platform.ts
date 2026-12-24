/**
 * Die Plattform, die eine Erweiterung über `pull-request-source` anbindet (ADR 0052, azure-devops/06), in der Form des
 * Ports `PullRequestPlatform`. Der Anbieter wird bei jedem Aufruf neu gefragt: Ist seine Erweiterung aus, gilt
 * `switched-off`, und es geht nichts hinaus. Schreiben kommt mit azure-devops/10 und 11.
 */
import { randomUUID } from 'node:crypto'
import { azureOrigin, azureRepository } from '../../shared/azure-devops/origin'
import { allPassed } from '../../shared/pr-checks'
import { sameRepository } from '../../shared/pr-platform'
import type { AbsolutePath } from '../../shared/brands'
import type { ImplOf } from '../../shared/capabilities'
import type { PrInspection } from '../../shared/pull-requests'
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
function inspectionOf({ pr, base, comments, login, checks }: PrSourceDetails, repository: string): PrInspection {
  return {
    head: pr.platform?.head ?? '',
    base,
    repository,
    description: pr.description,
    comments,
    ...(login !== null && { login }),
    diff: '',
    diffMissing: true,
    commits: [],
    checks: checks.items,
    ...(pr.platform?.signals && { signals: { ...pr.platform.signals, ci: ciOf(checks) } }),
    ...(checks.complete && { checksPassed: allPassed(checks.items) }),
    dirty: false
  }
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
      if ('reason' in read) return read
      const online = inspectionOf(read.value, repository)
      if (!local) return { value: online }
      // Wie bei GitHub: Weicht der lokale Stand ab, gilt er, ohne Angaben der Plattform.
      if (local.head !== online.head || local.base !== online.base) return { value: local }
      const { diffMissing: _missing, diff: _diff, commits: _commits, dirty: _dirty, ...rest } = online
      return { value: { ...local, ...rest } }
    },
    publish: unsupported,
    merge: unsupported,
    pair: unsupported,
    interact: unsupported
  }
}
