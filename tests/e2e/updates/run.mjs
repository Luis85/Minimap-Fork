// Nur auf dem frischen CI-Rechner. Die Paketprobe nutzt die echten Installer und ihren Cache.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, delimiter, dirname, join } from 'node:path'
import { alive } from './update-process.mjs'
import { setTimeout as pause } from 'node:timers/promises'
import { parse } from 'yaml'
import { workFolders, seedSmokeProfile, fakeClaude } from '../../../scripts/lib/smoke.mjs'
import { queriedMinimap, quietUninstall } from '../../../scripts/lib/win-install.mjs'
import { cleanup, preserveEvidence } from './evidence.mjs'
import { startFeed } from './feed.mjs'
import { reinstall } from './reinstall.mjs'
import { buildPackages } from './packages.mjs'
import { withPackageCli } from './package-cli.mjs'

const windows = process.platform === 'win32'
assert.ok(process.env.GITHUB_ACTIONS === 'true' && process.env.RUNNER_ENVIRONMENT === 'github-hosted')
assert.ok(windows || process.platform === 'linux')
function entry() {
  const path = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
  return queriedMinimap(spawnSync('reg', ['query', path, '/s'], { encoding: 'utf8' }))
}
/**
 * Beim Deinstallieren verschwinden Schlüssel, während `reg` sie noch aufzählt; dann scheitert die Abfrage. Sie zählt
 * nicht als „weg“, erst eine gelungene. Bleibt sie aus, endet das Warten an seiner Frist.
 */
function entryGone() {
  try {
    return !entry()
  } catch (error) {
    console.warn(String(error))
    return false
  }
}
if (windows) assert.equal(entry(), undefined)
const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'updates-')))
const { profile, project, bin, claudeHome } = workFolders(folder)
seedSmokeProfile(profile, project)
execFileSync('git', ['init', '-q', project])
const env = {
  ...Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^MINIMAP_/i.test(name))),
  PATH: [bin, process.env.PATH].join(delimiter),
  CLAUDE_CONFIG_DIR: claudeHome,
  MINIMAP_LANGUAGE: 'de'
}
if (windows) {
  writeFileSync(join(bin, 'claude.cmd'), '@ECHO off\r\nnode "%~dp0\\claude.js" %*\r\n')
  writeFileSync(
    join(bin, 'claude.js'),
    fakeClaude({ project, breakTerminal: false, busy: true }) +
      '\n' +
      readFileSync(join(import.meta.dirname, 'claude-server.cjs'), 'utf8')
  )
}
async function waitFor(label, read, timeout = 180000) {
  const limit = Date.now() + timeout
  while (Date.now() < limit) {
    if (existsSync(join(folder, 'error'))) throw new Error(readFileSync(join(folder, 'error'), 'utf8'))
    if (read()) return
    await pause(250)
  }
  throw new Error('Zeit abgelaufen: ' + label)
}
const signal = (name) =>
  waitFor(name, () => existsSync(join(folder, name)) && readFileSync(join(folder, name), 'utf8').length > 0)

function install(file) {
  if (!windows) {
    // Ein Update darf die installierte Kopie ersetzen. Das Original dient nur zum Vergleich.
    const exe = join(mkdtempSync(join(folder, 'installed-')), basename(file))
    copyFileSync(file, exe)
    return { exe, remove: async () => {} }
  }
  execFileSync(file, ['/S'])
  const uninstall = quietUninstall(entry())
  if ('problem' in uninstall) throw new Error(uninstall.problem)
  return {
    exe: join(uninstall.dir, 'Minimap.exe'),
    remove: async () => {
      execFileSync(uninstall.program, uninstall.args)
      await waitFor('Deinstallation', () => !existsSync(uninstall.dir) && entryGone())
    }
  }
}

async function ended(child) {
  await waitFor('Prozessende', () => child.exitCode !== null || child.signalCode !== null)
  assert.equal(child.exitCode, 0)
}

