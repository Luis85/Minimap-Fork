/**
 * Pull Requests vom Datensatz bis zur Plattform ohne Netz (git/14): Git und `gh` sind Attrappen auf der Ebene ihrer
 * Antworten, der Anbieter der Fähigkeit `pull-request-source` wird hineingereicht; PR-Dienst und Adapter von Git und
 * GitHub sind echt. Drei Datensätze: `hub` liegt auf GitHub, `azure` auf Azure DevOps, `lokal` auf keiner Plattform. Hier
 * steht keine Erweiterung: den echten Anbieter setzt `azure-devops` ein (`main/azure-devops/reading.testutil.ts`).
 */
import { vi } from 'vitest'
import { createPullRequestGit } from '@src/main/adapters/git-cli/pr-git'
import { createGitHubClient } from '@src/main/adapters/github-cli'
import type { GitHubCall } from '@src/main/adapters/github-cli/command'
import type { HostPlatform } from '@src/main/ports/host-platform'
import { sourcePlatform } from '@src/main/pull-requests'
import type { AbsolutePath } from '@src/shared/brands'
import type { PrPlatform } from '@src/shared/pr-platform'
import { memoryFiles } from '../fakes/memory-files'
import { fakePullRequestSource, type SpiedSource } from '../fakes/pull-request-source'
import { BASE, HEAD, recorded } from './pull-request-records'
import { pullRequestService } from './pull-request-service'

const at = { url: '', draft: false, head: HEAD, labels: [], author: 'Ada' }
const github: PrPlatform = { ...at, kind: 'github', repository: 'acme/shop', number: 7 }
export const azureDevOps: PrPlatform = { ...at, kind: 'azure-devops', repository: 'nordlicht/App/app', number: 12 }
export const ORIGIN = {
  github: 'https://github.com/acme/shop.git',
  azure: 'https://dev.azure.com/nordlicht/App/_git/app'
}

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

/** Der Anbieter mit dem gekoppelten Pull Request `azure`, wie Azure DevOps ihn nennt. */
const platformSource = () =>
  fakePullRequestSource({
    pr: { ...recorded('azure', { platform: azureDevOps }).pr, title: 'Export' },
    ...{ base: BASE, messages: [], login: 'Kim' },
    checks: { items: [{ name: 'Bau', state: 'passed', required: true }], complete: true }
  })

interface World {
  origin?: keyof typeof ORIGIN
  gh?: GitHubCall
  /** Der Anbieter für Azure DevOps; ohne Angabe eine Attrappe. */
  provider?: SpiedSource
  /** Ist die Erweiterung mit dem Anbieter an? */
  extension?: boolean
  files?: Record<string, string>
}

export function pullRequestWorld({
  origin = 'github',
  gh: answers = onlineGh,
  provider = platformSource(),
  extension = true,
  files = recordFiles()
}: World = {}) {
  const gh = vi.fn<GitHubCall>(answers)
  const remote = createPullRequestGit({ runGit: gitWith(ORIGIN[origin]) }, createGitHubClient(gh), (env) =>
    sourcePlatform(() => (extension ? provider : undefined), env as AbsolutePath)
  )
  const given = { files: memoryFiles(files), remote }
  return {
    ...{ gh, provider, given, service: pullRequestService(given) },
    /** Wie oft der Anbieter gefragt wurde, gleich wonach. */
    asked: () => Object.values(provider).reduce((sum, method) => sum + method.mock.calls.length, 0)
  }
}
