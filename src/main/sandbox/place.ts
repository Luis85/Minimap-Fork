import { samePath, type PathPlatform } from '../../shared/path-containment'
import type { AbsolutePath } from '../../shared/brands'

/** Wo die Sandboxes eines Profils liegen und wie es in ihren Markierungen heißt. */
export interface SandboxPlace {
  root: AbsolutePath
  profile: string
}

type AppFolder = { file(...parts: string[]): AbsolutePath }
type StandardPlaces = { userData: AbsolutePath; sandboxes: AbsolutePath }

/** Der Ordner aller Sandboxes eines Profils; auch der Datenordner fragt nach ihm (agenten-zugriff/65). */
export const sandboxRoot = (appFiles: AppFolder, standard: StandardPlaces, platform: PathPlatform): AbsolutePath =>
  samePath(standard.userData, appFiles.file(), platform) ? standard.sandboxes : appFiles.file('Sandboxes')

/**
 * Das Standardprofil nimmt den Ordner des Systems, jedes andere (`--user-data-dir`, Entwicklung, E2E) einen eigenen in
 * seinem Nutzerdatenordner. Die Kennung ist kurz und stabil und verrät den Pfad nicht.
 */
export function sandboxPlace(
  appFiles: AppFolder,
  standard: StandardPlaces,
  platform: PathPlatform,
  sha256OfText: (text: string) => string
): SandboxPlace {
  const userData = appFiles.file()
  // Windows unterscheidet Groß und Klein nicht: derselbe Ordner, dieselbe Kennung.
  const folded = platform === 'win32' ? userData.toLowerCase() : userData
  return {
    root: sandboxRoot(appFiles, standard, platform),
    profile: sha256OfText(folded).slice(0, 16)
  }
}