async function launch(exe, action, probe) {
  const child = spawn(exe, [], { env: { ...env, TEST_UPDATE_ACTION: action }, stdio: 'inherit' })
  try {
    await once(child, 'spawn')
    await probe(child)
    await ended(child)
  } catch (error) {
    // Auch nach einer Übergabe können eine neue oder die wiederhergestellte Fassung laufen.
    // Nur die Wegwerfpakete dieser Probe lesen diesen Auftrag aus ihrem eigenen Ordner.
    await cleanup(() => writeFileSync(join(folder, 'stop-apps'), 'ok'))
    await cleanup(async () => {
      await pause(750)
      if (child.exitCode === null && child.signalCode === null) child.kill()
    })
    throw error
  }
}

async function withInstallation(file, probe) {
  const installed = install(file)
  try {
    await probe(installed.exe)
  } catch (error) {
    await cleanup(installed.remove)
    throw error
  }
  await installed.remove()
}

const read = (name) => readFileSync(join(folder, name), 'utf8')

// Nur die vollständig geladene Datei dieses Testpakets entfernen. electron-updater prüft sie
// bei der Übergabe erneut. Das Scheitern und die Rückkehr übernimmt allein die App.
function withdraw(resources, file) {
  const { updaterCacheDirName } = parse(readFileSync(join(resources, 'app-update.yml'), 'utf8'))
  assert.match(updaterCacheDirName, /^[a-zA-Z0-9_-]+$/)
  const base = windows ? process.env.LOCALAPPDATA : process.env.XDG_CACHE_HOME || join(homedir(), '.cache')
  assert.ok(base)
  const pending = join(base, updaterCacheDirName, 'pending')
  const info = JSON.parse(readFileSync(join(pending, 'update-info.json'), 'utf8'))
  assert.equal(info.fileName, basename(file))
  rmSync(join(pending, basename(file)))
}

async function rejectedInstallation(exe, file) {
  await launch(exe, 'reject', async (child) => {
    await signal('reject-ready')
    const { resources, pid, mount } = JSON.parse(read('reject-ready'))
    if (!windows) {
      assert.ok(mount)
      assert.ok(realpathSync(resources).startsWith(realpathSync(mount) + '/'))
      assert.ok(existsSync(join(resources, 'app.asar')))
    }
    withdraw(resources, file)
    writeFileSync(join(folder, 'reject-install'), 'ok')
    await signal('rejected')
    assert.equal(Number(read('rejected')), pid)
    await ended(child)
    await waitFor('Ende des ersten Prozesses', () => !alive(pid))
    if (!windows) await waitFor('Altes AppImage ausgehängt', () => !existsSync(join(resources, 'app.asar')))
    await signal('return-pid')
    const next = Number(read('return-pid'))
    assert.ok(Number.isSafeInteger(next) && next > 0 && next !== pid && alive(next))
    writeFileSync(join(folder, 'verify-return'), exe)
    await signal('returned')
    assert.equal(read('returned'), '0.1.1')
    await waitFor('Ende der erneut gestarteten App', () => !alive(next))
  })
  console.log('Installation abgelehnt. Alte Fassung im selben Profil automatisch zurückgekehrt.')
}

async function abortedInstaller(exe) {
  const settings = join(profile, 'setting-values.json')
  let previous
  await launch(exe, 'abort', async () => {
    await signal('abort-ready')
    previous = readFileSync(settings)
    writeFileSync(join(folder, 'abort-installer'), 'ok')
    writeFileSync(join(folder, 'abort-install'), 'ok')
    await signal('aborted')
  })
  assert.equal(entry()?.values.DisplayVersion, '0.1.1')
  assert.ok(existsSync(exe))
  assert.deepEqual(readFileSync(settings), previous)
  assert.equal(readFileSync(join(profile, 'probe.txt'), 'utf8'), project)
  for (const action of ['first-start', 'second-start']) {
    await launch(exe, action, () => signal(action))
    assert.equal(read(action), '0.1.1')
  }
  console.log(
    'NSIS vor dem Austausch abgebrochen. Version 0.1.1 zweimal gestartet, Profil erhalten, Hinweis einmal gezeigt.'
  )
}

