import { dialog, Menu, nativeImage, Tray } from 'electron'
import { messages } from '../../../shared/i18n/current'
import type { InboxTray, InboxTrayActions, InboxTrayState } from '../../ports/inbox-tray'

// Ein kleines Postfach in BGRA. Das Symbol bleibt auch im Paket unabhängig von Entwicklungspfaden.
function envelope() {
  const pixels = Buffer.alloc(32 * 32 * 4)
  for (let y = 5; y < 27; y++) {
    for (let x = 1; x < 31; x++) {
      const fold = Math.abs(y + Math.abs(x - 15.5) * 0.68 - 17) < 1.6
      const edge = x < 3 || x > 28 || y < 7 || y > 24
      pixels.writeUInt32LE(fold || edge ? 0xff152533 : 0xff9ad4ff, (y * 32 + x) * 4)
    }
  }
  return nativeImage.createFromBitmap(pixels, { width: 32, height: 32 }).resize({ width: 16, height: 16 })
}
async function confirmStop(actions: InboxTrayActions) {
  const t = messages().inboxBackground
  const answer = await dialog.showMessageBox({
    type: 'warning',
    message: t.confirm,
    buttons: [t.cancel, t.emergency],
    defaultId: 0,
    cancelId: 0
  })
  if (answer.response === 1 && !(await actions.emergency())) dialog.showErrorBox(t.emergency, t.failure)
}
export const inboxTray: InboxTray = (actions) => {
  let tray: Tray
  try {
    tray = new Tray(envelope())
  } catch {
    return undefined
  }
  let previous = ''
  function update({ roots, running, paused }: InboxTrayState) {
    const t = messages().inboxBackground
    const text = t.status(roots, running, paused)
    if (previous === text) return
    const menu = Menu.buildFromTemplate([
      { label: text, enabled: false },
      { type: 'separator' },
      { label: t.open, click: actions.open },
      {
        label: t.stop,
        click: () => void confirmStop(actions).catch(() => dialog.showErrorBox(t.emergency, t.failure))
      },
      { type: 'separator' },
      { label: t.quit, click: actions.quit }
    ])
    tray.setToolTip(text)
    tray.setContextMenu(menu)
    previous = text
  }
  return { update, dispose: () => tray.destroy() }
}
