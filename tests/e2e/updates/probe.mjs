// Nur in den drei Wegwerfpaketen des Update-Tests. Der echte Einstieg und seine IPC bleiben unverändert.
// Der neue Prozess liest dieselbe Testkonfiguration aus seinem Paket, auch ohne Argumente beim Neustart.
import { app, BrowserWindow, dialog, Menu } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import assert from 'node:assert/strict'

const { folder, profile, project, stage, target } = JSON.parse(
  readFileSync(new URL('./probe.json', import.meta.url), 'utf8')
)
const mcp = process.argv.includes('--minimap-mcp-server=minimap')
if (!mcp) app.setPath('userData', profile)
const signal = (name, value = 'ok') => writeFileSync(join(folder, name), value)
const observed = []
dialog.showMessageBox = async (...args) => {
  const options = args.at(-1)
  observed.push(options)
  // Entscheidung 19: Den ausdrücklichen Neustart erst nach der Warnung zulassen.
  return { response: options.message === 'Neu starten und aktualisieren' ? 1 : 0, checkboxChecked: false }
}

async function until(label, read) {
  const limit = Date.now() + 120000
  do {
    const value = await read()
    if (value) return value
    await pause(150)
  } while (Date.now() < limit)
  throw new Error('Zeit abgelaufen: ' + label)
}
function windowReady(except) {
  return until('App-Fenster', async () => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (win === except || win.isDestroyed() || !win.isVisible()) continue
      if (
        await win.webContents
          .executeJavaScript("Boolean(window.minimap && document.querySelector('.app-frame'))")
          .catch(() => false)
      )
        return win
    }
  })
}

async function about() {
  const item = Menu.getApplicationMenu()?.getMenuItemById('about')
  assert.ok(item)
  item.click(undefined, BrowserWindow.getFocusedWindow(), {})
  await until('Über Minimap', () =>
    observed.some((options) => options.message === 'Minimap' && options.detail?.includes('Version ' + target))
  )
  assert.equal(app.getVersion(), target)
  signal('updated', target)
  app.exit(0)
}

async function exercise(win) {
  const evaluate = (source) => win.webContents.executeJavaScript(source)
  const state = () => evaluate('window.minimap.updates.state()')
  if (stage === 'local') {
    assert.equal((await state()).status, 'off')
    await evaluate('window.minimap.updates.check()')
    signal('local')
    app.exit(0)
    return
  }
  if (stage === 'new') return about()
  const failure = await evaluate('window.minimap.updates.check()')
  assert.equal(failure.status, 'failed')
  assert.equal(failure.reason, 'checksum')
  assert.equal(failure.manual, true)
  assert.equal(await evaluate("Boolean(document.querySelector('.update-details'))"), false)
  signal('checksum')
  await until('gültiger Feed', () => existsSync(join(folder, 'retry')))
  await evaluate('void window.minimap.updates.check();true')
  await until('Ladevorgang', async () => (await state()).status === 'downloading')
  await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  assert.equal(await evaluate("Boolean(document.querySelector('.update-entry'))"), false)
  signal('loading')
  await until('Download', async () => {
    const next = await state()
    if (next.status === 'failed') throw new Error(next.reason)
    return next.status === 'ready'
  })
  // Eine offene Umgebung führt den Neustart durch die normale Rückfrage.
  await evaluate('void window.minimap.environments.open(' + JSON.stringify(project) + '); true')
  const environment = await windowReady(win)
  const page = (source) => environment.webContents.executeJavaScript(source)
  await until('Update bereit', () =>
    page("document.querySelector('.update-entry')?.textContent.includes(" + JSON.stringify(target) + ')')
  )
  await page("document.querySelector('.update-entry').click()")
  await until('Release-Notes', () =>
    page("document.querySelector('.update-details strong')?.textContent==='Testversion'")
  )
  signal('ready')
  await until('Freigabe der Probe', () => existsSync(join(folder, 'install')))
  await page("document.querySelector('.update-details button.primary').click()")
  await until('Rückfrage', () => page("Boolean(document.querySelector('.quit-question .keep'))"))
  if (process.platform === 'win32') {
    assert.ok(observed.some((options) => options.detail?.toLowerCase().includes('minimap.exe')))
  }
  signal('confirmed')
  await page("document.querySelector('.quit-question .keep').click()")
}

await import('./index.js')
if (!mcp)
  windowReady()
    .then(exercise)
    .catch((error) => {
      signal('error', String(error.stack))
      app.exit(1)
    })