// Der Installer steht unmittelbar vor dem Austausch. Ein früher Start sieht noch das alte
// Paket. Er darf weder die Installation erneut anstoßen noch Profildaten verlieren.
async function duringInstallation(exe) {
  for (const name of ['abort-ready', 'abort-install']) rmSync(join(folder, name))
  await launch(exe, 'abort', async () => {
    await signal('abort-ready')
    writeFileSync(join(folder, 'hold-installer'), 'ok')
    writeFileSync(join(folder, 'abort-install'), 'ok')
    await signal('installer-running')
  })
  try {
    await launch(exe, 'during-install', () => signal('during-install'))
    assert.equal(read('during-install'), '0.1.1')
    assert.ok(existsSync(join(folder, 'installer-running')))
  } finally {
    await cleanup(() => writeFileSync(join(folder, 'stop-installer'), 'ok'))
    await cleanup(() => signal('installer-ended'))
  }
  assert.equal(entry()?.values.DisplayVersion, '0.1.1')
  console.log('Start bei laufendem Installer vor dem Austausch zeigt den Versionshinweis.')
}

async function safeMode(file) {
  const { exe } = install(file)
  await launch(exe, 'safe-mode', async (child) => {
    const pids = new Set()
    for (const name of ['safe-start', 'safe-entered', 'safe-returned']) {
      await signal(name)
      const { image, pid } = JSON.parse(read(name))
      assert.equal(image, exe)
      assert.ok(Number.isSafeInteger(pid) && pid > 0 && !pids.has(pid))
      if (!pids.size) assert.equal(pid, child.pid)
      pids.add(pid)
      await waitFor('Ende des Prozesses nach ' + name, () => !alive(pid))
    }
  })
  console.log('AppImage im abgesicherten Start und wieder im normalen Modus geöffnet.')
}

async function failures(packages) {
  await withInstallation(packages.old, async (exe) => {
    writeFileSync(join(profile, 'probe.txt'), project)
    if (!windows) await safeMode(packages.old)
    await rejectedInstallation(exe, packages.new)
    if (windows) {
      await abortedInstaller(exe)
      await duringInstallation(exe)
    }
  })
}

// Die Testprozesse sehen weder die Tür noch die Tokens des aufrufenden Rechners.
// Windows behandelt die Namen von Umgebungsvariablen unabhängig von der Großschreibung.
function isolated(name) {
  const clean = Object.fromEntries(
    Object.entries(env).filter(([key]) => !/^(APPDATA|LOCALAPPDATA|ELECTRON_RUN_AS_NODE|NODE_OPTIONS)$/i.test(key))
  )
  const APPDATA = join(folder, name, 'Roaming')
  const LOCALAPPDATA = join(folder, name, 'Local')
  mkdirSync(APPDATA, { recursive: true })
  mkdirSync(LOCALAPPDATA, { recursive: true })
  return { ...clean, APPDATA, LOCALAPPDATA }
}

async function expectDeferral(child, action, pid) {
  writeFileSync(join(folder, action + '-quit'), 'ok')
  await ended(child)
  // NSIS läuft versetzt zur App an. Den Helfer während dieser Frist offenhalten.
  await pause(5000)
  assert.ok(alive(pid), 'Der Installer hat den laufenden Prozess beendet')
  assert.equal(entry()?.values.DisplayVersion, '0.1.1')
}

