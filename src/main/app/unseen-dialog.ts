/**
 * Die Dialoge eines Kerns, der ohne Fenster läuft (`minimap serve`, agenten-zugriff/32): Solange kein Fenster offen
 * ist, öffnet keiner. Niemand sähe ihn, er hielte den Vorgang auf, und unter Linux ohne Anzeige beendet er den Prozess.
 * Entschieden ist das nur hier, an der Naht des Zusammenbaus (`phases/base.ts`). Die Antwort ist der Knopf „Abbrechen“
 * oder keine Wahl; im Protokoll steht eine Zeile. Ist ein Fenster offen, bleibt jeder Dialog, wie er ist, ebenso, solange
 * die Rückfrage zu „Beenden“ in der App offen ist, etwa aus dem Tray (KERN33-6).
 */
import { messages } from '../../shared/i18n/current'
import type { Disposable } from '../ports/disposable'
import type { DialogHost } from '../ports/host-dialog'
import type { Logger } from '../ports/logger'

/** Kein Knopf: Ohne `cancelId` darf keiner von mehreren als gewählt gelten, auch nicht der erste. */
const NO_BUTTON = -1

export function unseenDialogs(dialog: DialogHost, seen: () => boolean, log: Pick<Logger, 'warn'>): DialogHost {
  /** `true`: Der Dialog bleibt zu. Nur seine Art kommt ins Protokoll, sein Text kann Inhalte des Nutzers nennen. */
  function unseen(name: string): boolean {
    if (seen()) return false
    log.warn('dialog.unseen', { dialog: name })
    return true
  }
  return {
    async message(page, message) {
      if (!unseen(message.kind)) return dialog.message(page, message)
      return message.cancelId ?? ((message.buttons?.length ?? 0) > 1 ? NO_BUTTON : 0)
    },
    ...(dialog.chooseImport && {
      chooseImport: async (page, folders) =>
        unseen('chooseImport') ? [] : ((await dialog.chooseImport?.(page, folders)) ?? [])
    }),
    chooseFolder: async (page, options) => (unseen('chooseFolder') ? null : dialog.chooseFolder(page, options)),
    ...(dialog.chooseExecutable && {
      chooseExecutable: async (page) =>
        unseen('chooseExecutable') ? null : ((await dialog.chooseExecutable?.(page)) ?? null)
    }),
    chooseSaveFile: async (page, options) => (unseen('chooseSaveFile') ? null : dialog.chooseSaveFile(page, options)),
    writeChosenFile: (path, text) => dialog.writeChosenFile(path, text),
    chooseFile: async (page, filter) => (unseen('chooseFile') ? null : dialog.chooseFile(page, filter)),
    fatal(title, detail) {
      if (!unseen('fatal')) dialog.fatal(title, detail)
    }
  }
}

/**
 * Auch den Fehlerdialog, den Electron bei einer nicht abgefangenen Ausnahme zeigt, solange niemand sonst zuhört. Mit
 * diesem Zuhörer entscheidet `dialog`; der Prozess läuft weiter wie mit Electrons Dialog, und die Ausnahme steht schon
 * im Protokoll (`logUncaught`).
 */
export function uncaughtDialog(target: NodeJS.Process, dialog: Pick<DialogHost, 'fatal'>): Disposable {
  const show = (error: Error): void => dialog.fatal(messages().dialogs.uncaught, error.stack ?? error.message)
  target.on('uncaughtException', show)
  return { dispose: () => void target.removeListener('uncaughtException', show) }
}
