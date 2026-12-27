/**
 * Ohne offenes Fenster unterdrückt der Kern aus `minimap serve` normale Dialoge. Sie würden den Vorgang
 * aufhalten und unter Linux ohne Anzeige den Prozess beenden. Am Mac bleibt der Hinweis beim Abmelden möglich.
 * Entschieden ist das nur hier, an der Naht des Zusammenbaus (`phases/base.ts`). Die Antwort ist der Knopf „Abbrechen“
 * oder keine Wahl; im Protokoll steht eine Zeile. Ist ein Fenster offen, bleibt jeder Dialog, wie er ist, ebenso, solange
 * die Rückfrage zu „Beenden“ in der App offen ist, etwa aus dem Tray (KERN33-6).
 */
import type { CoreHeldReason } from '../../shared/agent-api/own-commands'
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

/** Die einzige Rückfrage beim Abmelden am Mac ohne Fenster. Schließen und Fehler lassen den Kern weiterlaufen. */
export function confirmLogout(dialog: Pick<DialogHost, 'message'>, log: Pick<Logger, 'error'>) {
  return async (reason: CoreHeldReason): Promise<boolean> => {
    const words = messages().agentCli
    try {
      return (
        (await dialog.message(null, {
          kind: 'warning',
          message: words.serve.logout(words.reasons[reason]),
          detail: words.serve.logoutDetail,
          buttons: [words.serve.keep, words.serve.quit],
          defaultId: 0,
          cancelId: 0
        })) === 1
      )
    } catch (error) {
      log.error('serve.logout', error)
      return false
    }
  }
}