// Alle Starts nutzen dieselbe NSIS-Installation, dasselbe Profil und denselben Cache.
async function deferredInstallation(packages) {
  await withInstallation(packages.old, async (exe) => {
    await launch(exe, 'defer-cli', async (child) => {
      await signal('defer-cli-ready')
      await withPackageCli(exe, project, isolated('cli'), (pid) => expectDeferral(child, 'defer-cli', pid))
    })
    await launch(exe, 'defer', async (child) => {
      await signal('defer-ready')
      const agent = await claudeServer(exe)
      try {
        await expectDeferral(child, 'defer', agent.pid)
      } finally {
        await cleanup(agent.stop)
      }
    })
    const before = feed.manifests()
    const downloads = feed.downloads()
    await launch(exe, 'recheck', async () => {
      await signal('recheck-ready')
      assert.ok(feed.manifests() > before, 'Der Neustart muss den Feed erneut prüfen')
      assert.equal(feed.downloads(), downloads, 'Die erneute Prüfung darf das Paket nicht neu laden')
      writeFileSync(join(folder, 'recheck-quit'), 'ok')
    })
    await waitFor('NSIS-Installation beim Beenden', () => entry()?.values.DisplayVersion === packages.target)
    await launch(exe, 'normal-result', () => signal('normal-updated'))
    assert.equal(readFileSync(join(folder, 'normal-updated'), 'utf8'), packages.target)
    console.log('Aufschub mit Paket-CLI und mit MCP-Server einzeln bestätigt, danach Installation beim Beenden.')
  })
}

function downloadGate() {
  let resolve = () => {}
  const promise = new Promise((done) => {
    resolve = () => done(undefined)
  })
  return { resolve, promise }
}
/** @type {{current?: ReturnType<typeof downloadGate>}} */
const gate = {}
const feed = await startFeed(async () => {
  await gate.current?.promise
})
try {
  const packages = await buildPackages({ folder, project, profile, url: feed.url })
  const next = dirname(packages.new)
  feed.serve(next, true)
  await withInstallation(packages.local, (exe) => launch(exe, 'restart', () => signal('local')))
  assert.equal(feed.requests(), 0)
  // Die Prüfung von Hand erlaubt einen eindeutigen Blick auf den ungeprüften Cache nach dem Aufschub.
  writeFileSync(
    join(profile, 'setting-values.json'),
    JSON.stringify({ $version: 1, 'core.updateAutomatically': false })
  )
  feed.serve(next, false)
  await failures(packages)
  feed.serve(next, true)
  await checksumAndRetry(packages, next)
  console.log(windows ? 'Update nach Rückfrage installiert.' : 'Update ohne Rückfrage installiert.')
  console.log('Neue Version in „Über Minimap“ bestätigt.')
  if (windows) {
    await deferredInstallation(packages)
    await withInstallation(packages.old, (exe) => restore(packages, exe))
  } else await normalAppImage(packages)
} catch (error) {
  await cleanup(() => preserveEvidence(folder, profile))
  throw error
} finally {
  gate.current?.resolve()
  await cleanup(() => feed.close())
  await cleanup(() => rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }))
}

function restore(packages, exe) {
  return reinstall({
    folder,
    profile,
    packages,
    exe,
    entry,
    async verify(action) {
      await launch(exe, action, () => signal(action))
      assert.equal(read(action), packages.target)
    }
  })
}

async function normalAppImage(packages) {
  const { exe } = install(packages.old)
  await launch(exe, 'normal', async () => {
    await signal('normal-ready')
    writeFileSync(join(folder, 'normal-quit'), 'ok')
  })
  const updated = join(dirname(exe), basename(packages.new))
  assert.ok(!existsSync(exe) && existsSync(updated), 'Das neue AppImage muss die alte Fassung ersetzen')
  await launch(updated, 'normal-result', () => signal('normal-updated'))
  assert.equal(read('normal-updated'), packages.target)
  await restore(packages, updated)
}

