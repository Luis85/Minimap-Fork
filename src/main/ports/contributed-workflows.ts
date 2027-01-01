/**
 * Port „Beigetragene Workflows“ (ADR 0068): Fassungen, die eine Erweiterung nennt und die in keiner Datei stehen. Sie sind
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

/** Eine Datei, aus der eine Fassung entstand. */
export interface WorkflowSource {
  /** Bezogen auf die Umgebung. */
  readonly path: string
  readonly text: string
}
/**
 * Die Dateien hinter genau dieser Fassung, für den Vergleich vor einer neuen Freigabe (checks/11). `undefined`: Es gibt sie
 * so nicht mehr, oder keine Erweiterung leitete sie ab.
 */
export type ContributedSources = (
  files: EnvironmentFiles,
  environment: AbsolutePath,
  version: { id: string; version: string }
) => Promise<readonly WorkflowSource[] | undefined>

/** Was die laufenden Erweiterungen gerade beitragen. */
export type ContributedWorkflows = () => readonly ContributedDefinitions[]
