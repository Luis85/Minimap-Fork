import type { ConfirmWriter } from '../../ports/native-folders'
import type { DialogHost } from '../../ports/host-dialog'
import type { Page } from '../../ports/page'
import { messages } from '../../../shared/i18n/current'

/** Eine Entscheidung gilt nur für den angezeigten Ordner und diesen manuellen Start. */
export function confirmWriter(dialog: Pick<DialogHost, 'message'>, page: Page): ConfirmWriter {
  return async (folder, owners) => {
    if (page.isDestroyed() || page.isLoading()) return false
    const text = messages().nativeChat.writer
    const choice = await dialog.message(page, {
      kind: 'warning',
      message: text.title,
      detail: [folder, owners.map((owner) => text[owner]).join(', '), '', text.risk].join('\n'),
      buttons: [text.back, text.continue],
      cancelId: 0,
      defaultId: 0
    })
    return choice === 1 && !page.isDestroyed() && !page.isLoading()
  }
}
