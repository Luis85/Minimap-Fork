import { turnProcess } from '../turn-process'
import { sessionRemains } from './session-remains'
import { sessionLinks } from './session-links'
import { jsonPullRequests } from './pull-request-profile'
import { jsonReviews } from './review-profile'
import { jsonExtensions } from './extension-profile'
import { jsonCosts } from './cost-profile'
import type { Profile } from '../../ports/profile'
import { jsonFeedbackDrafts } from './feedback-profile'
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
import { jsonLastStand } from './last-stand'
import { jsonOpenProjects } from './open-projects'
import { jsonPhoneKey } from './phone-key'
import { jsonBoardSessions } from './board-sessions'
import { jsonChatLinks } from './chat-links'
import { jsonChatWakes } from './chat-wakes'
import { jsonHeldMessages } from './held-messages'
import { jsonAnswerSenders } from './answer-senders'
import { jsonChatList } from './chat-list'
import { jsonPullOrder } from './pull-order'
import { jsonAccountBindings } from './account-bindings'
import { jsonDirectBindings } from './direct-bindings'
import { createStartedFromStore } from './started-from'
import { AGENTS_KEPT, createAutomaticSessionsStore } from './automatic-sessions'
import type { RunArchive } from '../../ports/run-archive'
import { APP_FILES, type AppData } from '../../ports/app-data'
import { jsonRecents } from './recents'
import { jsonSettings } from './settings'
import { jsonCallFiles, storedFile } from './call-files'
import { profileDocument, succeedingDocument } from './profile-document'

/** Eine Auswahl pro Profil, gemeinsam für alle Fenster. */
export function jsonProfile(
  data: AppData,
  log: Pick<Logger, 'error'>,
  paths: PathPlatform,
  places?: ProjectPlaces,
  runArchive?: RunArchive
): Omit<Profile, 'history'> {
  const linked = sessionLinks(data, paths)
  const { forget, wasBroken, ...ordered } = jsonChatList(data)
  const ofChats = {
    ...ordered,
    automations: automationStore(data),
    heldMessages: jsonHeldMessages(data),
    answerSenders: jsonAnswerSenders(data),
    chatWakes: jsonChatWakes(data),
    chatLinks: jsonChatLinks(data),
    boardSessions: jsonBoardSessions(data, paths)
  }
  return {
    feedbackDrafts: jsonFeedbackDrafts(data),
    ...ofChats,
    wasChatListBroken: wasBroken,
    sessionRemains: sessionRemains(data, { ...ofChats, chatList: { forget } }),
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
    workflows: jsonWorkflows(data, runArchive),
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
    sessionChoices: jsonSessionChoices(data),
    pullOrder: jsonPullOrder(data),
    phoneKey: jsonPhoneKey(data),
    settings: jsonSettings(data),
    recents: jsonRecents(data),
    openProjects: jsonOpenProjects(data),
    lastStand: jsonLastStand(data),
    calls: jsonCallFiles(data),
    sessionRegister: {
      ...storedFile(data, APP_FILES.sessionRegister),
      updateBehind: data.updateBehind && ((change) => data.updateBehind!(APP_FILES.sessionRegister, change)),
      decorate: linked.decorate,
      turnProcess: turnProcess()
    },
    accounts: storedFile(data, APP_FILES.accounts),
    routines: profileDocument(data, APP_FILES.routines),
    sessionServerFiles: succeedingDocument(data, APP_FILES.sessionServerFiles, APP_FILES.interactionSessions)
  }
}
