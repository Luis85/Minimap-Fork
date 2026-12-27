/**
 * Pull Requests lesen über den echten Anbieter von Azure DevOps (git/14): Er steckt in der Welt aus
 * `tests/support/pull-request-world.ts`, `az` ist eine Attrappe. Gefragt wird der PR-Dienst mit der Sicht eines Aufrufers;
 * das Tor davor gehört zur Erweiterung `pull-requests`, und deren Tests kennen `az` nicht.
 */
import { createAzurePullRequests } from '@src/main/azure-devops'
import type { CallerInEnvironment } from '@src/shared/agent-api/caller'
import { fakeAzureDevOps, fakeAzureWrites } from '@tests/fakes/azure-devops'
import { spiedSource } from '@tests/fakes/pull-request-source'
import { BASE, HEAD } from '@tests/support/pull-request-records'
import { ORIGIN, pullRequestWorld } from '@tests/support/pull-request-world'

/** `az` mit einem Pull Request. */
function azureOnline() {
  const azure = fakeAzureDevOps()
  const row = {
    ...{ number: 12, title: 'Export', description: '', status: 'active' as const, draft: false, head: HEAD },
    ...{ source: 'refs/heads/feature/azure', target: 'refs/heads/main', repository: 'app', project: 'App' },
    ...{ author: { id: 'andere', name: 'Alex' }, reviewers: [], labels: [], fork: false }
  }
  azure.pullRequest.mockResolvedValue({ value: row })
  azure.pullRequestThreads.mockResolvedValue({ value: [] })
  azure.pullRequestStatuses.mockResolvedValue({ value: [] })
  azure.pullRequestPolicies.mockResolvedValue({
    value: [{ name: 'Bau', status: 'approved', required: true }]
  })
  azure.pullRequestRuns.mockResolvedValue({ value: [] })
  azure.branchTip.mockResolvedValue({ value: BASE })
  azure.account.mockResolvedValue({ value: { id: 'ich', name: 'Kim' } })
  return { azure, row }
}

interface AzureWorld extends Omit<NonNullable<Parameters<typeof pullRequestWorld>[0]>, 'provider'> {
  /** Ist die Verbindung auf diesem Rechner bestätigt? */
  confirmed?: boolean
  /** Das verbundene Projekt; `origin` gehört zu `App`. */
  project?: string
}

export function azureWorld({ origin = 'azure', confirmed = true, project = 'App', ...given }: AzureWorld = {}) {
  const { azure, row } = azureOnline()
  const provider = spiedSource(
    createAzurePullRequests({
      ...{ azure, writes: fakeAzureWrites(), readOrigin: async () => ORIGIN[origin] },
      confirmed: async () => (confirmed ? { connection: { organization: 'nordlicht', project } } : undefined)
    })
  )
  const world = pullRequestWorld({ ...given, origin, provider })
  return {
    ...{ ...world, azure, row },
    /** Einzelheiten, wie dieser Aufrufer sie sieht. */
    inspect: (
      caller: CallerInEnvironment,
      id: string,
      { local = false, signal = new AbortController().signal }: { local?: boolean; signal?: AbortSignal } = {}
    ) => world.service.readingFor(caller.environment, caller).inspect(id, local, signal),
    /** Wie oft etwas an Azure DevOps hinausging. */
    sent: () => Object.values(azure).reduce((sum, method) => sum + method.mock.calls.length, 0)
  }
}
