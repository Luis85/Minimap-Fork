/**
 * Was ein Fenster an Features und Epics ändert (workflow-board/80): je Anfrage eine Operation aus `change-a-feature.ts` am
 * Tor, mit der Antwortform, die die Oberfläche kennt. Die Markierungen `autopilot` und `fastlane` nimmt keine davon;
 * „Feature bearbeiten“ setzt sie danach über dieselben Einträge wie die Schalter (`board-decisions.ts`, workflow-board/86).
 */
import type * as v from 'valibot'
import * as change from '../../../shared/agent-api/operations/change-a-feature'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import type { workflow } from '../../../shared/contract/workflow'
import { fileProblem } from '../../../shared/file-problem'
import type {
  CreateResult,
  EpicAssignment,
  FeatureEditResult,
  FeatureMarkWrite,
  SunsetResult
} from '../../../shared/workflow/model'
import type { WindowConnection } from '../../ports/connection'
import type { AgentOperationParts } from './agent-operations'
import { askExplained } from './gate-answers'

type Entry = keyof typeof workflow
type Input<Name extends Entry> = (typeof workflow)[Name] extends { input: infer Schema extends v.GenericSchema }
  ? v.InferOutput<Schema>
  : never

/** Die Schalter eines Features, wie `board-decisions.ts` sie schreibt. */
interface FeatureMarkSwitches {
  setFeatureAutopilot(
    input: { autopilot: boolean; features: string[] },
    sender: WindowConnection
  ): Promise<FeatureMarkWrite[]>
  setFeatureFastlane(
    input: { fastlane: boolean; features: string[] },
    sender: WindowConnection
  ): Promise<FeatureMarkWrite[]>
}

type RefusedFile = RefusalDetail['file']
type FeatureFile = Pick<NonNullable<RefusedFile>, 'reason' | 'entry'>

/** Warum ein Feature blieb, wie es ist, in den Worten des Fensters. */
function unchanged(reason: string, file: FeatureFile | undefined): Exclude<FeatureEditResult, { kind: 'saved' }> {
  if (file) return { kind: 'failed', ...fileProblem(file.reason, file.entry) }
  if (reason === 'revision-changed') return { kind: 'changed' }
  if (reason === 'write-failed') return { kind: 'failed', ...fileProblem('failed', '') }
  return { kind: 'refused', reason: reason === 'not-found' ? 'gone' : 'outside' }
}

/** Was mit jedem Feature geschah, wenn eine Operation mehrere ändert. */
export const markWrites = (
  features: readonly { feature: string; reason?: string | undefined; file?: FeatureFile | undefined }[]
): FeatureMarkWrite[] =>
  features.map(({ feature, reason, file }) => ({
    feature,
    result: reason === undefined ? { kind: 'saved' } : unchanged(reason, file)
  }))

/** Dasselbe fürs Einstellen und Wiederbeleben, dazu wie viele Tickets davor schon geändert waren. */
function sunsetRefused(reason: string, file: RefusedFile): SunsetResult {
  if (!file) return { kind: 'refused', reason: reason === 'not-found' ? 'gone' : 'outside' }
  return { kind: 'failed', ...fileProblem(file.reason, file.entry), tickets: file.done ?? 0 }
}

/** Warum kein Feature entstand. */
function notCreated(reason: string, file: RefusedFile): CreateResult {
  if (reason === 'name-taken') return { kind: 'exists', path: file?.entry ?? '' }
  if (file) return { kind: 'failed', ...fileProblem(file.reason, file.entry), created: file.left ?? [] }
  if (reason === 'invalid-name') return { kind: 'invalid', reason: 'name' }
  if (reason === 'reserved-name') return { kind: 'invalid', reason: 'reserved' }
  return { kind: 'invalid', reason: 'root' }
}

export function boardFeatureRoutes(operations: AgentOperationParts, marks: FeatureMarkSwitches) {
  const create = askExplained(operations, change.boardCreateFeature)
  const edit = askExplained(operations, change.boardEditFeature)
  const assign = askExplained(operations, change.boardAssignEpic)
  const sunset = askExplained(operations, change.boardSunsetFeature)
  const revive = askExplained(operations, change.boardReviveFeature)
  const link = askExplained(operations, change.boardLinkFeatureSession)
  const unlink = askExplained(operations, change.boardUnlinkFeatureSession)
  const linkEpic = askExplained(operations, change.boardLinkEpicSession)
  const edited = (answer: Awaited<ReturnType<typeof link>>): FeatureEditResult =>
    'value' in answer ? { kind: 'saved' } : unchanged(answer.reason, answer.detail?.file)

  return {
    async createFeature(
      { slug, startSession, ...input }: Input<'createFeature'>,
      sender: WindowConnection
    ): Promise<CreateResult> {
      const answer = await create({ ...input, feature: slug, firstTicket: startSession }, sender)
      if ('reason' in answer) return notCreated(answer.reason, answer.detail?.file)
      const { folder, ticket } = answer.value
      return { kind: 'created', path: folder, ticket }
    },
    async editFeature(
      { hash, epic, autopilot, fastlane, ...input }: Input<'editFeature'>,
      sender: WindowConnection
    ): Promise<FeatureEditResult> {
      const answer = await edit({ ...input, revision: hash, epic: epic === '' ? null : epic }, sender)
      if ('reason' in answer) return edited(answer)
      const features = [input.feature]
      const written = [
        ...(autopilot === undefined ? [] : await marks.setFeatureAutopilot({ autopilot, features }, sender)),
        ...(fastlane === undefined ? [] : await marks.setFeatureFastlane({ fastlane, features }, sender))
      ]
      return written.find(({ result }) => result.kind !== 'saved')?.result ?? { kind: 'saved' }
    },
    async assignEpic({ epic, features }: Input<'assignEpic'>, sender: WindowConnection): Promise<EpicAssignment[]> {
      if (features.length === 0) return []
      const named = features.map(({ feature, hash }) => ({ feature, revision: hash }))
      const answer = await assign({ epic: epic === '' ? null : epic, features: named }, sender)
      if ('reason' in answer)
        return features.map(({ feature }) => ({ feature, result: unchanged(answer.reason, answer.detail?.file) }))
      return markWrites(answer.value.features)
    },
    async sunsetFeature(
      { feature, reason, restoreTickets }: Input<'sunsetFeature'>,
      sender: WindowConnection
    ): Promise<SunsetResult> {
      const answer =
        reason === undefined
          ? await revive({ feature, restoreTickets }, sender)
          : await sunset({ feature, reason }, sender)
      return 'value' in answer
        ? { kind: 'saved', tickets: answer.value.tickets }
        : sunsetRefused(answer.reason, answer.detail?.file)
    },
    linkFeatureSession: async ({ feature, sessionId }: Input<'linkFeatureSession'>, sender: WindowConnection) =>
      edited(await link({ feature, session: sessionId }, sender)),
    unlinkFeatureSession: async ({ feature, sessionIds }: Input<'unlinkFeatureSession'>, sender: WindowConnection) =>
      edited(await unlink({ feature, sessions: sessionIds }, sender)),
    linkEpicSession: async ({ epic, sessionId }: Input<'linkEpicSession'>, sender: WindowConnection) => ({
      kind: 'value' in (await linkEpic({ epic, session: sessionId }, sender)) ? ('saved' as const) : ('failed' as const)
    })
  }
}
