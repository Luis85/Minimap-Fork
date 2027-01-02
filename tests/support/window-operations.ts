/**
 * Das Tor, wie eine Route des Boards es für ihr Fenster fragt (workflow-board/71): die Operationen `board.*` und `workflows.*` mit ihren
 * echten Handlern über den Diensten eines Tests. Für die Routentests, deren Einträge am Tor antworten.
 */
import { createAgentApiGate } from '@src/main/agent-api'
import { boardChangeHandlers } from '@src/main/agent-api/board/change-handlers'
import { boardDecisionHandlers } from '@src/main/agent-api/board/decision-handlers'
import { boardFeatureHandlers } from '@src/main/agent-api/board/feature-handlers'
import { boardHandlers } from '@src/main/agent-api/board/handlers'
import { boardImportHandlers } from '@src/main/agent-api/board/import-handlers'
import { boardLookUpHandlers } from '@src/main/agent-api/board/look-up-handlers'
import { boardReviewHandlers } from '@src/main/agent-api/board/review-handlers'
import { boardReviewWriteHandlers } from '@src/main/agent-api/board/review-write-handlers'
import { boardOrderHandlers } from '@src/main/agent-api/board/order-handlers'
import { boardSettingsHandlers } from '@src/main/agent-api/board/settings-handlers'
import { ticketCopyHandlers } from '@src/main/agent-api/board/ticket-copy-handlers'
import { boardWatchHandlers } from '@src/main/agent-api/board/watch-handlers'
import { workflowAssistantHandlers } from '@src/main/agent-api/workflows/assistant-handlers'
import { workflowReadingHandlers } from '@src/main/agent-api/workflows/reading-handlers'
import { workflowSkillHandlers } from '@src/main/agent-api/workflows/skill-handlers'
import { workflowWritingHandlers } from '@src/main/agent-api/workflows/writing-handlers'
import { workflowRightsHandlers } from '@src/main/agent-api/workflows/rights-handlers'
import { grantRequestHandlers } from '@src/main/agent-api/workflows/request-handlers'
import { workflowRunHandlers } from '@src/main/agent-api/workflows/run-handlers'
import { workflowStartHandlers } from '@src/main/agent-api/workflows/start-handlers'
import { workflowSteerHandlers } from '@src/main/agent-api/workflows/steer-handlers'
import type { AccessRegister } from '@src/main/agent-api'
import type { AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { workflowsAskAssistant } from '@src/shared/agent-api/operations/ask-the-workflow-assistant'
import { boardShowTicketCopy } from '@src/shared/agent-api/operations/show-a-ticket-of-a-worktree'
import type { TicketCopyViews } from '@src/main/ports/ticket-copy-views'
import * as requests from '@src/shared/agent-api/operations/ask-for-a-grant'
import * as change from '@src/shared/agent-api/operations/change-a-ticket'
import * as features from '@src/shared/agent-api/operations/change-a-feature'
import * as imports from '@src/shared/agent-api/operations/import-requirements'
import * as decisions from '@src/shared/agent-api/operations/decide-about-tickets'
import * as rights from '@src/shared/agent-api/operations/decide-what-workflows-may-do'
import * as lookUp from '@src/shared/agent-api/operations/look-something-up-on-the-board'
import * as review from '@src/shared/agent-api/operations/read-the-review'
import * as runs from '@src/shared/agent-api/operations/read-the-workflow-runs'
import * as workflows from '@src/shared/agent-api/operations/read-the-workflows'
import * as order from '@src/shared/agent-api/operations/order-the-tickets'
import * as setUp from '@src/shared/agent-api/operations/set-up-the-board'
import * as starts from '@src/shared/agent-api/operations/start-a-workflow'
import * as steer from '@src/shared/agent-api/operations/steer-a-workflow-run'
import * as watch from '@src/shared/agent-api/operations/watch-the-board'
import * as skills from '@src/shared/agent-api/operations/write-workflows-as-skills'
import * as library from '@src/shared/agent-api/operations/write-the-workflows'
import * as write from '@src/shared/agent-api/operations/write-the-review'
import * as work from '@src/shared/agent-api/operations/work-with-the-board'
import { createConnectionScopes } from '@src/main/page/connection-scope'

const operations = [
  ...[work.boardShow, work.boardCreateTicket, work.boardMoveTicket],
  ...[change.boardCheckCriterion, change.boardRemoveCriterion, change.boardPlanCriterion, change.boardAddCriterion],
  ...[change.boardResolveTicket, change.boardReopenTicket, change.boardArchiveTicket, change.boardRestoreTicket],
  ...[change.boardAddReference, change.boardRemoveReference, change.boardLinkSession, change.boardUnlinkSession],
  ...[change.boardSetStatus],
  ...[features.boardCreateFeature, features.boardEditFeature, features.boardAssignEpic],
  ...[features.boardSunsetFeature, features.boardReviveFeature, features.boardLinkFeatureSession],
  ...[features.boardUnlinkFeatureSession, features.boardLinkEpicSession],
  ...[setUp.boardSetReviewHistory, setUp.boardSaveConfig, setUp.boardStoreConfigInRepo],
  ...[order.boardTicketOrder, order.boardOrderTickets],
  ...[setUp.boardSaveTemplate, setUp.boardDeleteTemplate, setUp.boardSeedTemplates],
  ...[setUp.boardSaveLocalTemplate, setUp.boardDeleteLocalTemplate, setUp.boardSeedLocalTemplates],
  ...[watch.boardWatch, watch.boardWatchConfig, watch.boardWatchTemplates, watch.boardWatchMap],
  ...[lookUp.boardCheckRoot, lookUp.boardTicketImage, lookUp.boardPlanTemplates],
  ...[lookUp.boardCheckFiles, lookUp.boardFeaturePlans, lookUp.boardReviewHistory, lookUp.boardTicketCopy],
  ...[imports.boardOpenImportSource, imports.boardSurveyImport, imports.boardPreviewImport, imports.boardRunImport],
  ...[boardShowTicketCopy, workflowsAskAssistant],
  ...[review.boardPointEvidence, review.boardPointAsset, review.boardExtraChoices, review.boardReturnHistory],
  ...[review.boardRecheckFiles, review.boardIndependentReview, review.boardRunbook, review.boardReviewNotes],
  ...[review.boardReviewDesign, review.boardAssignment],
  ...[write.boardUndoQuickAcceptance, write.boardReportBug, write.boardWritePointText, write.boardAddPointAsset],
  ...[write.boardRemovePointAsset, write.boardChooseExtra, write.boardSaveRunbook, write.boardBeginAssignment],
  ...[write.boardBeginReviewNotes, write.boardCorrectReviewNotes, write.boardAddReviewNote, write.boardEditReviewNote],
  ...[write.boardPublishReviewNote, write.boardWithdrawObjection, write.boardRemoveReviewNote],
  ...[write.boardHandOffReviewNotes, write.boardConfirmReviewNotes, write.boardReopenConfirmedNotes],
  ...[decisions.boardDecideTicket, decisions.boardQuickAcceptTicket, decisions.boardAdoptIndependentReview],
  ...[decisions.boardSetFeatureAutopilot, decisions.boardSetFeatureFastlane, decisions.boardSetIndependentReview],
  ...[workflows.workflowsList, workflows.workflowsOpen, workflows.workflowsVersion],
  ...[workflows.workflowsInspect, workflows.workflowsExportFile, workflows.workflowsSkillState],
  ...[library.workflowsCreate, library.workflowsSave, library.workflowsCopy, library.workflowsRename],
  ...[library.workflowsArchive, library.workflowsRemove, library.workflowsPublish, library.workflowsRestore],
  ...[library.workflowsImportDraft, skills.workflowsSkillWrite],
  ...[skills.workflowsSkillRename, skills.workflowsSkillRemove],
  ...[runs.workflowsWatchRuns, runs.workflowsWatchTriggers, runs.workflowsWatchStack],
  ...[runs.workflowsListRuns, runs.workflowsShowRun, runs.workflowsListTriggers],
  ...[runs.workflowsStartableAgents, runs.workflowsEffectPlan, runs.workflowsRunBasis],
  ...[requests.workflowsRequestGrant, requests.workflowsListGrantRequests, requests.workflowsWithdrawGrantRequest],
  ...[requests.workflowsPendingGrantRequests, requests.workflowsDecideGrantRequest],
  ...[requests.remoteGrants, requests.remoteDecideGrant],
  ...[rights.workflowsGrant, rights.workflowsRevoke, rights.workflowsSaveSecret, rights.workflowsActivate],
  ...[starts.workflowsStart, starts.workflowsRepeat, starts.workflowsTestService],
  ...[starts.workflowsDeactivate, starts.workflowsCatchUp],
  ...[steer.workflowsPause, steer.workflowsResume, steer.workflowsStop, steer.workflowsCancel],
  ...[steer.workflowsRestart, steer.workflowsFork, steer.workflowsCompensate, steer.workflowsAnswer],
  ...[steer.workflowsRetry, steer.workflowsReconcile, steer.workflowsIntercept]
] as const

/** Das Tor über diesen Diensten; ohne Register hat jeder jede Stufe. */
export function gateOfBoard(
  services: EnvironmentServices,
  access: Pick<AccessRegister, 'check' | 'peek' | 'onChange'> = {
    check: () => ({ ok: true, level: 'control' }),
    peek: () => ({ ok: true, level: 'control' }),
    onChange: () => ({ dispose: () => {} })
  },
  ticketCopies?: TicketCopyViews
) {
  return createAgentApiGate({
    operations,
    handlers: {
      ...boardHandlers({ services }),
      ...boardChangeHandlers({ services }),
      ...boardFeatureHandlers({ services }),
      ...boardDecisionHandlers({ services }),
      ...boardSettingsHandlers({ services }),
      ...boardOrderHandlers({ services }),
      ...boardWatchHandlers({ services }),
      ...boardLookUpHandlers({ services }),
      ...boardImportHandlers({ services }),
      ...boardReviewHandlers({ services }),
      ...boardReviewWriteHandlers({ services }),
      ...ticketCopyHandlers({ services, ticketCopies }),
      ...workflowReadingHandlers({ services }),
      ...workflowAssistantHandlers({ services }),
      ...workflowWritingHandlers({ services }),
      ...workflowSkillHandlers({ services }),
      ...workflowRunHandlers({ services }),
      ...workflowRightsHandlers({ services }),
      ...grantRequestHandlers({ services, nameOf: ({ kind }) => (kind === 'client' ? 'Codex' : 'Minimap') }),
      ...workflowStartHandlers({ services }),
      ...workflowSteerHandlers({ services })
    },
    access
  })
}

/** Was eine Route bekommt, um für ihr Fenster zu fragen. */
export const windowOperations = (
  services: EnvironmentServices,
  registry: AgentOperationParts['registry'],
  scopeOf: AgentOperationParts['scopeOf'] = createConnectionScopes(() => {}).scopeOf,
  ticketCopies?: TicketCopyViews
): AgentOperationParts => ({ gate: gateOfBoard(services, undefined, ticketCopies).forWindow, registry, scopeOf })
