import { updates as contract } from '../../shared/contract/updates'
import { messages } from '../../shared/i18n/current'
import { updateService, type Updates } from '../updates'
import type { DialogHost } from '../ports/host-dialog'
import type { Base, Start } from './phases/base'
import type { quitFlow } from './quit-flow'

export async function restartUpdate(
  updates: Updates,
  dialog: Pick<DialogHost, 'message'>,
  quit: Pick<ReturnType<typeof quitFlow>, 'request' | 'isQuitting' | 'isAsking'>
) {
  if (updates.state().status !== 'ready' || quit.isQuitting() || quit.isAsking()) return
  const active = await updates.windowsProcesses()
  if (!active || active.length) {
    const t = messages().dialogs.updateRestart
    const answer = await dialog.message(null, {
      kind: 'warning',
      message: t.message,
      detail: active ? t.processes(active.join(', ')) : t.unknown,
      buttons: [t.cancel, t.message],
      defaultId: 0,
      cancelId: 0
    })
    if (answer !== 1) return
  }
  if (!quit.isQuitting() && !quit.isAsking()) updates.requestRestart(quit.request)
}

export function composeUpdates(
  { parts, serve, late }: Pick<Start, 'parts' | 'serve' | 'late'>,
  { appFiles, broadcast, dialog, log, own, settings }: Base
) {
  const updates = own(
    updateService({
      updater: !serve && appFiles.info().packaged ? parts.updater?.() : undefined,
      recovery(reason) {
        const words = messages().dialogs.updateFailure
        parts.recoverUpdate?.()
        dialog.fatal(words.restart, words.reasons[reason])
      },
      automatic: () => settings.get('updateAutomatically'),
      prereleases: () => settings.get('updatePrereleases'),
      changed: (state) => broadcast(contract.changed, state),
      log
    })
  )
  own({
    dispose: settings.onSet((key) => {
      if (key === 'updateAutomatically') updates.schedule()
      if (key === 'updatePrereleases') updates.channelChanged()
    })
  })
  return { ...updates, restart: () => restartUpdate(updates, dialog, late.get('quitting')) }
}
