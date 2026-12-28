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
const signal = (name) => waitFor(name, () => existsSync(join(folder, name)))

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

async function run(file, probe) {
  const installed = install(file)
  const child = spawn(installed.exe, [], { env, stdio: 'inherit' })
  try {
    await probe(installed.exe)
    await waitFor('Prozessende', () => child.exitCode !== null || child.signalCode !== null)
  } finally {
    if (child.exitCode === null && child.signalCode === null) child.kill()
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
  await run(packages.old, async (exe) => {
    await signal('checksum')
    assert.ok(feed.requests() > 0)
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
      await signal('updated')
      assert.equal(readFileSync(join(folder, 'updated'), 'utf8'), packages.target)
    } finally {
      agent?.kill()
    }
  })
  console.log('Update über die Rückfrage installiert. Neue Version in „Über Minimap“ bestätigt.')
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
      () => answer.includes('Rauchzeichen') && answer.includes('MCP verbunden')
    )
    assert.equal(session.exitCode, null)
    return session
  } catch (error) {
    session.kill()
    throw error
  }
}
