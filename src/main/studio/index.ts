/** Einstieg von src/main/studio: nur, was andere Ordner brauchen (architecture/108). */
export { productModel, activeMarking } from './product-model'
export { readModelEvidence } from './model-evidence'
export { createRuntimeInventory, publicInventory } from './runtime-inventory'
export { prototypeEntry, readStudio } from './read'
export { createStudioWatch } from './watch'
export { changePrototype, createPrototype, removePrototype } from './write'
export { createStudioSources } from './sources'
export { changeNote, createNote, removeNote, restoreNote } from './note-write'
export { createNotesWatch } from './notes-watch'
export { createHandoffQueue } from './handoff-queue'
export { createHandoffResults } from './handoff-results'
export { createStudioTool, type StudioTool } from './tool'
export { studioSessionTools } from './session-tools'
export { createCheckApprovals, type CheckApprovals } from './check-approvals'
export { ideaDesignSystem } from './idea-design-system'

export { createDesignSystemsWatch } from './design-systems-watch'
export { setDefaultDesignSystem } from './design-systems-default'
export { chosenLinkFor, createDesignSystemWorktrees, defaultLinkFor, type GuidanceOf } from './design-system-links'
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
export { observeTicketFacts } from './ecs-events'
