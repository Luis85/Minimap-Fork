// Nur in den drei Wegwerfpaketen des Update-Tests. Der echte Einstieg und seine IPC bleiben unverändert.
// Der neue Prozess liest dieselbe Testkonfiguration aus seinem Paket, auch ohne Argumente beim Neustart.
import { app, BrowserWindow, dialog, Menu, shell } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { alive } from './update-process.mjs'
import { setTimeout as pause } from 'node:timers/promises'
import assert from 'node:assert/strict'

const { folder, profile, project, stage, target, main } = JSON.parse(
  readFileSync(new URL('./probe.json', import.meta.url), 'utf8')
)
const restore = ['after-swap', 'reinstalled'].includes(process.env.TEST_UPDATE_ACTION ?? '')
const mcp = process.argv.includes('--minimap-mcp-server=minimap')
const signal = (name, value = 'ok') => writeFileSync(join(folder, name), value)
if (!mcp) {
  app.setPath('userData', profile)
  const logs = join(profile, 'logs')
  mkdirSync(logs, { recursive: true })
  app.setPath('logs', logs)
  // Bereits vor dem echten App-Einstieg prüfen. Ein späteres Warten auf die
  // Profilsperre würde einen zu früh gestarteten Nachfolger verdecken.
  if (process.env.TEST_UPDATE_ACTION === 'safe-mode' && existsSync(join(folder, 'safe-start'))) {
    const previous = existsSync(join(folder, 'safe-entered')) ? 'safe-entered' : 'safe-start'
    const { pid } = JSON.parse(readFileSync(join(folder, previous), 'utf8'))
    if (alive(pid)) {
      signal('error', 'Der vorherige AppImage-Prozess läuft noch.')
      app.exit(1)
    }
  }
  if (
    stage === 'new' &&
    !restore &&
    process.platform === 'linux' &&
    process.env.TEST_UPDATE_ACTION !== 'normal-result'
  ) {
    const pid = Number(readFileSync(join(folder, 'original'), 'utf8'))
    if (!Number.isSafeInteger(pid) || pid <= 0 || alive(pid)) {
      signal('error', 'Das neue AppImage startete vor dem Ende der alten Fassung.')
      app.exit(1)
    }
  }
  signal('app-pid-' + process.pid, String(process.pid))
  // Nur dieser Testlauf kann auch die vom Installer neu gestarteten Instanzen beenden.
  setInterval(() => {
    if (existsSync(join(folder, 'stop-apps'))) app.exit(1)
  }, 250).unref()
}
// Nur unter Windows installiert der Läufer einen Claude mit einer beschäftigten Session.
const hasSession = process.platform === 'win32'
const observed = []
const links = []
shell.openExternal = async (url) => {
  links.push(url)
}
dialog.showErrorBox = (title, detail) => {
  if (
    process.env.TEST_UPDATE_ACTION === 'reject' &&
    title === 'Update fehlgeschlagen. Minimap startet erneut.' &&
    detail
  )
    signal('rejected', String(process.pid))
  else signal('error', 'Unerwartete Fehlermeldung: ' + title)
}
dialog.showMessageBox = async (...args) => {
  const options = args.at(-1)
  observed.push(options)
  if (options.buttons?.includes('Im Hintergrund weiterlaufen lassen')) {
    signal('error', 'Unerwartete native Rückfrage statt der Prüfung im Fenster')
    app.exit(1)
  }
  if (options.message === 'Update nicht installiert') {
    return { response: options.buttons.indexOf('Release auf GitHub öffnen'), checkboxChecked: false }
  }
  if (
    options.message === 'Neu starten und aktualisieren' &&
    ['defer-cli', 'defer', 'recheck'].includes(process.env.TEST_UPDATE_ACTION ?? '')
  ) {
    assert.equal(options.buttons[0], 'Abbrechen')
    return { response: 0, checkboxChecked: false }
  }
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
function windowReady(environment = false) {
  const selector = environment ? '.app-view.fixed' : '.app-frame'
  return until('App-Fenster', async () => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (win.isDestroyed() || !win.isVisible()) continue
      if (
        await win.webContents
          .executeJavaScript(`Boolean(window.minimap && document.querySelector('${selector}'))`)
          .catch(() => false)
      )
        return win
    }
  })
}

