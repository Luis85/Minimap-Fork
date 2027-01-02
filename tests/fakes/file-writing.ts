/** Echte Schreibdienste mit einem Profil im Speicher und ersetzbarem Papierkorb (dateien/94). */
import { jsonEditor } from '@src/main/adapters/app-data/editor-profile'
import { createFileWriting } from '@src/main/explorer'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { settingDefaults } from '@src/shared/settings'
import { memoryAppData } from './app-data'

type Options = Partial<Pick<Parameters<typeof createFileWriting>[0], 'editor' | 'trash'>>

export function writingOver(files: EnvironmentFiles, options: Options = {}) {
  return createFileWriting({
    files,
    editor: jsonEditor(memoryAppData().appData),
    settings: { get: (key) => settingDefaults()[key] },
    trash: async () => {},
    log: { error: () => {} },
    ...options
  })
}
