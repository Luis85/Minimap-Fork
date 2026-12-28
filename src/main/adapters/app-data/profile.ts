import { turnProcess } from '../turn-process'
import { sessionLinks } from './session-links'
import { jsonPullRequests } from './pull-request-profile'
import { jsonReviews } from './review-profile'
import { jsonExtensions } from './extension-profile'
import { jsonCosts } from './cost-profile'
import type { Profile } from '../../ports/profile'
import { feedbackFile } from '../../ports/feedback-drafts'
import { jsonStore } from './atomic-store'
import { jsonInbox } from './inbox-profile'
import { jsonStudio } from './studio-profile'
import { jsonResearch } from './research-profile'
import { jsonEditor } from './editor-profile'
import { jsonWorktrees } from './worktree-profile'
import { jsonWorkflows } from './workflow-profile'
import { jsonProviderProfile } from './provider-profile'
import { jsonBoardConfig } from './board-config'
import type { ProjectPlaces } from '../../ports/project-places'
import type { PathPlatform } from '../../../shared/path-containment'
import { jsonInteractions } from './interaction-profile'
import { createAutopilotStore } from './autopilot-store'
import { createRunsStore } from './runs-store'
import { createAutopilotDecisionStore } from './decision-store'
import { createAutopilotQuestionStore } from './question-store'
import type { Logger } from '../../ports/logger'
import { jsonWindowProfile } from './window-profile'
import { automationStore } from './automation-store'
import { jsonSessionChoices } from './session-choices'
import { jsonAccountBindings } from './account-bindings'
import { jsonDirectBindings } from './direct-bindings'
import { createStartedFromStore } from './started-from'
import { AGENTS_KEPT, createAutomaticSessionsStore } from './automatic-sessions'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { jsonNativeHistory } from './native-history'
import { jsonRecents } from './recents'
import { jsonSettings } from './settings'
import { jsonCallFiles, storedFile } from './call-files'
import { succeedingDocument } from './profile-document'

/** Eine Auswahl pro Profil, gemeinsam für alle Fenster. */
export function jsonProfile(
  data: AppData,
  log: Pick<Logger, 'error'>,
  paths: PathPlatform,
  places?: ProjectPlaces
): Profile {
  const linked = sessionLinks(data, paths)
  return {
    feedbackDrafts: jsonStore(data, APP_FILES.feedbackDrafts, feedbackFile),
    pullRequests: jsonPullRequests(data),
    extensions: jsonExtensions(data, log),
    reviews: jsonReviews(data),
    costs: jsonCosts(linked, paths),
    interactions: jsonInteractions(data, log, paths),
    inbox: jsonInbox(data),
    studio: jsonStudio(data),
    research: jsonResearch(data),
    editor: jsonEditor(data),
    worktrees: jsonWorktrees(data),
    workflows: jsonWorkflows(data),
    providers: jsonProviderProfile(data, paths, places),
    boardConfig: jsonBoardConfig(data),
    autopilot: {
      store: createAutopilotStore(data, log, paths),
      runs: createRunsStore(data, log, paths),
      decisions: createAutopilotDecisionStore(data, log, paths),
      questions: createAutopilotQuestionStore(data, log, paths)
    },
    windows: jsonWindowProfile(data, log),
    origins: {
      startedFrom: createStartedFromStore(linked),
      automatic: createAutomaticSessionsStore(linked),
      agents: createAutomaticSessionsStore(linked, AGENTS_KEPT, APP_FILES.agentSessions)
    },
    bindings: { ...jsonDirectBindings(linked), accounts: jsonAccountBindings(linked) },
    automations: automationStore(data),
    sessionChoices: jsonSessionChoices(data),
    settings: jsonSettings(data),
    history: jsonNativeHistory(data),
    recents: jsonRecents(data),
    calls: jsonCallFiles(data),
    sessionRegister: {
      ...storedFile(data, APP_FILES.sessionRegister),
      decorate: linked.decorate,
      turnProcess: turnProcess()
    },
    accounts: storedFile(data, APP_FILES.accounts),
    sessionServerFiles: succeedingDocument(data, APP_FILES.sessionServerFiles, APP_FILES.interactionSessions)
  }
}
