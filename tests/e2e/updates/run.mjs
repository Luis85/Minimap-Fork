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
  writeFileSync(join(bin, 'claude.js'), fakeClaude({ project, breakTerminal: false }))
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

const feed = await startFeed()
try {
  const packages = buildPackages({ folder, project, profile, url: feed.url })
  const next = dirname(packages.new)
  feed.serve(next, true)
  await run(packages.local, () => signal('local'))
  assert.equal(feed.requests(), 0)
  await run(packages.old, async (exe) => {
    await signal('checksum')
    assert.ok(feed.requests() > 0)
    feed.serve(next, false)
    writeFileSync(join(folder, 'retry'), 'ok')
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
  await feed.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
}

/** Derselbe stdio-Server wie bei Claude, mit eigener Testidentität und offener Verbindung. */
async function claudeServer(exe) {
  const program = join(dirname(exe), 'resources', 'bin', 'minimap-inbox.exe')
  const args = ['--environment', project]
  const client = execFileSync(program, ['provision', ...args], { env, encoding: 'utf8' }).trim()
  const child = spawn(program, ['inbox', ...args], { env: { ...env, MINIMAP_INBOX_CLIENT: client } })
  let answer = ''
  child.stdout.on('data', (data) => {
    answer += data
  })
  child.stdin.write(
    JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'claude', version: '1' } }
    }) + '\n'
  )
  try {
    await waitFor('MCP-Server', () => answer.includes('minimap-inbox'))
    return child
  } catch (error) {
    child.kill()
    throw error
  }
}
