/** Echte Schreibdienste mit einem Profil im Speicher und ersetzbarem Papierkorb (dateien/94). */
import { jsonEditor } from '@src/main/adapters/app-data/editor-profile'
import { createFileWriting } from '@src/main/explorer/file-writing'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { createSettings } from '@src/main/settings'
import { memoryAppData } from './app-data'
import { memorySettings } from './settings-store'

type Options = Partial<Pick<Parameters<typeof createFileWriting>[0], 'editor' | 'trash'>>

export function writingOver(files: EnvironmentFiles, options: Options = {}) {
  const log = { error: () => {}, info: () => {} }
  return createFileWriting({
    files,
    editor: jsonEditor(memoryAppData().appData),
    settings: createSettings({ store: memorySettings(), broadcast: () => {}, log }),
    trash: async () => {},
    log,
    ...options
  })
}
