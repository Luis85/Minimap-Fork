/**
 * Konfiguration und lokale Vorlagen des Boards lesen, und was die Fenster über gescheiterte Verknüpfungen erfahren.
 * Änderungen an Konfiguration und Vorlagen kommen als Ströme (`board-feed.ts`, workflow-board/71).
 */
import { join } from 'node:path'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { workflow } from '../../shared/contract/workflow'
import { processLanguage } from '../../shared/i18n/current'
import type { WorkflowConfigState } from '../../shared/workflow/model'
import type { pendingLinks } from '../../shared/workflow/pending-links'
import { configText } from '../../shared/workflow/repo-config'
import { LOCAL_TEMPLATES_FOLDER } from '../../shared/workflow/templates'
import { publish } from '../page/publish'
import type { BoardConfig } from '../ports/board-config'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { ServiceViewer } from '../ports/environment-services'
import type { WindowRegistry } from '../ports/window-registry'
import { workflowConfigState } from './repo-config'
import type { LocalTemplates } from './templates'

/** Wo die App ihre eigenen Dateien ablegt (`AppFiles.file`). */
interface OwnFiles {
  appFiles: { file(...parts: string[]): AbsolutePath }
}

/** Woraus die Konfiguration einer Umgebung kommt. */
export interface ConfigParts {
  boardConfig: BoardConfig
  files: EnvironmentFiles
}

/** Die lokalen Session-Vorlagen: neben der lokalen Workflow-Konfiguration (session-templates/03). */
export const localTemplatesFolder = (parts: OwnFiles): string => parts.appFiles.file(LOCAL_TEMPLATES_FOLDER)

/** Derselbe Ordner für den Datei-Port: im Benutzerdatenordner als Wurzel. */
export const localTemplates = (parts: OwnFiles): LocalTemplates => ({
  origin: 'local',
  root: parts.appFiles.file(),
  entry: childEntry(ROOT_ENTRY, LOCAL_TEMPLATES_FOLDER)
})

/** Die Konfiguration der Umgebung und woher sie kommt: `.minimap/workflow.json` oder die lokale (workflow-board/41). */
export const workflowState = (parts: ConfigParts, environmentPath: AbsolutePath): Promise<WorkflowConfigState> =>
  workflowConfigState(parts.boardConfig, parts.files, environmentPath, processLanguage())

/**
 * Der Stand einer Konfiguration, für Speichern ohne Überschreiben (workflow-board/81): im Repository der der Datei, lokal
 * der des Inhalts, denn die Datei im Profil hält alle Umgebungen.
 */
export const configRevision = (parts: Pick<ConfigParts, 'files'>, { config, hash }: WorkflowConfigState): string =>
  hash ?? parts.files.hash.sha256OfText(configText(config, true, undefined))

/** Der Basisordner, wie `viewer` ihn sieht: `''`, wenn der Besitzer ihn in Minimaps Datenordner gelegt hat. */
export const rootSeenBy = async (
  files: EnvironmentFiles,
  viewer: ServiceViewer,
  environment: AbsolutePath,
  root: string
): Promise<string> => ((await files.dataFolder?.closed(join(environment, root), viewer)) ? '' : root)

/** Nur die Konfiguration der Umgebung, ohne ihre Herkunft. */
export const workflowConfigOf = async (
  parts: ConfigParts,
  environmentPath: AbsolutePath
): Promise<WorkflowConfigState['config']> => (await workflowState(parts, environmentPath)).config

/** Alle Fenster der Umgebung erfahren die gescheiterten Verknüpfungen. */
export function publishLinks(
  parts: { registry: Pick<WindowRegistry, 'environmentPages'> },
  environmentPath: AbsolutePath,
  links: ReturnType<typeof pendingLinks>
): void {
  for (const { environment, page: contents } of parts.registry.environmentPages()) {
    if (environment.path === environmentPath) publish(contents, workflow.pendingLinksChanged, links)
  }
}
