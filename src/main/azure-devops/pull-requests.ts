/**
 * Pull Requests des Repositorys aus `origin` (azure-devops/06): die Umsetzung von `pull-request-source`. Ein Aufruf geht
 * nur hinaus, wenn die Verbindung auf diesem Rechner bestätigt ist und `origin` zu ihrem Projekt gehört. Aus fremden
 * Texten werden hier Titel in einer Zeile und Namen ohne Mailadressen; Beschreibung und Kommentare bleiben Text.
 */
import type { AbsolutePath } from '../../shared/brands'
import { organizationUrl, sameConnection, type AzureConnection } from '../../shared/azure-devops/connection'
import { azureOrigin, azureRepository, type AzureOrigin } from '../../shared/azure-devops/origin'
import type { AzureReason } from '../../shared/azure-devops/reasons'
import type { ImplOf } from '../../shared/capabilities'
import type { prSourceReasons } from '../../shared/pr-source'
import { prStages, type PullRequest } from '../../shared/pull-requests'
import {
  PULL_REQUESTS_AT_ONCE,
  type AzureAnswer,
  type AzureDevOps,
  type AzurePerson,
  type AzurePullRequest,
  type AzurePullRequestStatus,
  type AzureThread,
  type ReadOriginUrl
} from '../ports/azure-devops'
import type { Disposable } from '../ports/disposable'
import { cleaned, oneLine, plainName } from './outside-text'
import { readChecks } from './pull-request-checks'

type SourceReason = (typeof prSourceReasons)[number] | 'unavailable'
type Answer<T> = { value: T } | { reason: SourceReason }

/** So viele abgeschlossene und verworfene PRs stehen in der Liste. */
const CLOSED_LIMIT = 200
/** Mehr offene PRs gelten als unlesbar, statt still zu fehlen. */
const OPEN_LIMIT = 2000

interface Parts {
  azure: AzureDevOps
  readOrigin: ReadOriginUrl
  confirmed: (root: AbsolutePath) => Promise<{ connection: AzureConnection } | undefined>
}

