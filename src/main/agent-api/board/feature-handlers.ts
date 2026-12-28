/**
 * Die Handler von „Ein Feature ändern“ (workflow-board/80), alle über den Dienst `boardFeatures` der geprüften Umgebung.
 * Hier steht nur, wie ihre Eingaben, Antworten und Ablehnungen heißen.
 */
import type { CreateResult, FeatureEditResult, SunsetResult } from '../../../shared/workflow/model'
import type { AgentCall } from '../../../shared/agent-api/define-operation'
import type * as ops from '../../../shared/agent-api/operations/change-a-feature'
import type { FileReason } from '../../../shared/file-problem'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import type { BoardFeatures, FeatureWrite } from '../../ports/board-features'
import type { EnvironmentServices, KernelServices } from '../../ports/environment-services'
import { callerScope, type OperationHandler } from '../gate'

export interface BoardFeatureHandlerParts {
  services: EnvironmentServices<Pick<KernelServices, 'boardFeatures'>>
}

type Unsaved = Exclude<FeatureEditResult | SunsetResult, { kind: 'saved' }>
type Unchanged = 'not-found' | 'outside-scope' | 'credential-file' | 'write-failed'

/** Der Grund des Datei-Ports als Grund der Operation. */
function wordOf(reason: FileReason): 'outside-scope' | 'credential-file' | 'write-failed' {
  if (reason === 'credential-file') return reason
  return reason === 'outside' ? 'outside-scope' : 'write-failed'
}

/** Warum ein Feature blieb, wie es ist; `changed` hat nur, wer einen Stand nennt. */
function unchanged(result: Exclude<Unsaved, { kind: 'changed' }>): { reason: Unchanged; detail?: RefusalDetail }
function unchanged(result: Unsaved): { reason: Unchanged | 'revision-changed'; detail?: RefusalDetail }
function unchanged(result: Unsaved): { reason: Unchanged | 'revision-changed'; detail?: RefusalDetail } {
  if (result.kind === 'changed') return { reason: 'revision-changed' }
  if (result.kind === 'refused') return { reason: result.reason === 'gone' ? 'not-found' : 'outside-scope' }
  const { reason, entry } = result
  const file = { reason, entry, ...('tickets' in result && { done: result.tickets }) }
  return { reason: wordOf(reason), detail: { file } }
}

const INVALID = {
  name: 'invalid-name',
  reserved: 'reserved-name',
  root: 'board-unavailable',
  // Diese Gründe gibt ein neues Feature nicht.
  sunset: 'write-failed',
  image: 'write-failed'
} as const

/** Warum kein Feature entstand. */
function notCreated(result: Exclude<CreateResult, { kind: 'created' }>) {
  if (result.kind === 'invalid') return { reason: INVALID[result.reason] }
  if (result.kind === 'exists')
    return { reason: 'name-taken' as const, detail: { file: { reason: 'exists' as const, entry: result.path } } }
  const { reason, entry, created } = result
  const file = { reason, entry, ...(created.length > 0 && { left: created }) }
  return { reason: wordOf(reason), detail: { file } }
}

/** Ein Feature aus einem Aufruf für mehrere: sein neuer Stand oder warum es blieb, wie es war. */
export function featureChange({ feature, result }: { feature: string; result: FeatureWrite }) {
  if (result.kind === 'saved') return { feature, revision: result.revision }
  const { reason, detail } = unchanged(result)
  const file = detail?.file && { reason: detail.file.reason, entry: detail.file.entry }
  return { feature, reason, ...(file && { file }) }
}

export function boardFeatureHandlers({ services }: BoardFeatureHandlerParts) {
  /** Ein Handler über dem Dienst der geprüften Umgebung. */
  const over = <Op extends AgentCall>(
    run: (
      features: BoardFeatures,
      input: Parameters<OperationHandler<Op>['run']>[0]['input']
    ) => Promise<Awaited<ReturnType<OperationHandler<Op>['run']>>>
  ): OperationHandler<Op> => ({
    scope: callerScope,
    run: ({ caller, scope: { environment }, input }) =>
      services.use('boardFeatures', { caller, environment }, (features) => run(features, input))
  })
  const changed = (feature: string, result: FeatureWrite) =>
    result.kind === 'saved' ? { ok: true as const, value: { feature, revision: result.revision } } : unchanged(result)

  return {
    'board.create-feature': over<typeof ops.boardCreateFeature>(
      async (features, { feature, firstTicket, ...input }) => {
        const made = await features.create({ ...input, slug: feature, startSession: firstTicket })
        if (made.kind !== 'created') return notCreated(made)
        const { path: folder, ticket, revision } = made
        const value = { feature, folder, revision, ...(ticket !== undefined && { ticket }) }
        return { ok: true, value: { ...value, worktreesKnown: features.worktreesKnown() } }
      }
    ),
    'board.edit-feature': over<typeof ops.boardEditFeature>(
      async (features, { feature, revision, title, description, epic }) =>
        changed(
          feature,
          await features.edit({ ...{ feature, title, description }, hash: revision, epic: epic === null ? '' : epic })
        )
    ),
    'board.assign-epic': over<typeof ops.boardAssignEpic>(async (features, { epic, features: wanted }) => {
      const named = wanted.map(({ feature, revision }) => ({ feature, hash: revision }))
      return { ok: true, value: { features: (await features.assignEpic(epic ?? '', named)).map(featureChange) } }
    }),
    'board.sunset-feature': over<typeof ops.boardSunsetFeature>(async (features, { feature, reason = '' }) =>
      withTickets(features, feature, await features.sunset(feature, reason))
    ),
    'board.revive-feature': over<typeof ops.boardReviveFeature>(async (features, { feature, restoreTickets = false }) =>
      withTickets(features, feature, await features.revive(feature, restoreTickets))
    ),
    'board.link-feature-session': over<typeof ops.boardLinkFeatureSession>(async (features, { feature, session }) =>
      changed(feature, await features.linkSession(feature, session))
    ),
    'board.unlink-feature-session': over<typeof ops.boardUnlinkFeatureSession>(
      async (features, { feature, sessions }) => changed(feature, await features.unlinkSessions(feature, sessions))
    ),
    'board.link-epic-session': over<typeof ops.boardLinkEpicSession>(async (features, { epic, session }) =>
      features.linkEpicSession(epic, session).kind === 'saved'
        ? { ok: true, value: { epic } }
        : { reason: 'write-failed' }
    )
  } as const
}

function withTickets(features: BoardFeatures, feature: string, result: Awaited<ReturnType<BoardFeatures['sunset']>>) {
  if (result.kind !== 'saved') return unchanged(result)
  const { revision, tickets } = result
  return { ok: true as const, value: { feature, revision, tickets, worktreesKnown: features.worktreesKnown() } }
}
