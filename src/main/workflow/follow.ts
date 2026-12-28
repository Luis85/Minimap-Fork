/**
 * Konfiguration und lokale Vorlagen des Boards lesen, und was die Fenster über gescheiterte Verknüpfungen erfahren.
 * Änderungen an Konfiguration und Vorlagen kommen als Ströme (`board-feed.ts`, workflow-board/71).
 */
import { resolve } from 'node:path'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { workflow } from '../../shared/contract/workflow'
import { processLanguage } from '../../shared/i18n/current'
import type { WorkflowConfigState } from '../../shared/workflow/model'
import type { pendingLinks } from '../../shared/workflow/pending-links'
import { LOCAL_TEMPLATES_FOLDER } from '../../shared/workflow/templates'
import { publish } from '../page/publish'
import type { BoardConfig } from '../ports/board-config'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { ServiceViewer } from '../ports/environment-services'
import type { WindowRegistry } from '../ports/window-registry'
import { workflowConfigState, workflowConfigWithEntry } from './repo-config'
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

/** Die Konfiguration mit ihrem Stand, für Speichern ohne Überschreiben (workflow-board/81). */
export type RevisedConfig = WorkflowConfigState & { revision: string }

/**
 * `workflowState` mit Stand: im Repository der der Datei, lokal der des gespeicherten Eintrags, denn die Datei im Profil
 * hält alle Umgebungen. Nicht der der gelesenen Konfiguration: Ihre Vorgaben folgen der Sprache der App. Beide kommen aus
 * einem Lesen: Sonst trüge, was jemand währenddessen speichert, die Fassung davor (workflow-board/95).
 */
export const revisedConfig = async (parts: ConfigParts, environmentPath: AbsolutePath): Promise<RevisedConfig> =>
  (await revisedConfigWithEntry(parts, environmentPath)).state

/** Dazu der lokale Eintrag aus demselben Lesen (`workflowConfigWithEntry`). */
export async function revisedConfigWithEntry(parts: ConfigParts, environmentPath: AbsolutePath) {
  const { boardConfig, files } = parts
  const { state, ...stored } = await workflowConfigWithEntry(boardConfig, files, environmentPath, processLanguage())
  return { state: { ...state, revision: state.hash ?? entryRevision(files, stored.entry) }, ...stored }
}

/** Der Stand der lokalen Konfiguration: der des gespeicherten Eintrags. */
export const entryRevision = ({ hash }: Pick<EnvironmentFiles, 'hash'>, entry: unknown): string =>
  hash.sha256OfText(JSON.stringify(entry ?? null))

/**
 * Ein eingestellter Ordner (Basisordner, Ort der Worktrees), absolut oder zur Umgebung, wie `viewer` ihn sieht: `''`,
 * wenn der Besitzer ihn in Minimaps Datenordner gelegt hat.
 */
export async function folderSeenBy(
  files: EnvironmentFiles,
  viewer: ServiceViewer,
  environment: AbsolutePath,
  folder: string
): Promise<string> {
  if (folder === '') return folder
  return (await files.dataFolder?.closed(resolve(environment, folder), viewer)) ? '' : folder
}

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
