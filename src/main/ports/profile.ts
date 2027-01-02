import type { SessionFile } from './session-file'
import type { FeedbackDraftStore } from './feedback-drafts'
import type { ReviewProfile } from './review-profile'
import type { ExtensionProfile } from './extension-profile'
import type { CostProfile } from './cost-profile'
import type { InboxProfile } from './inbox-profile'
import type { StudioProfile } from './studio-profile'
import type { ResearchProfile } from './research-profile'
import type { EditorProfile } from './editor-profile'
import type { WorktreeProfile } from './worktree-profile'
import type { WorkflowProfile } from './workflow-profile'
import type { ProviderProfile } from './provider-profile'
import type { BoardConfig } from './board-config'
import type { AutopilotProfile } from './autopilot-profile'
import type { WindowProfile } from './window-profile'
import type { AutomationStore } from './automation-store'
import type { SessionChoices } from './session-choices'
import type { OpenProjects } from './app-update'
import type { SessionFavorites } from './session-favorites'
import type { ChatReadStore } from './chat-reads'
import type { ChatGroups } from './chat-groups'
import type { SessionBindings, OriginStores } from './session-origins'
import type { Recents } from './recents'
import type { NativeHistory } from './native-history'
import type { SettingsSource, SettingsStore } from './settings-store'

import type { PullRequestProfile } from './pull-request-profile'
import type { InteractionProfile } from './interaction-profile'
import type { CallFiles, StoredFile } from './call-files'
import type { ProfileDocument } from './profile-document'

/** Nur für den Zusammenbau. Fachmodule erhalten jeweils ihre eigenen Ausschnitte. */
export interface Profile {
  feedbackDrafts: FeedbackDraftStore
  pullRequests: PullRequestProfile
  extensions: ExtensionProfile
  reviews: ReviewProfile
  costs: CostProfile
  interactions: InteractionProfile
  inbox: InboxProfile
  studio: StudioProfile
  research: ResearchProfile
  editor: EditorProfile
  worktrees: WorktreeProfile
  workflows: WorkflowProfile
  providers: ProviderProfile
  boardConfig: BoardConfig
  autopilot: AutopilotProfile
  windows: WindowProfile
  routines: ProfileDocument
  automations: AutomationStore
  sessionChoices: SessionChoices
  sessionFavorites: SessionFavorites
  chatReads: ChatReadStore
  chatGroups: ChatGroups
  chatOrder: import('./chat-order').ChatOrder
  sessionAgents: import('./session-agents').SessionAgents
  pullOrder: import('./pull-order').PullOrder
  heldMessages: import('./held-messages').HeldMessages
  answerSenders: import('./answer-senders').AnswerSenders
  phoneKey: import('./phone-key').PhoneKey
  chatWakes: import('./chat-wakes').ChatWakes
  chatLinks: import('./chat-links').LinkMarks
  boardSessions: import('./board-sessions').BoardSessions
  origins: OriginStores
  bindings: SessionBindings
  history: NativeHistory
  settings: SettingsStore & SettingsSource
  recents: Recents
  openProjects: OpenProjects
  lastStand: import('./last-stand').LastStand
  calls: CallFiles
  sessionRegister: Required<SessionFile>
  /** Was daraus mit einem gelöschten Chat geht (remote-control/382). */
  sessionRemains: readonly import('./session-remains').SessionRemains[]
  /** Favorit, Gelesen, Gruppen und Reihenfolge waren nicht zu lesen; es gilt ihr älterer Stand. */
  wasChatListBroken: () => boolean
  /** Die Konten der Anbieter (mehrere-konten/02). */
  accounts: StoredFile
  /** Welche Session aus `claude --bg` welche Datei mit dem Server `minimap` hat (agenten-zugriff/27). */
  sessionServerFiles: ProfileDocument
}