async function about(win) {
  // Der Installer startet diesen Prozess ohne Hilfe des Läufers. Das Fenster muss auch
  // nach Ende des alten Prozesses und Freigabe der Profilsperre noch ansprechbar sein.
  const restart = !restore && process.env.TEST_UPDATE_ACTION !== 'normal-result'
  if (restart) {
    signal('arrived', String(process.pid))
    await until('Ende der alten Fassung', () => existsSync(join(folder, 'old-ended')))
  }
  assert.ok(!win.isDestroyed() && win.isVisible())
  assert.equal(await win.webContents.executeJavaScript("Boolean(document.querySelector('.app-frame'))"), true)
  const item = Menu.getApplicationMenu()?.getMenuItemById('about')
  assert.ok(item)
  item.click(undefined, BrowserWindow.getFocusedWindow(), {})
  await until('Über Minimap', () =>
    observed.some((options) => options.message === 'Minimap' && options.detail?.includes('Version ' + target))
  )
  assert.equal(app.getVersion(), target)
  assert.equal(readFileSync(join(app.getPath('userData'), 'probe.txt'), 'utf8'), project)
  if (restore) return verifyProfile(win)
  signal(restart ? 'updated' : 'normal-updated', target)
  app.exit(0)
}

async function verifyProfile(win) {
  assert.equal(app.getPath('userData'), profile)
  const evaluate = (source) => win.webContents.executeJavaScript(source)
  assert.ok(['idle', 'cached'].includes((await evaluate('window.minimap.updates.state()')).status))
  const card = "document.querySelector('button.card[data-entry]:enabled .path')"
  await until('Gespeichertes Projekt', () => evaluate('Boolean(' + card + ')'))
  assert.equal(await evaluate(card + '.title'), project)
  await evaluate(card + ".closest('button').click(); true")
  const page = await environmentPage()
  const confirmed = () => signal(process.env.TEST_UPDATE_ACTION, target)
  if (!hasSession) app.once('will-quit', confirmed)
  app.quit()
  if (hasSession) {
    await waitForQuestion(page)
    confirmed()
    await keepRunning(page)
  }
}

async function openEnvironment(evaluate) {
  await evaluate('void window.minimap.environments.open(' + JSON.stringify(project) + '); true')
  return environmentPage()
}

async function environmentPage() {
  const environment = await windowReady(true)
  const page = (source) => environment.webContents.executeJavaScript(source)
  if (hasSession) {
    await until('Laufende Claude-Session', () => page("Boolean(document.querySelector('.session.status-running'))"))
  } else {
    // Ohne Session darf auch der abgesicherte Start keine Rückfrage auslösen.
    // Bis zum Schließen zuhören, aber danach nie das zerstörte Fenster abfragen.
    environment.webContents.on('console-message', (event) => {
      if (event.message !== 'unexpected-quit-question') return
      signal('error', 'Rückfrage ohne laufende Session')
      app.exit(1)
    })
    await page("window.minimap.app.onQuitQuestion(() => console.error('unexpected-quit-question')); true")
  }
  return page
}

async function openReady(evaluate) {
  const page = await openEnvironment(evaluate)
  await until('Update bereit', () =>
    page("document.querySelector('.update-entry')?.textContent.includes(" + JSON.stringify(target) + ')')
  )
  return page
}

async function startInstallation(page) {
  await page("document.querySelector('.update-details button.primary').click()")
  if (hasSession) await waitForQuestion(page)
}

async function attempt(evaluate, action) {
  assert.equal(app.getVersion(), '0.1.1')
  if (action === 'recheck') {
    // Bei ausgeschalteter Automatik gibt der Cache allein nichts frei.
    assert.equal((await evaluate('window.minimap.updates.state()')).status, 'cached')
    await until('Cachehinweis', () =>
      evaluate("document.querySelector('.update-entry')?.title === 'Update noch nicht geprüft'")
    )
  }
  const checked = await evaluate('window.minimap.updates.check()')
  assert.equal(checked.status, 'ready')
  assert.equal(checked.release.version, target)
  const page = await openReady(evaluate)
  if (action === 'reject' || action === 'abort') {
    await page("document.querySelector('.update-entry').click()")
    await until('Details', () => page("Boolean(document.querySelector('.update-details button.primary'))"))
    signal(
      action + '-ready',
      JSON.stringify({ pid: process.pid, resources: process.resourcesPath, mount: process.env.APPDIR })
    )
    await until('Testfreigabe', () => existsSync(join(folder, action + '-install')))
    await startInstallation(page)
    if (hasSession) await keepRunning(page)
    return
  }
  if (hasSession && action === 'recheck') {
    await until('Angehängtes Terminal vor der erneuten Prüfung', () =>
      page("document.querySelector('article.has-live .xterm-rows')?.innerText.includes('Rauchzeichen aus dem Paket')")
    )
  }
  await checkProcesses(page, action)
  signal(action + '-ready')
  await until('Normales Beenden', () => existsSync(join(folder, action + '-quit')))
  const blocker = { 'defer-cli': 'minimap.exe', defer: 'Minimap.exe' }[action]
  await checkProcesses(page, action, blocker)
  await normalQuit(page)
}

