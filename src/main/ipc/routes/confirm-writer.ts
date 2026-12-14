import type { AbsolutePath, SessionId } from '../../../shared/brands'
import type { ConfirmWriter, NativeFolders } from '../../ports/native-folders'
import type { DialogHost } from '../../ports/host-dialog'
import type { Page } from '../../ports/page'
import { messages } from '../../../shared/i18n/current'
import { sessions } from '../../../shared/contract/sessions'
import { windowQuestions } from '../../page/window-question'
import { publish } from '../../page/publish'
import type { ScopeOf } from '../../page/window-scope'

/** Die Zustimmung gehört nur dem fragenden Fenster und endet mit seinem Bereich. */
export function writerQuestions(scopeOf: ScopeOf) {
  const pending = windowQuestions(false)
  const dialog: Pick<DialogHost, 'message'> = {
    async message(page, { message, detail }) {
      if (!page || page.isDestroyed() || page.isLoading() || page.isCrashed()) return 0
      const confirmed = await pending.ask(page, scopeOf, (requestId) =>
        publish(page, sessions.writerQuestion, { requestId, message, detail: detail ?? '' })
      )
      return confirmed ? 1 : 0
    }
  }
  return { dialog, answer: pending.answer }
}

/** Eine Entscheidung gilt nur für den angezeigten Ordner und diesen manuellen Start. */
export function confirmWriter(dialog: Pick<DialogHost, 'message'>, page: Page): ConfirmWriter {
  return async (folder, owners) => {
    if (page.isDestroyed() || page.isLoading()) return false
    const text = messages().nativeChat.writer
    const choice = await dialog.message(page, {
      kind: 'warning',
      message: text.title,
      detail: [
        folder,
        ...owners.map(({ kind, label }) => (label ? `${text[kind]} · ${label.replace(/[\r\n]/g, ' ')}` : text[kind])),
        '',
        text.risk
      ].join('\n'),
      buttons: [text.back, text.continue],
      cancelId: 0,
      defaultId: 0
    })
    return choice === 1 && !page.isDestroyed() && !page.isLoading()
  }
}

export interface ManualCheckout {
  nativeSessions: Pick<NativeFolders, 'claimWriter'>
  system: { dialog: Pick<DialogHost, 'message'> }
}

/** Auch nach der Rückfrage muss dieselbe Umgebung noch dem Fenster gehören. */
export function manualReservation(
  checkout: ManualCheckout,
  root: AbsolutePath,
  page: Page,
  current: () => boolean,
  label?: string,
  reuse?: SessionId
) {
  return async (cwd: AbsolutePath) => {
    if (!current()) return
    const result = await checkout.nativeSessions.claimWriter(root, cwd, {
      kind: 'terminal',
      label,
      ...(reuse && { reuse }),
      confirm: confirmWriter(checkout.system.dialog, page)
    })
    if ('reason' in result) return
    if (current()) return result.value
    result.value.dispose()
    return undefined
  }
}