const refused = (reason: AzureReason): { reason: SourceReason } => ({
  reason: reason === 'too-many' ? 'unavailable' : reason
})
const branchOf = (ref: string): string => ref.replace(/^refs\/heads\//, '')
const sameName = (one: string, other: string): boolean => one.toLowerCase() === other.toLowerCase()

function signalsOf(row: AzurePullRequest, me: AzurePerson | undefined, threads: readonly AzureThread[] | undefined) {
  return {
    ci: 'unknown' as const,
    requested: row.reviewers.some(({ id, vote }) => id === me?.id && vote === 0),
    changesRequested: row.reviewers.some(({ vote }) => vote < 0),
    unresolved: threads?.filter(({ open }) => open).length ?? 0,
    // Threads liest erst das Öffnen; davor ist ihre Zahl unbekannt.
    partial: threads === undefined
  }
}

function shownPullRequest(
  row: AzurePullRequest,
  origin: AzureOrigin,
  me: AzurePerson | undefined,
  threads?: readonly AzureThread[]
): PullRequest {
  const labels = row.labels.map(oneLine)
  const path = [origin.project, '_git', origin.repository, 'pullrequest', String(row.number)]
  return {
    id: ['azure-devops', ...azureRepository(origin).toLowerCase().split('/').map(encodeURIComponent), row.number].join(
      '--'
    ),
    title: oneLine(row.title),
    description: cleaned(row.description),
    stage: prStages.find((stage) => labels.includes('stage:' + stage)) ?? null,
    // Azure DevOps kennt keine Zuweisungen.
    assignees: [],
    branch: branchOf(row.source),
    base: branchOf(row.target),
    contextId: null,
    worktree: null,
    platform: {
      kind: 'azure-devops',
      repository: azureRepository(origin),
      number: row.number,
      url: [organizationUrl(origin.organization), ...path.map(encodeURIComponent)].join('/'),
      head: row.head ?? '',
      draft: row.draft,
      labels,
      author: plainName(row.author.name),
      ...(me && { own: row.author.id === me.id }),
      ...(row.status === 'active' && { signals: signalsOf(row, me, threads) })
    },
    merged: row.status === 'completed',
    closed: row.status !== 'active',
    blockers: labels.includes('blocked') ? ['blocked'] : [],
    tickets: [],
    favorite: false,
    notes: [],
    approval: null,
    local: false
  }
}

const closedLast = (one: AzurePullRequest, other: AzurePullRequest): number =>
  (Date.parse(other.closedAt ?? '') || 0) - (Date.parse(one.closedAt ?? '') || 0) || other.number - one.number

/** Der Name zum Zeigen: Ist er selbst eine Mailadresse, steht nur, dass es ein Konto gibt. */
const loginOf = (me: AzurePerson | undefined): string | null => (me ? plainName(me.name) || '–' : null)

export function createAzurePullRequests({ azure, readOrigin, confirmed }: Parts) {
  const running = new Map<string, AbortController>()

  /** Verbindung und Repository, oder warum kein Aufruf hinausgeht. */
  async function originOf(environment: AbsolutePath): Promise<Answer<AzureOrigin>> {
    const connection = (await confirmed(environment))?.connection
    if (!connection) return { reason: 'not-connected' }
    const origin = azureOrigin(await readOrigin(environment))
    if (!origin || !sameConnection(origin, connection)) return { reason: 'other-project' }
    return { value: { ...connection, repository: origin.repository } }
  }

  async function started<T>(
    environment: AbsolutePath,
    call: string,
    work: (origin: AzureOrigin, signal: AbortSignal) => Promise<Answer<T>>
  ): Promise<Answer<T>> {
    const controller = new AbortController()
    running.set(call, controller)
    try {
      const origin = await originOf(environment)
      if ('reason' in origin) return origin
      const answer = await work(origin.value, controller.signal)
      return controller.signal.aborted ? { reason: 'cancelled' } : answer
    } finally {
      running.delete(call)
    }
  }

  /** Höchstens `limit`; ob es mehr gibt, zeigt die volle Zahl. */
  async function pages(
    origin: AzureOrigin,
    status: AzurePullRequestStatus,
    limit: number,
    signal: AbortSignal
  ): Promise<AzureAnswer<AzurePullRequest[]>> {
    const rows: AzurePullRequest[] = []
    while (rows.length < limit) {
      const page = await azure.pullRequests(origin, origin.repository, { status, skip: rows.length }, signal)
      if ('reason' in page) return page
      rows.push(...page.value)
      if (page.value.length < PULL_REQUESTS_AT_ONCE) break
    }
    return { value: rows }
  }

  const belongs = (row: AzurePullRequest, { project, repository }: AzureOrigin): boolean =>
    sameName(row.repository, repository) && (row.project === undefined || sameName(row.project, project))

  async function missing(origin: AzureOrigin, numbers: readonly number[], signal: AbortSignal) {
    const rows = await Promise.all(numbers.map((number) => azure.pullRequest(origin, number, signal)))
    // Gelöscht oder ohne Zugriff fehlt der PR; jeder andere Grund ließe ihn still auf dem alten Stand stehen.
    const failed = rows.flatMap((row) => ('reason' in row ? [row.reason] : [])).find((r) => r !== 'not-found-or-denied')
    return failed ? refused(failed) : { value: rows.flatMap((row) => ('value' in row ? [row.value] : [])) }
  }

  async function list(origin: AzureOrigin, numbers: readonly number[], signal: AbortSignal) {
    const [open, completed, abandoned, account] = await Promise.all([
      pages(origin, 'active', OPEN_LIMIT, signal),
      pages(origin, 'completed', CLOSED_LIMIT, signal),
      pages(origin, 'abandoned', CLOSED_LIMIT, signal),
      azure.account(origin, signal)
    ])
    if ('reason' in open) return refused(open.reason)
    if ('reason' in completed) return refused(completed.reason)
    if ('reason' in abandoned) return refused(abandoned.reason)
    if (open.value.length >= OPEN_LIMIT) return { reason: 'unavailable' as const }
    const me = 'value' in account ? account.value : undefined
    const closed = [...completed.value, ...abandoned.value].sort(closedLast).slice(0, CLOSED_LIMIT)
    const rows = new Map([...open.value, ...closed].map((row) => [row.number, row]))
    const absent = numbers.filter((number) => !rows.has(number))
    const linked = await missing(origin, absent, signal)
    if ('reason' in linked) return linked
    for (const row of linked.value) rows.set(row.number, row)
    const items = [...rows.values()].filter((row) => belongs(row, origin))
    return { value: { items: items.map((row) => shownPullRequest(row, origin, me)), login: loginOf(me) } }
  }

  async function baseOf(origin: AzureOrigin, row: AzurePullRequest, signal: AbortSignal): Promise<Answer<string>> {
    // Nach dem Abschluss enthält das Ziel den PR schon; dann zeigt nur der Stand von damals die Änderungen.
    if (row.status !== 'active') return { value: row.mergedInto ?? '' }
    const tip = await azure.branchTip(origin, origin.repository, branchOf(row.target), signal)
    if ('reason' in tip) return refused(tip.reason)
    return tip.value ? { value: tip.value } : { reason: 'not-found-or-denied' }
  }

  async function inspect(origin: AzureOrigin, number: number, signal: AbortSignal) {
    const row = await azure.pullRequest(origin, number, signal)
    if ('reason' in row) return refused(row.reason)
    if (!belongs(row.value, origin)) return { reason: 'not-found-or-denied' as const }
    const [base, threads, account, checks] = await Promise.all([
      baseOf(origin, row.value, signal),
      azure.pullRequestThreads(origin, origin.repository, number, signal),
      azure.account(origin, signal),
      readChecks(azure, origin, origin.repository, row.value, signal)
    ])
    if ('reason' in base) return base
    if ('reason' in threads) return refused(threads.reason)
    const me = 'value' in account ? account.value : undefined
    const comments = threads.value.flatMap((thread) =>
      thread.comments.map(({ author, text }) => `${plainName(author) || '–'} · ${cleaned(text)}`)
    )
    const pr = shownPullRequest(row.value, origin, me, threads.value)
    return { value: { pr, base: base.value, comments, login: loginOf(me), checks } }
  }

  return {
    list: ({ environment, call, numbers }) =>
      started(environment, call, (origin, signal) => list(origin, numbers, signal)),
    inspect: ({ environment, call, number }) =>
      started(environment, call, (origin, signal) => inspect(origin, number, signal)),
    async cancel({ call }) {
      running.get(call)?.abort()
      return { value: undefined }
    },
    dispose() {
      for (const controller of running.values()) controller.abort()
    }
  } satisfies ImplOf<'pull-request-source', 'main'> & Disposable
}
