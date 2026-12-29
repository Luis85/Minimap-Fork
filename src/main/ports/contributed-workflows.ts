/**
 * Port „Beigetragene Workflows“ (ADR 0067): Fassungen, die eine Erweiterung nennt und die in keiner Datei stehen. Sie sind
 * nur lesbar, und ihre Kennung beginnt mit der der Erweiterung (`checks:lint`).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { WorkflowDefinition } from '../../shared/workflows/model'
import type { EnvironmentFiles } from './environment-files'

/**
 * Die Fassungen einer Umgebung. Gelesen wird mit `files`, den Dateien des Aufrufers, und bei jeder Frage neu; ein
 * geänderter Inhalt braucht eine andere `version`. Was sich nicht lesen lässt, fehlt.
 */
export type ContributedDefinitions = (
  files: EnvironmentFiles,
  environment: AbsolutePath
) => Promise<readonly WorkflowDefinition[]>

/** Was die laufenden Erweiterungen gerade beitragen. */
export type ContributedWorkflows = () => readonly ContributedDefinitions[]