// check() wartet auf die Prozessaufnahme. Eine bereits laufende Aufnahme kann noch
// vor dem Helfer gestartet sein. Bei Abweichung deshalb eine frische Aufnahme abwarten.
async function checkProcesses(page, action, blocker = undefined) {
  const expected = blocker ? 'busy' : undefined
  const check = () => page('window.minimap.updates.check()')
  let current = await check()
  if (current.deferred !== expected) current = await check()
  const label = action + (blocker ? ' mit ' + blocker : ' ohne fremdes Programm')
  assert.equal(current.status, 'ready', label + ': Update nicht bereit, Stand ' + current.status)
  if (current.deferred !== undefined && hasSession) {
    // Der Dialog nennt die Dateinamen. Nur den einzelnen Testprozess zulassen,
    // damit etwa ein mitlaufendes OpenConsole.exe den Nachweis nicht verdeckt.
    const start = observed.length
    await page('window.minimap.updates.restart()')
    const warning = observed.slice(start).find((options) => options.message === 'Neu starten und aktualisieren')
    assert.ok(warning, label + ': Keine Prozesswarnung trotz ' + current.deferred)
    const names = /Installationsordner: (.+?)\. Laufende Agenten/.exec(warning.detail)?.[1]
    assert.ok(blocker && names === blocker, label + ': ' + warning.detail)
    assert.ok(await page("Boolean(document.querySelector('.session.status-running'))"), label + ': Session beendet')
  }
  assert.equal(current.deferred, expected, label + ': Aufschub ' + (current.deferred ?? 'fehlt'))
}

async function normalQuit(page) {
  app.quit()
  if (hasSession) {
    await waitForQuestion(page)
    await keepRunning(page)
  }
}

async function waitForQuestion(page) {
  await until('Rückfrage zur laufenden Session', () =>
    page(
      "document.querySelector('dialog.quit-question[open] button.keep')?.textContent.trim() === 'Im Hintergrund weiterlaufen lassen'"
    )
  )
}

async function keepRunning(page) {
  await page("document.querySelector('dialog.quit-question[open] button.keep').click()")
}

// Nur den ersten Prozess startet der Läufer. Beide Neustarts laufen über den echten
// Befehl der Erweiterungseinstellungen ohne laufende Session.
async function safeModeRestart(evaluate) {
  const started = existsSync(join(folder, 'safe-start'))
  const returned = existsSync(join(folder, 'safe-entered'))
  const safe = started && !returned
  assert.equal(app.getVersion(), '0.1.1')
  assert.equal(readFileSync(join(app.getPath('userData'), 'probe.txt'), 'utf8'), project)
  assert.ok(existsSync(join(process.resourcesPath, 'app.asar')))
  assert.equal(process.argv.includes('--safe-mode'), safe)
  assert.equal((await evaluate('window.minimap.userExtensions.mode()')).safeMode, safe)
  const info = JSON.stringify({ pid: process.pid, image: process.env.APPIMAGE, mount: process.env.APPDIR })
  if (returned) {
    signal('safe-returned', info)
    app.exit(0)
    return
  }
  const page = await openEnvironment(evaluate)
  signal(safe ? 'safe-entered' : 'safe-start', info)
  assert.equal(hasSession, false)
  await page(`void window.minimap.userExtensions.restart({ safeMode: ${!safe} }); true`)
}

async function oldVersion(evaluate, action) {
  assert.equal(app.getVersion(), '0.1.1')
  assert.equal(app.getPath('userData'), profile)
  assert.equal(readFileSync(join(profile, 'probe.txt'), 'utf8'), project)
  if (action === 'returned') {
    signal('return-pid', String(process.pid))
    await until('Alte Instanz beendet', () => existsSync(join(folder, 'verify-return')))
    if (process.platform === 'linux') {
      assert.equal(process.env.APPIMAGE, readFileSync(join(folder, 'verify-return'), 'utf8'))
      assert.ok(existsSync(join(process.resourcesPath, 'app.asar')))
    }
  }
  const state = await evaluate('window.minimap.updates.state()')
  assert.ok(['idle', 'cached'].includes(state.status), 'Die automatische Suche muss ausgeschaltet bleiben')
  assert.equal(await evaluate("Boolean(document.querySelector('.app-frame'))"), true)
  const warnings = () => observed.filter((options) => options.message === 'Update nicht installiert')
  if (['first-start', 'during-install'].includes(action)) {
    await until('Hinweis zum abgebrochenen Update', () => warnings().length)
    assert.ok(warnings()[0].detail.includes(target))
    await until('Link zum Release', () => links.length)
    assert.deepEqual(links, ['https://github.com/MichaelKayos/Minimap/releases/tag/v' + target])
  }
  assert.equal(warnings().length, ['first-start', 'during-install'].includes(action) ? 1 : 0)
  signal(action, app.getVersion())
  app.exit(0)
}

