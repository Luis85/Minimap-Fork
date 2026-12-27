/**
 * Pull Requests vom Datensatz bis zur Plattform ohne Netz (git/14): Git, `gh` und `az` sind Attrappen auf der Ebene ihrer
 * Antworten; PR-Dienst, Adapter von Git und GitHub und der Anbieter von Azure DevOps sind echt. Drei Datensätze: `hub`
 * liegt auf GitHub, `azure` auf Azure DevOps, `lokal` auf keiner Plattform.
 */
import { vi } from 'vitest'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import type { GitHubCall } from '@src/main/adapters/github-cli/command'
import { createAzurePullRequests } from '@src/main/azure-devops'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { sourcePlatform } from '@src/main/pull-requests'
import type { AbsolutePath } from '@src/shared/brands'
import type { PrPlatform } from '@src/shared/pr-platform'
import { fakeAzureDevOps, fakeAzureWrites } from '../fakes/azure-devops'
import { memoryFiles } from '../fakes/memory-files'
import { BASE, HEAD, pullRequestService, recorded } from './pull-request-operations'

const at = { url: '', draft: false, head: HEAD, labels: [], author: 'Ada' }
const github: PrPlatform = { ...at, kind: 'github', repository: 'acme/shop', number: 7 }
export const azureDevOps: PrPlatform = { ...at, kind: 'azure-devops', repository: 'nordlicht/App/app', number: 12 }
const ORIGIN = { github: 'https://github.com/acme/shop.git', azure: 'https://dev.azure.com/nordlicht/App/_git/app' }

export const TICKET = '.scratch/export/issues/01-csv.md'
export const PATCH =
  'diff --git a/src/csv.ts b/src/csv.ts\n--- a/src/csv.ts\n+++ b/src/csv.ts\n@@ -1 +1 @@\n-alt\n+neu\n'
export const RUN = {
  ...{ id: 71, name: 'Prüfung', head_sha: HEAD, run_attempt: 2, run_number: 14 },
  ...{ status: 'completed', conclusion: 'failure', event: 'push', created_at: '2026-12-26' }
}

export const recordFiles = (): Record<string, string> => ({
  ...recorded('hub', { platform: github }).file,
  ...recorded('azure', { platform: azureDevOps }).file,
  ...recorded('lokal', { tickets: [TICKET] }).file
})

/** `git`, wie der Dienst es fragt; alles andere scheitert. */
const gitWith =
  (origin: string): HostPlatform['runGit'] =>
  async (args, { cwd }) => {
    const asked = args.join(' ')
    const answers: [RegExp, string][] = [
      [/remote get-url --all origin$/, origin],
      [/rev-parse --verify refs\/heads\/main\^/, BASE],
      [/rev-parse --verify refs\/heads\/feature\//, HEAD],
      [/worktree list --porcelain$/, `worktree ${cwd}\nHEAD ${BASE}\nbranch refs/heads/main\n`],
      [/ diff --no-ext-diff /, PATCH],
      [/ log --no-show-signature /, 'aaaaaaaa Export']
    ]
    const found = answers.find(([pattern]) => pattern.test(asked))
    return {
      stdout: found ? found[1] + (found[1].endsWith('\n') ? '' : '\n') : '',
      stderr: '',
      exitCode: found ? 0 : 1
    }
  }

function answered(path: string): unknown {
  const side = (name: string, sha: string) => ({ ref: name, sha, repo: { full_name: 'acme/shop' } })
  if (path === 'user') return { login: 'Ada' }
  if (path === 'repos/acme/shop/pulls/7')
    return {
      ...{ number: 7, title: 'Export', body: 'Text', draft: false, state: 'open', merged_at: null, user: null },
      ...{ comments: 0, review_comments: 0, labels: [] },
      ...{ head: side('feature/hub', HEAD), base: side('main', BASE) }
    }
  const check = { id: 1, name: 'Bau', status: 'completed', conclusion: 'success', head_sha: HEAD }
  if (path.includes('/7/comments?')) return []
  if (path.includes('/check-runs')) return { total_count: 1, check_runs: [check] }
  if (path.includes('/status?')) return { total_count: 0, sha: HEAD, statuses: [] }
  if (path.includes('/actions/runs?')) return { workflow_runs: [RUN], total_count: 1 }
  if (path.endsWith('/actions/runs/71')) return RUN
  return undefined
}

/** `gh` mit Netz; das Protokoll trägt ein Token, das niemand sehen darf. */
export const onlineGh: GitHubCall = async (args) => {
  if (args[0] === 'run') return 'Bau rot\ntoken=ghp_geheimes0token'
  return args[0] === 'auth' ? true : answered(args[3] ?? '')
}
/** Ohne Netz kennt `gh` nur seine Anmeldung. */
export const offlineGh: GitHubCall = async (args) => (args[0] === 'auth' ? true : undefined)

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
  return azure
}

interface World {
  origin?: keyof typeof ORIGIN
  gh?: GitHubCall
  /** Ist die Erweiterung `azure-devops` an, und die Verbindung auf diesem Rechner bestätigt? */
  extension?: boolean
  confirmed?: boolean
  /** Das verbundene Projekt; `origin` gehört zu `App`. */
  project?: string
  files?: Record<string, string>
}

export function pullRequestWorld({
  origin = 'github',
  gh: answers = onlineGh,
  extension = true,
  confirmed = true,
  project = 'App',
  files = recordFiles()
}: World = {}) {
  const gh = vi.fn<GitHubCall>(answers)
  const azure = azureOnline()
  const source = createAzurePullRequests({
    ...{ azure, writes: fakeAzureWrites(), readOrigin: async () => ORIGIN[origin] },
    confirmed: async () => (confirmed ? { connection: { organization: 'nordlicht', project } } : undefined)
  })
  /** Die Aufrufe der Fähigkeit `pull-request-source`. */
  const provider = {
    ...source,
    inspect: vi.fn(source.inspect),
    list: vi.fn(source.list),
    account: vi.fn(source.account)
  }
  const remote = createPullRequestGit({ runGit: gitWith(ORIGIN[origin]) }, createGitHubClient(gh), (env) =>
    sourcePlatform(() => (extension ? provider : undefined), env as AbsolutePath)
  )
  const given = { files: memoryFiles(files), remote }
  return {
    ...{ gh, azure, provider, given, service: pullRequestService(given) },
    /** Wie oft etwas an Azure DevOps hinausging. */
    asked: () => Object.values(azure).reduce((sum, method) => sum + method.mock.calls.length, 0)
  }
}
