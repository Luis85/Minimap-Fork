/**
 * Git fragt in einem echten Terminal nach Anmeldedaten, und kein Fenster führt den Lauf (git/10): Er endet mit
 * `input-needed`, und weder Git noch sein Helfer für HTTP bleibt. Für macOS und Linux; dass ConPTY den ganzen Baum beendet,
 * belegen die Konformitätsfälle in `conformance.win32.pty.test.ts`. Teil von `npm run test:pty`.
 */
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { chmod, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { spawn as spawnNodePty } from 'node-pty'
import { describe, expect, it, onTestFinished } from 'vitest'
import { unixPty } from '@src/main/adapters/node-pty/unix'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { createGitActions } from '@src/main/git/git-actions'
import { absolutePath } from '@src/shared/brands'
import { skipAllIf } from '@tests/support/skip'
import { realGitRepo } from './real-git'

const log = { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} }

/** Eine Gegenstelle, die immer Anmeldedaten verlangt. */
async function askingServer() {
  const server = createServer((_request, response) => {
    response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Probe"' }).end()
  }).listen(0, '127.0.0.1')
  onTestFinished(() => void server.close())
  await once(server, 'listening')
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('Kein Port')
  return `http://127.0.0.1:${address.port}/probe.git`
}
const running = async (url: string) =>
  (await promisify(execFile)('ps', ['-A', '-o', 'args='])).stdout.split('\n').filter((line) => line.includes(url))

describe('Abfrage ohne Fenster', () => {
  skipAllIf(process.platform === 'win32', 'nur unter macOS und Linux: unixPty')

  it('der Lauf endet, der Prozessbaum auch, und ein Programm mit eigenem Fenster startet nie', async () => {
    const { repo, cli, git, env } = await realGitRepo()
    const url = await askingServer()
    await git('remote', 'add', 'origin', url)
    // Ein Hilfsprogramm, das wie ein Dialog auf jemanden wartet.
    const helper = join(dirname(repo), 'frage')
    const asked = join(dirname(repo), 'gefragt')
    await writeFile(helper, `#!/bin/sh\necho ja > '${asked}'\nsleep 60\n`)
    await chmod(helper, 0o755)
    await git('config', 'core.askPass', helper)
    const shell: Record<string, string | undefined> = {
      ...{ ...env, GIT_TERMINAL_PROMPT: '1', no_proxy: '*', LC_ALL: 'C' },
      SSH_ASKPASS: helper
    }
    const actions = createGitActions({
      ...{ cli, files: nodeGitFiles, platform: 'posix', refresh: () => {} },
      visible: {
        pty: unixPty(log, spawnNodePty),
        gitTerminal: async () => ({
          ...{ file: 'git', args: [], name: 'git' },
          env: shell
        })
      }
    })
    const environment = absolutePath(repo)
    const { id, done } = actions.start(environment, { kind: 'fetch' })
    let shown = ''
    actions.follow(environment, id, (data) => {
      shown += data
    })
    expect(await done).toEqual({ ok: false, reason: 'input-needed' })
    expect(shown).toContain('Username for')
    await expect.poll(() => running(url), { timeout: 5_000 }).toEqual([])
    expect(await nodeGitFiles.kind(asked)).toBeUndefined()

    // Endet die Umgebung mitten im Lauf eines Fensters, bleibt ebenso nichts.
    const window = { current: () => true, prompt: () => actions.environmentClosed(environment) }
    await git('config', '--unset', 'core.askPass')
    delete shell['SSH_ASKPASS']
    expect(await actions.start(environment, { kind: 'fetch' }, { window }).done).toMatchObject({ ok: false })
    await expect.poll(() => running(url), { timeout: 5_000 }).toEqual([])
  }, 60_000)
})
