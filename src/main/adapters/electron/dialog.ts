/** Port `DialogHost` mit den Dialogen von Electron (architecture/47). */
import { dialog, type BaseWindow, type OpenDialogOptions, type SaveDialogOptions } from 'electron'
import type { DialogHost } from '../../ports/host-dialog'
import type { WindowConnection } from '../../ports/connection'

/**
 * Die Dialoge über dem Fenster der Seite. Das Fenster sucht `windowOf`, dieselbe
 * Suche wie im Fenster-Register (`windows.ts`, architecture/61). `null`: Seite oder
 * Fenster sind weg, der Dialog steht für sich.
 */
export function electronDialog(windowOfPage: (page: WindowConnection) => BaseWindow | null): DialogHost {
  const windowOf = (page: WindowConnection | null): BaseWindow | null => (page ? windowOfPage(page) : null)
  return {
    async message(page, { kind, ...rest }) {
      // `noLink`: Unter Windows bleiben Knöpfe Knöpfe, auch wenn einer „Abbrechen“ heißt.
      const options = { type: kind, ...rest, noLink: true }
      const parent = windowOf(page)
      const shown = parent ? dialog.showMessageBox(parent, options) : dialog.showMessageBox(options)
      return (await shown).response
    },

    chooseExecutable: (page) => choose(windowOf(page), { properties: ['openFile'] }),
    chooseFolder: (page) => choose(windowOf(page), { properties: ['openDirectory', 'createDirectory'] }),

    async chooseSaveFile(page, { name, extension }) {
      const options: SaveDialogOptions = {
        defaultPath: name,
        filters: [{ name: extension.toUpperCase(), extensions: [extension] }],
        properties: ['createDirectory', 'showOverwriteConfirmation']
      }
      const parent = windowOf(page)
      const { canceled, filePath } = await (parent
        ? dialog.showSaveDialog(parent, options)
        : dialog.showSaveDialog(options))
      return canceled || !filePath ? null : filePath
    },

    fatal(title, detail) {
      dialog.showErrorBox(title, detail)
    }
  }
}
async function choose(parent: BaseWindow | null, options: OpenDialogOptions) {
  const { canceled, filePaths } = await (parent
    ? dialog.showOpenDialog(parent, options)
    : dialog.showOpenDialog(options))
  return canceled ? null : (filePaths[0] ?? null)
}
