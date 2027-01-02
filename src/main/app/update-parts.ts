import type { UpdateRestart } from '../../shared/updates/types'
import { fromHtml } from '../../shared/markdown/from-html'
import type { Updater } from '../ports/updater'
import { updates as contract } from '../../shared/contract/updates'
import { messages } from '../../shared/i18n/current'
import { updateService, type Updates } from '../updates'
import type { DialogHost } from '../ports/host-dialog'
import type { Base, Start } from './phases/base'
import type { quitFlow } from './quit-flow'

/** Atom liefert HTML, ein Manifest kann schon Markdown enthalten. Beide gehen als Markdown ans Fenster. */
export function withReleaseNotes(port: Updater): Updater {
  return {
    ...port,
    async check(prerelease) {
      const result = await port.check(prerelease)
      if ('reason' in result || !result.value) return result
      const { notes } = result.value
      const start = notes.replace(/<!--[\s\S]*?-->/g, '').trimStart()
      if (!/^<(?:p|hr|div|ul|ol|h[1-6]|pre|blockquote|table|details|a|strong)\b/i.test(start)) return result
      return { value: { ...result.value, notes: fromHtml(notes) } }
    }
  }
}

// Auch zwei verschiedene Fenster dürfen nur einen Warndialog für dieselbe Installation öffnen.
export function restartUpdate(
  updates: Updates,
  dialog: Pick<DialogHost, 'message'>,
  quitting: () => Pick<ReturnType<typeof quitFlow>, 'request' | 'isQuitting' | 'isAsking'>
) {
  let pending = false
  return async (): Promise<UpdateRestart> => {
    const quit = quitting()
    function blocked(): UpdateRestart | undefined {
      if (quit.isQuitting()) return 'quitting'
      if (quit.isAsking()) return 'asking'
      if (updates.state().status !== 'ready') return 'unavailable'
      return undefined
    }
    const before = blocked()
    if (before) return before
    if (pending) return 'pending'
    pending = true
    try {
      const active = await updates.windowsProcesses()
      const after = blocked()
      if (after) return after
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
        if (answer !== 1) return 'cancelled'
      }
      return blocked() ?? updates.requestRestart(quit.request)
    } finally {
      pending = false
    }
  }
}

export function composeUpdates(
  { parts, serve, late }: Pick<Start, 'parts' | 'serve' | 'late'>,
  { appFiles, broadcast, dialog, log, own, settings, system }: Base
) {
  const port =
    !serve && appFiles.info().packaged
      ? parts.updater?.(appFiles.file(), (reason) => log.warn('updates.processes', { reason }))
      : undefined
  const updates = own(
    updateService({
      updater: port && withReleaseNotes(port),
      recovery(reason) {
        const words = messages().dialogs.updateFailure
        const replacement = port?.replacementImage?.()
        parts.recoverUpdate?.(replacement)
        dialog.fatal(replacement ? words.replaced : words.restart, words.reasons[reason])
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
  async function notifyMissed() {
    const version = port?.missedVersion
    if (!version) return
    const t = messages().dialogs.updates
    const answer = await dialog.message(null, {
      kind: 'warning',
      message: t.missed,
      detail: t.missedDetail(version),
      buttons: [t.close, t.release],
      defaultId: 0,
      cancelId: 0
    })
    if (answer === 1) await system.shell.openUrl('https://github.com/MichaelKayos/Minimap/releases/tag/v' + version)
  }
  return {
    ...updates,
    unpacked:
      !port && !serve && parts.platform.id === 'linux' && appFiles.info().packaged && parts.releaseBuild?.() === true,
    finish: () => {
      const pending = updates.finish()
      if (!pending || updates.restarting() || parts.platform.id !== 'win32' || !parts.updateWait) return pending
      return waitForUpdate(pending, parts.updateWait, log)
    },
    notifyMissed: () => void notifyMissed().catch((error) => log.error('updates.notice', error)),
    restart: restartUpdate(updates, dialog, () => late.get('quitting'))
  }
}

/** Kurze Abfragen bleiben unsichtbar. Nur das normale Beenden wartet auf die Windows-Prozessliste. */
export async function waitForUpdate(
  pending: Promise<void>,
  show: (message: string, signal: AbortSignal) => Promise<void>,
  log: Pick<Base['log'], 'warn'>
) {
  const hint = new AbortController()
  let closed: Promise<void> | undefined
  const timer = setTimeout(() => {
    closed = show(messages().dialogs.updates.waiting, hint.signal).catch(() => log.warn('updates.wait', {}))
  }, 1200)
  try {
    await pending
  } finally {
    clearTimeout(timer)
    hint.abort()
    // Vor dispose auch die native Antwort abwarten. Die Frist des Installationsschritts gilt weiter.
    await closed
  }
}
