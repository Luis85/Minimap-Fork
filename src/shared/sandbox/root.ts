/**
 * Wo die Sandboxes eines Profils liegen. Die Sandboxes selbst fragen danach und die Regel des Datenordners
 * (agenten-zugriff/65), auch in den eigenen Prozessen der MCP-Server; darum rein und ohne den Bereich `sandbox`.
 */
import type { AbsolutePath } from '../brands'
import { samePath, type PathPlatform } from '../path-containment'

export type AppFolder = { file(...parts: string[]): AbsolutePath }
export type StandardPlaces = { userData: AbsolutePath; sandboxes: AbsolutePath }

/** Der Ordner aller Sandboxes eines Profils: der des Systems für das Standardprofil, sonst einer im Datenordner. */
export const sandboxRoot = (appFiles: AppFolder, standard: StandardPlaces, platform: PathPlatform): AbsolutePath =>
  samePath(standard.userData, appFiles.file(), platform) ? standard.sandboxes : appFiles.file('Sandboxes')
