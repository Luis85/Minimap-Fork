/** Einstieg von src/main/studio: nur, was andere Ordner brauchen (architecture/108). */
export { createStudioAssignments } from './assignments'
export { prototypeEntry, readStudio } from './read'
export { createStudioWatch } from './watch'
export { changePrototype, createPrototype, removePrototype } from './write'
export { createStudioSources, type StudioSources } from './sources'
export { changeNote, createNote, removeNote, restoreNote } from './note-write'
export { createNotesWatch } from './notes-watch'
export { createHandoffJournal } from './handoff-journal'
export { createHandoffQueue } from './handoff-queue'
export { createHandoffResults } from './handoff-results'
export { createStudioTool, type StudioTool } from './tool'
export { createCheckApprovals, type CheckApprovals } from './check-approvals'
export { createDevBrowser } from './dev-browser'
export { createDevViews, type DevViews } from './dev-view'
export { createDevFeedback } from './dev-feedback'
export { createDevVersions, versionKey } from './dev-versions'
export { sourceStamp } from './dev-refresh'
export { createNotesReader } from './notes'
export { ideaHistory, previousIdea, saveIdea } from './idea-files'
export { generateIdea, researchIdea } from './ideation'
export { ideaDesignSystem, type IdeaDesignSystem } from './idea-design-system'
export { listPersonas, savePersona } from './personas'
export { accessResearchPool } from './research-pool'
export { interviewStore } from './interview-store'
export { interviewTurn } from './interview-turn'

export { bindEvidence, readEvidence, validSources } from './persona-evidence'
export { localDraft } from './persona-drafts'
export { createDesignSystemsWatch } from './design-systems-watch'
export { setDefaultDesignSystem } from './design-systems-default'
export { chosenLinkFor, createDesignSystemWorktrees, defaultLinkFor } from './design-system-links'
export { createTokenBlocks } from './token-blocks'
export {
  createDesignSystemFolder,
  duplicateDesignSystem,
  importDesignSystem,
  linkDesignSystem,
  readProjectDesign,
  type NewDesignSystem
} from './design-systems-create'
export { deleteDesignSystem } from './design-systems-delete'
export { MAX_DESIGN_BYTES } from './design-systems-read'
export { applyFor, chooseDesignSystem, ignoreDesignSystemChange, restoreGuidanceHash } from './design-system-prototype'
export { readDesignText } from './design-system-text'
export { createAssignmentChanges, type AssignmentChanges } from './assignment-changes'
export { createHandoffsPending, type HandoffsPending } from './handoffs-pending'
