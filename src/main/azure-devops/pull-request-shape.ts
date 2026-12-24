/**
 * Ein Pull Request des Dienstes in der Form von Minimap (azure-devops/06): Felder nach der Tabelle im Plan, Gründe und
 * was Lesen und Schreiben gemeinsam prüfen. Aus fremden Texten werden Titel in einer Zeile und Namen ohne Mailadressen.
 */
import { azurePullRequestUrl, azureRepository, type AzureOrigin } from '../../shared/azure-devops/origin'
import type { AzureReason } from '../../shared/azure-devops/reasons'
import type { prSourceReasons } from '../../shared/pr-source'
import { prStages, type PullRequest } from '../../shared/pull-requests'
import type { AzureDevOps, AzurePerson, AzurePullRequest, AzureThread } from '../ports/azure-devops'
import { cleaned, oneLine, plainName } from './outside-text'

type SourceReason = (typeof prSourceReasons)[number] | 'unavailable'
export type Answer<T> = { value: T } | { reason: SourceReason }

export const refused = (reason: AzureReason): { reason: SourceReason } => ({
  reason: reason === 'too-many' ? 'unavailable' : reason
})
export const branchOf = (ref: string): string => ref.replace(/^refs\/heads\//, '')
const sameName = (one: string, other: string): boolean => one.toLowerCase() === other.toLowerCase()

/** Ob der PR im Repository aus `origin` liegt; die Nummer gilt für die ganze Organisation. */
export const belongs = (row: AzurePullRequest, { project, repository }: AzureOrigin): boolean =>
  sameName(row.repository, repository) && (row.project === undefined || sameName(row.project, project))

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

export function shownPullRequest(
  row: AzurePullRequest,
  origin: AzureOrigin,
  me: AzurePerson | undefined,
  threads?: readonly AzureThread[]
): PullRequest {
  const labels = row.labels.map(oneLine)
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
      url: azurePullRequestUrl(origin, row.number),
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

/** Der Name zum Zeigen: Ist er selbst eine Mailadresse, steht nur, dass es ein Konto gibt. */
export const loginOf = (me: AzurePerson | undefined): string | null => (me ? plainName(me.name) || '–' : null)

/**
 * Der Anfang der Kennung, wenn die Rückfrage das Konto sonst nicht nennen könnte. Nur zum Zeigen: `loginOf` bleibt beim
 * Strich, damit `own` und die Liste nicht davon abhängen.
 */
export const shortAccount = (id: string): string => (/^[\w-]{9,}$/.test(id) ? id.slice(0, 8) + '…' : '–')

export async function baseOf(
  azure: Pick<AzureDevOps, 'branchTip'>,
  origin: AzureOrigin,
  row: AzurePullRequest,
  signal: AbortSignal
): Promise<Answer<string>> {
  // Nach dem Abschluss enthält das Ziel den PR schon; dann zeigt nur der Stand von damals die Änderungen.
  if (row.status !== 'active') return { value: row.mergedInto ?? '' }
  const tip = await azure.branchTip(origin, origin.repository, branchOf(row.target), signal)
  if ('reason' in tip) return refused(tip.reason)
  return tip.value ? { value: tip.value } : { reason: 'not-found-or-denied' }
}