async function checksumAndRetry(packages, next) {
  await withInstallation(packages.old, async (exe) => {
    const before = feed.manifests()
    await launch(exe, 'checksum', () => signal('checksum'))
    assert.ok(feed.manifests() > before)
    if (windows) {
      await pause(5000)
      assert.equal(entry()?.values.DisplayVersion, '0.1.1')
    } else {
      execFileSync('cmp', ['--', packages.old, exe])
      assert.ok(!existsSync(join(dirname(exe), basename(packages.new))))
    }
    await launch(exe, 'retry', async (child) => {
      await signal('retry-started')
      assert.equal(read('retry-started'), '0.1.1')
      feed.serve(next, false, true)
      writeFileSync(join(folder, 'interrupt'), 'ok')
      await signal('interrupted')
      assert.ok(feed.interruptions() > 0, 'Der Abbruch muss Nutzdaten des Pakets betreffen')
      gate.current = downloadGate()
      feed.serve(next, false)
      writeFileSync(join(folder, 'retry'), 'ok')
      await signal('loading')
      gate.current.resolve()
      await signal('ready')
      const agent = windows ? await claudeServer(exe) : undefined
      try {
        writeFileSync(join(folder, 'install'), 'ok')
        await signal('confirmed')
        await ended(child)
        if (!windows) assert.ok(Number(read('slow-dispose')) >= 3900, 'Das Beenden wurde nicht verzögert')
        const old = Number(readFileSync(join(folder, 'original'), 'utf8'))
        assert.ok(Number.isSafeInteger(old) && old > 0)
        await waitFor('Ende des alten Hauptprozesses', () => !alive(old))
        await signal('arrived')
        const pid = Number(readFileSync(join(folder, 'arrived'), 'utf8'))
        assert.ok(Number.isSafeInteger(pid) && pid > 0 && pid !== old && alive(pid))
        writeFileSync(join(folder, 'old-ended'), 'ok')
        await signal('updated')
        assert.equal(readFileSync(join(folder, 'updated'), 'utf8'), packages.target)
        await waitFor('Ende der aktualisierten App', () => !alive(pid))
      } finally {
        if (agent) await cleanup(agent.stop)
      }
    })
  })
}

/** Das nachgebildete Claude hält beim Anhängen den echten Server minimap über stdio offen. */
async function claudeServer(exe) {
  const directory = join(folder, 'server')
  mkdirSync(directory, { recursive: true })
  const session = spawn(process.execPath, [join(bin, 'claude.js'), 'attach', 'smoke001'], {
    cwd: project,
    env: { ...isolated('mcp'), TEST_MINIMAP_SERVER: exe, TEST_MCP_PROFILE: directory }
  })
  let answer = ''
  session.stdout.setEncoding('utf8').on('data', (data) => {
    answer += data
    console.log('Claude stdout:', JSON.stringify(data))
  })
  session.stderr.setEncoding('utf8').on('data', (data) => console.error('Claude stderr:', JSON.stringify(data)))
  session.on('exit', (code, signal) => console.log('Claude beendet:', code, signal))
  try {
    await once(session, 'spawn')
    // Vor der Freigabefrist der App aussteigen. Ein beendeter Prozess kann nicht mehr antworten.
    await waitFor(
      'Claude mit MCP-Server minimap',
      () => {
        if (session.exitCode !== null || session.signalCode !== null)
          throw new Error('Claude vor MCP-Antwort beendet: ' + (session.signalCode ?? session.exitCode))
        return answer.includes('Rauchzeichen') && /MCP verbunden \d+\r?\n/.test(answer)
      },
      45000
    )
    assert.equal(session.exitCode, null)
    const pid = Number(/MCP verbunden (\d+)/.exec(answer)?.[1])
    assert.ok(Number.isSafeInteger(pid) && pid > 0)
    assert.ok(alive(pid))
    return {
      pid,
      async stop() {
        if (session.stdin.writable) session.stdin.end()
        await waitFor(
          'Ende des Agentenservers',
          () => !alive(pid) && (session.exitCode !== null || session.signalCode !== null)
        )
      }
    }
  } catch (error) {
    session.kill()
    throw error
  }
}