// Nach den echten Aufräumschritten den Prozess mit seiner Profilsperre weiterlaufen lassen.
// Der Hauptprozess bleibt ansprechbar, auch für einen zu früh gestarteten Nachfolger.
function slowShutdown() {
  let waiting = false
  function delay(event) {
    if (event.defaultPrevented) return
    event.preventDefault()
    if (waiting) return
    waiting = true
    const started = performance.now()
    setTimeout(() => {
      app.off('will-quit', delay)
      signal('slow-dispose', String(Math.round(performance.now() - started)))
      app.quit()
    }, 4000)
  }
  app.on('will-quit', delay)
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
  if (stage === 'new') return about(win)
  const action = process.env.TEST_UPDATE_ACTION ?? ''
  if (action === 'safe-mode') return safeModeRestart(evaluate)
  if (existsSync(join(folder, 'rejected')) && !existsSync(join(folder, 'returned')))
    return oldVersion(evaluate, 'returned')
  if (['first-start', 'second-start', 'during-install'].includes(action)) return oldVersion(evaluate, action)
  if (['defer-cli', 'defer', 'recheck', 'normal', 'reject', 'abort'].includes(action)) return attempt(evaluate, action)
  assert.equal(app.getVersion(), '0.1.1')
  if (action !== 'retry') {
    const failure = await evaluate('window.minimap.updates.check()')
    assert.equal(failure.status, 'failed')
    assert.equal(failure.reason, 'checksum')
    assert.equal(failure.manual, true)
    assert.equal(await evaluate("Boolean(document.querySelector('.update-details'))"), false)
    // Auch nach fehlerhaftem Download den normalen Weg mit bzw. ohne Session nehmen.
    const page = await openEnvironment(evaluate)
    signal('checksum')
    await normalQuit(page)
    return
  }
  signal('original', String(process.pid))
  signal('retry-started', app.getVersion())
  await until('Abbruchprobe', () => existsSync(join(folder, 'interrupt')))
  const interrupted = await evaluate('window.minimap.updates.check()')
  assert.equal(interrupted.status, 'failed')
  assert.equal(interrupted.manual, true)
  assert.equal(interrupted.reason, 'incomplete')
  await until('Download gescheitert', () =>
    evaluate("document.querySelector('.update-entry')?.title === 'Update gescheitert'")
  )
  assert.equal(app.getVersion(), '0.1.1')
  signal('interrupted')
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
  // Unter Windows muss die beschäftigte Session auch vor dem Neustart sichtbar sein.
  const page = await openReady(evaluate)
  await page("document.querySelector('.update-entry').click()")
  await until('Release-Notes', () =>
    page("document.querySelector('.update-details li strong')?.textContent==='Windows x64:'")
  )
  assert.equal(await page("document.querySelector('.update-details a code')?.textContent"), 'b5c6915')
  assert.equal(await page("document.querySelector('.update-details')?.textContent.includes('<h2>')"), false)
  signal('ready')
  await until('Freigabe der Probe', () => existsSync(join(folder, 'install')))
  if (!hasSession) slowShutdown()
  if (!hasSession) app.once('will-quit', () => signal('confirmed'))
  await startInstallation(page)
  if (hasSession) {
    assert.ok(observed.some((options) => options.detail?.toLowerCase().includes('minimap.exe')))
    signal('confirmed')
    await keepRunning(page)
  }
}

if (mcp) process.stderr.write('MCP probe ' + (app.isReady() ? 'ready' : 'loading') + '\n')
await import(pathToFileURL(join(app.getAppPath(), main)).href)
if (mcp) process.stderr.write('MCP entry ' + (app.isReady() ? 'ready' : 'loading') + '\n')
if (!mcp)
  windowReady()
    .then(exercise)
    .catch((error) => {
      signal('error', String(error.stack))
      app.exit(1)
    })
