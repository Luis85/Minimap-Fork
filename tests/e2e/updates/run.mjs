// Nur auf dem frischen CI-Rechner. Die Paketprobe nutzt die echten Installer und ihren Cache.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'
import { workFolders, seedSmokeProfile, fakeClaude } from '../../../scripts/lib/smoke.mjs'
import { minimapUninstall, quietUninstall, uninstallEntries } from '../../../scripts/lib/win-install.mjs'
import { startFeed } from './feed.mjs'
import { buildPackages } from './packages.mjs'

const windows = process.platform === 'win32'
assert.ok(process.env.GITHUB_ACTIONS === 'true' && process.env.RUNNER_ENVIRONMENT === 'github-hosted')
assert.ok(windows || process.platform === 'linux')
function entry() {
  const path = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
  return minimapUninstall(uninstallEntries(execFileSync('reg', ['query', path, '/s'], { encoding: 'utf8' })))
}
if (windows) assert.equal(entry(), undefined)
const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'updates-')))
const { profile, project, bin, claudeHome } = workFolders(folder)
seedSmokeProfile(profile, project)
execFileSync('git', ['init', '-q', project])
const env = {
  ...process.env,
  PATH: [bin, process.env.PATH].join(delimiter),
  CLAUDE_CONFIG_DIR: claudeHome,
  MINIMAP_LANGUAGE: 'de'
}
if (windows) {
  writeFileSync(join(bin, 'claude.cmd'), '@ECHO off\r\nnode "%~dp0\\claude.js" %*\r\n')
  writeFileSync(
    join(bin, 'claude.js'),
    fakeClaude({ project, breakTerminal: false }) +
      '\n' +
      readFileSync(join(import.meta.dirname, 'claude-server.cjs'), 'utf8')
  )
}
async function waitFor(label, read) {
  const limit = Date.now() + 180000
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
  if (!windows) return { exe: file, remove: async () => {} }
  execFileSync(file, ['/S'])
  const uninstall = quietUninstall(entry())
  if ('problem' in uninstall) throw new Error(uninstall.problem)
  return {
    exe: join(uninstall.dir, 'Minimap.exe'),
    remove: async () => {
      execFileSync(uninstall.program, uninstall.args)
      await waitFor('Deinstallation', () => !existsSync(uninstall.dir) && !entry())
    }
  }
}

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error.code !== 'ESRCH') throw error
    return false
  }
}

async function ended(child) {
  await waitFor('Prozessende', () => child.exitCode !== null || child.signalCode !== null)
  assert.equal(child.exitCode, 0)
}

async function launch(exe, action, probe) {
  const child = spawn(exe, [], { env: { ...env, TEST_UPDATE_ACTION: action }, stdio: 'inherit' })
  try {
    await probe(child)
    await ended(child)
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill()
  }
}

async function run(file, probe) {
  const installed = install(file)
  try {
    await launch(installed.exe, 'restart', (child) => probe(installed.exe, child))
  } finally {
    await installed.remove()
  }
}

// Beide Starts nutzen dieselbe NSIS-Installation, dasselbe Profil und denselben Cache.
async function deferredInstallation(packages) {
  const installed = install(packages.old)
  const { exe } = installed
  try {
    await launch(exe, 'defer', async (child) => {
      await signal('defer-ready')
      const agent = await claudeServer(exe)
      try {
        writeFileSync(join(folder, 'defer-quit'), 'ok')
        await ended(child)
        assert.ok(alive(agent.pid), 'Der Installer hat den Agentenserver beendet')
        assert.equal(entry()?.values.DisplayVersion, '0.1.1')
      } finally {
        await agent.stop()
      }
    })
    const before = feed.manifests()
    await launch(exe, 'recheck', async () => {
      await signal('recheck-ready')
      assert.ok(feed.manifests() > before, 'Der Neustart muss den Feed erneut prüfen')
      writeFileSync(join(folder, 'recheck-quit'), 'ok')
    })
    await waitFor('NSIS-Installation beim Beenden', () => entry()?.values.DisplayVersion === packages.target)
    await launch(exe, 'normal-result', () => signal('normal-updated'))
    assert.equal(readFileSync(join(folder, 'normal-updated'), 'utf8'), packages.target)
    console.log('Aufschub mit Server und Installation beim Beenden ohne Server bestätigt.')
  } finally {
    await installed.remove()
  }
}

let gate
const feed = await startFeed(async () => {
  if (gate) await gate.promise
})
try {
  const packages = buildPackages({ folder, project, profile, url: feed.url })
  const next = dirname(packages.new)
  feed.serve(next, true)
  await run(packages.local, () => signal('local'))
  assert.equal(feed.requests(), 0)
  // Die Prüfung von Hand erlaubt einen eindeutigen Blick auf den ungeprüften Cache nach dem Aufschub.
  writeFileSync(
    join(profile, 'setting-values.json'),
    JSON.stringify({ $version: 1, 'core.updateAutomatically': false })
  )
  await run(packages.old, async (exe, child) => {
    await signal('checksum')
    assert.ok(feed.requests() > 0)
    feed.serve(next, false, true)
    writeFileSync(join(folder, 'interrupt'), 'ok')
    await signal('interrupted')
    assert.ok(feed.interruptions() > 0, 'Der Abbruch muss Nutzdaten des Pakets betreffen')
    gate = Promise.withResolvers()
    feed.serve(next, false)
    writeFileSync(join(folder, 'retry'), 'ok')
    await signal('loading')
    gate.resolve()
    await signal('ready')
    const agent = windows ? await claudeServer(exe) : undefined
    try {
      writeFileSync(join(folder, 'install'), 'ok')
      await signal('confirmed')
      await ended(child)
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
      await agent?.stop()
    }
  })
  console.log('Update über die Rückfrage installiert. Neue Version in „Über Minimap“ bestätigt.')
  if (windows) await deferredInstallation(packages)
} finally {
  gate?.resolve()
  await feed.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
}

/** Das nachgebildete Claude hält beim Anhängen den echten Server minimap über stdio offen. */
async function claudeServer(exe) {
  const session = spawn(process.execPath, [join(bin, 'claude.js'), 'attach', 'smoke001'], {
    cwd: project,
    env: { ...env, TEST_MINIMAP_SERVER: exe, TEST_MCP_PROFILE: join(folder, 'server') }
  })
  let answer = ''
  session.stdout.on('data', (data) => {
    answer += data
  })
  try {
    await waitFor(
      'Claude mit MCP-Server minimap',
      () => answer.includes('Rauchzeichen') && /MCP verbunden \d+\r?\n/.test(answer)
    )
    assert.equal(session.exitCode, null)
    const pid = Number(/MCP verbunden (\d+)/.exec(answer)[1])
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
