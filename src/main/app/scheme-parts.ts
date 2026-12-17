/**
 * Die eigenen Schemata der Fenster, vor dem ersten Fenster angemeldet: Rahmen der HTML-Vorschau, Bilder und die
 * Dateien der Nutzer-Erweiterungen (erweiterungen/10, `minimap-extension:`). Hier statt in `compose.ts`, damit der
 * Zusammenbau nur eine Zeile dafür braucht.
 */
import { EXTENSION_SCHEME } from '../../shared/extension-api/hosting'
import { corePlugins } from '../../shared/plugins'
import { createPreviewTickets, handlePreviewScheme } from '../explorer'
import type { AppFiles } from '../host'
import { createUserExtensions, type UserExtensions } from '../ipc/plugins/user-extensions'
import { IMAGE_SCHEME, type ImageResources } from '../page/image-resources'
import type { AppData } from '../ports/app-data'
import type { AppShell } from '../ports/app-shell'
import type { Disposable } from '../ports/disposable'
import type { EnvironmentFiles } from '../ports/environment-files'

/**
 * Was die Schemata einlösen: die Tickets der HTML-Vorschau und der Lader der Nutzer-Erweiterungen aus
 * `userData/extensions` und dem Ordner; Kern-IDs sind reserviert (Q16). Das Vertrauen je Ordner steht in den App-Daten
 * (erweiterungen/11).
 */
export function schemeParts(
  files: EnvironmentFiles,
  appFiles: Pick<AppFiles, 'file' | 'info'>,
  appData: Pick<AppData, 'read' | 'setKey'>,
  safeMode = false
): { previewTickets: PreviewTickets; userExtensions: UserExtensions } {
  return {
    previewTickets: createPreviewTickets(),
    userExtensions: createUserExtensions({
      files,
      userFolder: appFiles.file('extensions'),
      appVersion: appFiles.info().version,
      reserved: corePlugins.map(({ id }) => id),
      data: appData,
      // Abgesicherter Start (erweiterungen/12, Q23): von Nutzern läuft nichts.
      safeMode
    })
  }
}

type PreviewTickets = ReturnType<typeof createPreviewTickets>

interface SchemeParts {
  files: EnvironmentFiles
  previewTickets: PreviewTickets
  images: Pick<ImageResources, 'respond'>
  userExtensions: Pick<UserExtensions, 'respond'>
}

export function handleSchemes(
  own: (disposable: Disposable) => unknown,
  shell: Pick<AppShell, 'handleScheme'>,
  { files, previewTickets, images, userExtensions }: SchemeParts
): void {
  own(handlePreviewScheme(shell, files, previewTickets))
  own(shell.handleScheme(IMAGE_SCHEME, images.respond))
  own(shell.handleScheme(EXTENSION_SCHEME, userExtensions.respond))
}
