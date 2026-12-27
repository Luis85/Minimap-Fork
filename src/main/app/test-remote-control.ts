import { remoteText } from '../../shared/i18n/remote'
import { app, BrowserWindow } from 'electron'
import { renderSVG } from 'uqr'
import type { CertificateTrust, PairedDevices, RemoteShare } from '../ports/remote-control'
import { processLanguage, useLanguage } from '../../shared/i18n/current'
import { probeChat } from './probe-chat'
import { remoteHost } from './remote-host'

/** Die Probe zeigt den Fingerabdruck selbst und gibt nichts frei; bekannt wird das Zertifikat dadurch keinem Profil. */
const probeCertificate: CertificateTrust = {
  check: async ({ keep }) => (!keep || (await keep()) ? { ok: true } : { reason: 'certificate' })
}

/** Eigenständige Paketprobe ohne Projekt, Agenten oder Sitzungsdaten. */
export async function testRemoteControl() {
  await app.whenReady()
  useLanguage(app.getLocale().startsWith('de') ? 'de' : 'en')
  const t = remoteText(processLanguage())
  const title = 'Minimap · ' + t.title + ' · ' + t.test
  const window = openWindow(title)
  await runProbe(window, title, t)
}
function openWindow(title: string) {
  const window = new BrowserWindow({
    title,
    width: 470,
    height: 710,
    autoHideMenuBar: true,
    backgroundColor: '#171a1d',
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  return window
}
async function runProbe(window: BrowserWindow, title: string, t: ReturnType<typeof remoteText>) {
  const current = () => !window.isDestroyed()
  const { chat, devices, received } = await probeChat(current, t)
  const share = await remoteHost(chat, devices, probeCertificate)
  const stop = () => {
    if ('dispose' in share) share.dispose()
    app.quit()
  }
  if (!current()) return stop()
  function show(message: string, content = '') {
    const html = `<!doctype html><meta charset="utf-8">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
      <title>${title}</title><style>
      body{margin:28px;background:#171a1d;color:#eef3f6;font:16px/1.5 system-ui;text-align:center}
      h1{font-size:24px}strong{color:#9fe1ce}small{color:#b4bec6}
      svg{display:block;width:min(100%,300px);margin:18px auto}
      </style><strong>Minimap · ${t.title}</strong><h1>${t.test}</h1>
      <p>${message}</p>${content}<p><small>${t.testEnd}</small></p>`
    return window.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
  }
  const timeout = setTimeout(() => window.close(), 30 * 60_000)
  window.once('closed', () => {
    clearTimeout(timeout)
    stop()
  })
  if ('reason' in share) return show(t[share.reason])
  await showScan(share, show, t)
  if (!current()) return
  follow(window, devices, show, t, received)
}
type Show = (message: string, content?: string) => Promise<void>
function networkStatus(info: ReturnType<RemoteShare['details']>, t: ReturnType<typeof remoteText>) {
  return info.firewall === 'blocked' ? t.blocked : t.checked
}
function showScan(share: RemoteShare, show: Show, t: ReturnType<typeof remoteText>) {
  const svg = renderSVG(share.url + '/#' + share.code, { border: 4, ecc: 'M' })
  const info = share.details()
  const check = networkStatus(info, t)
  return show(
    t.scan,
    svg +
      '<code>' +
      share.url +
      '</code><p>' +
      check +
      '</p><details><summary>' +
      t.fingerprint +
      '</summary><small style="overflow-wrap:anywhere">' +
      info.fingerprint +
      '</small></details>'
  )
}
function follow(
  window: BrowserWindow,
  devices: Pick<PairedDevices, 'any'>,
  show: Show,
  t: ReturnType<typeof remoteText>,
  received: () => boolean
) {
  let paired = false
  const timer = setInterval(() => {
    if (received()) {
      clearInterval(timer)
      void show(t.received)
    } else if (!paired && devices.any()) {
      paired = true
      void show(t.connected)
    }
  }, 1000)
  window.once('closed', () => clearInterval(timer))
}
