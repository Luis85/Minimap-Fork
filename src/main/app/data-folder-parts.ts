/**
 * Minimaps Datenordner im Zusammenbau (agenten-zugriff/65): Die Regel kennt den Ordner der laufenden App und den ihrer
 * Sandboxes und die Liste der Dateien mit Zugangsdaten; die Ports für Dateien tragen sie mit (`dataFolder`). Wer ihnen Dateien für einen Agenten entnimmt, tut es
 * über `agentView` (`ports/data-folder.ts`).
 */
import { pathPlatformFor } from '../../shared/path-containment'
import type { CredentialFiles } from '../../shared/credential-files'
import type { AbsolutePath } from '../../shared/brands'
import { sandboxRoot } from '../../shared/sandbox/root'
import { createDataFolder } from '../data-folder'
import { credentialFilesAt } from '../adapters/app-data/setting-values'
import { personalFiles } from '../adapters/app-data/personal-files'
import type { DataFolder, KnowsDataFolder } from '../ports/data-folder'
import type { HostPlatform } from '../ports/host-platform'
import type { RealPlaces } from '../ports/real-places'

interface UserDataFolder {
  file(...parts: string[]): AbsolutePath
}
type SystemOf = Pick<HostPlatform, 'id' | 'defaultProfileDirs'>

/** Datenordner und Sandbox-Ordner der laufenden App; ein eigener Prozess bekommt sie von hier (`folder`-Server). */
export const dataFolderPlaces = (appFiles: UserDataFolder, platform: SystemOf) => ({
  folder: appFiles.file(),
  sandboxes: sandboxRoot(appFiles, platform.defaultProfileDirs(), pathPlatformFor(platform.id))
})

/**
 * `credentialFiles`: die Liste, wie die Einstellungen der laufenden App sie halten. Dazu gehört eine Wahl, die sich noch
 * nicht speichern ließ. Ein Prozess ohne Einstellungsschicht liest sie aus der Datei.
 */
export const dataFolderOf = (
  appFiles: UserDataFolder,
  platform: SystemOf,
  places: RealPlaces,
  credentialFiles: () => CredentialFiles = credentialFilesAt(appFiles.file)
): DataFolder =>
  createDataFolder({
    places,
    platform: pathPlatformFor(platform.id),
    ...dataFolderPlaces(appFiles, platform),
    personalFiles,
    credentialFiles
  })

/**
 * Was die Regel von den Teilen der App braucht. Nicht `AppParts` selbst: Das Startprogramm der Inbox importiert diese
 * Datei und zöge sonst den ganzen Zusammenbau in die Typprüfung von `scripts/`.
 */
interface PartsWithFiles {
  platform: SystemOf
  realPlaces: RealPlaces
  files: KnowsDataFolder
  gitFiles: KnowsDataFolder
}

/** Die Teile der App, deren Dateien den Datenordner kennen. */
export function withDataFolder<P extends PartsWithFiles>(
  parts: P,
  appFiles: UserDataFolder,
  credentialFiles: () => CredentialFiles
): P {
  const dataFolder = dataFolderOf(appFiles, parts.platform, parts.realPlaces, credentialFiles)
  return {
    ...parts,
    files: { ...parts.files, dataFolder },
    gitFiles: { ...parts.gitFiles, dataFolder }
  }
}
