/**
 * Git fragt in einem echten Terminal nach Anmeldedaten, und kein Fenster führt den Lauf (git/10). Das Szenario läuft unter
 * macOS und Linux in `git-input.real-git.pty.test.ts` und unter Windows in `windows-main.ts`, mit dem Git und dem Terminal
 * des Systems.
 */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gitCliOn } from '../../src/main/adapters/git-cli/git-cli'
import { nodeGitFiles } from '../../src/main/adapters/node-files/git-files'
import { gitEnvironment, spawnGit } from '../../src/main/adapters/platform/git-launch'
import { createGitActions } from '../../src/main/git/git-actions'
import type { ShellCommand } from '../../src/main/ports/host-platform'
import type { PtyPort } from '../../src/main/ports/pty'
import { absolutePath } from '../../src/shared/brands'

const execute = promisify(execFile)

/** Eine Gegenstelle, die immer Anmeldedaten verlangt. */
export async function askingServer() {
  const server = createServer((_request, response) => {
    response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Probe"' }).end()
  }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('Kein Port')
  return { url: `http://127.0.0.1:${address.port}/probe.git`, close: () => void server.close() }
}

/** Die Aufrufe aller Prozesse, in denen `text` steht. */
export async function callsWith(text: string): Promise<string[]> {
  const { stdout } =
    process.platform === 'win32'
      ? await execute('powershell.exe', [
          ...['-NoProfile', '-NonInteractive', '-Command'],
          'Get-CimInstance Win32_Process | ForEach-Object { $_.CommandLine }'
        ])
      : await execute('ps', ['-A', '-o', 'args='])
  return stdout.split('\n').filter((line) => line.includes(text))
}

async function untilGone(text: string): Promise<void> {
  const deadline = Date.now() + 15_000
  for (;;) {
    const calls = await callsWith(text)
    if (calls.length === 0) return
    assert.ok(Date.now() < deadline, `Diese Prozesse leben noch: ${calls.join('; ')}`)
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
}

/** Fetch ohne Fenster gegen `askingServer`: Er endet mit `input-needed`, und kein Prozess bleibt. */
export async function fetchAsksNobody(folder: string, command: ShellCommand, pty: Pick<PtyPort, 'spawn'>) {
  const repo = join(folder, 'repo')
  await mkdir(repo)
  // Nur die eigene Konfiguration: Ein Helfer des Rechners könnte Anmeldedaten kennen.
  const own = { GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(folder, 'gitconfig'), no_proxy: '*', LC_ALL: 'C' }
  const env = gitEnvironment({ ...command.env, ...own })
  const git = async (...args: string[]) => {
    const run = await spawnGit(command.file, args, { cwd: repo, timeoutMs: 10_000, env })
    assert.ok('exitCode' in run && run.exitCode === 0, `git ${args.join(' ')}: ${JSON.stringify(run)}`)
  }
  const server = await askingServer()
  const actions = createGitActions({
    ...{ cli: gitCliOn({ runGit: (args, options) => spawnGit(command.file, args, { ...options, env }) }) },
    ...{ files: nodeGitFiles, platform: process.platform === 'win32' ? 'win32' : 'posix', refresh: () => {} },
    visible: { pty, gitTerminal: async () => ({ ...command, env: { ...command.env, ...own } }) }
  })
  try {
    await git('init', '-b', 'main')
    await git('remote', 'add', 'origin', server.url)
    const environment = absolutePath(repo)
    const { id, done } = actions.start(environment, { kind: 'fetch' })
    let shown = ''
    actions.follow(environment, id, (data) => (shown += data))
    const end = await done
    assert.deepEqual(end, { ok: false, reason: 'input-needed' }, `Ende: ${JSON.stringify(end)}, Ausgabe: ${shown}`)
    assert.match(shown, /Username for/)
    await untilGone(server.url)
  } finally {
    actions.dispose()
    server.close()
  }
}
