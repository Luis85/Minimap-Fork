import type { WorkflowDefinition } from '../../../../shared/workflows/model'

/**
 * Eine mitgelieferte Vorlage: ein vollständiger Workflow mit Auslöser, Filter und Eingaben am Start. Wer sie einrichtet,
 * bekommt einen eigenen Workflow daraus; ihre Rechte zeigt der Dialog vor dem Einschalten.
 */
export interface AutopilotTemplate {
  readonly id: string
  readonly name: string
  readonly definition: WorkflowDefinition
}

/** Umsetzen, Review und Retro kommen mit workflows/77. */
export const autopilotTemplates: readonly AutopilotTemplate[] = []
