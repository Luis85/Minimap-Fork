/**
 * Git fragt in einem echten Terminal nach Anmeldedaten, und kein Fenster führt den Lauf (git/10): Er endet mit
 * `input-needed`, und weder Git noch sein Helfer für HTTP bleibt. Für macOS und Linux; unter Windows läuft das Szenario aus
 * `tests/pty/git-input.ts` in `conformance.win32.pty.test.ts`. Teil von `npm run test:pty`.
 */
import { chmod, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { spawn as spawnNodePty } from 'node-pty'
import { describe, expect, it, onTestFinished } from 'vitest'
import { unixPty } from '@src/main/adapters/node-pty/unix'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { createGitActions } from '@src/main/git/git-actions'
import { readWorkingState } from '@src/main/git/git-bar'
import { absolutePath } from '@src/shared/brands'
import type { GitAction } from '@src/shared/git/git-actions'
import { askingServer, callsWith, fetchAsksNobody } from '@tests/pty/git-input'
import { skipAllIf } from '@tests/support/skip'
import { realGitRepo } from './real-git'

const log = { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} }

describe('Abfrage ohne Fenster', () => {
  skipAllIf(process.platform === 'win32', 'nur unter macOS und Linux: unixPty')

  it('der Lauf endet, der Prozessbaum auch, und ein Programm mit eigenem Fenster startet nie', async () => {
    const { repo, cli, git, env } = await realGitRepo()
    const { url, close } = await askingServer()
    onTestFinished(close)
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
    await expect.poll(() => callsWith(url), { timeout: 5_000 }).toEqual([])
    expect(await nodeGitFiles.kind(asked)).toBeUndefined()

    // Endet die Umgebung mitten im Lauf eines Fensters, bleibt ebenso nichts.
    const window = { current: () => true, prompt: () => actions.environmentClosed(environment) }
    await git('config', '--unset', 'core.askPass')
    delete shell['SSH_ASKPASS']
    expect(await actions.start(environment, { kind: 'fetch' }, { window }).done).toMatchObject({ ok: false })
    await expect.poll(() => callsWith(url), { timeout: 5_000 }).toEqual([])
  }, 60_000)

  it('das Szenario für Windows besteht auch hier', async () => {
    const { repo, env } = await realGitRepo()
    const { GIT_TERMINAL_PROMPT: _off, ...shell } = env
    const folder = join(dirname(repo), 'neu')
    await mkdir(folder)
    await fetchAsksNobody(folder, { file: 'git', args: [], name: 'git', env: shell }, unixPty(log, spawnNodePty))
  }, 60_000)
})

describe('Commit ohne Fenster', () => {
  skipAllIf(process.platform === 'win32', 'nur unter macOS und Linux: unixPty')

  it('ein langsamer Hook mit angefangener Zeile läuft zu Ende, und danach ist der Index frei', async () => {
    const { repo, cli, git, env } = await realGitRepo()
    const hook = async (name: string, script: string) => {
      await writeFile(join(repo, '.git/hooks', name), `#!/bin/sh\n${script}\n`)
      await chmod(join(repo, '.git/hooks', name), 0o755)
    }
    const { GIT_TERMINAL_PROMPT: _off, ...shell } = env
    const actions = createGitActions({
      ...{ cli, files: nodeGitFiles, platform: 'posix', refresh: () => {} },
      visible: {
        pty: unixPty(log, spawnNodePty),
        gitTerminal: async () => ({ file: 'git', args: [], name: 'git', env: shell }),
        quietMs: 300
      }
    })
    const environment = absolutePath(repo)
    const commit = async (message: string, kind: 'commit' | 'amend' = 'commit') => {
      await writeFile(join(repo, 'a.txt'), message)
      await git('add', 'a.txt')
      const sources = { platform: 'posix', files: nodeGitFiles, cli, readText: async () => undefined } as const
      const state = await readWorkingState(environment, sources)
      if (!state.ok || !state.review) throw new Error('Stand fehlt')
      return actions.start(environment, {
        kind,
        message,
        review: state.review,
        ...(kind === 'commit' && { manual: true })
      } as GitAction)
    }
    const locked = () => nodeGitFiles.kind(join(repo, '.git/index.lock'))
    await git('config', 'user.name', 'Probe')
    await git('config', 'user.email', 'qa@example.invalid')
    await hook('pre-commit', "printf 'Tests laufen ...'\nsleep 2\necho fertig")
    for (const kind of ['commit', 'amend'] as const) {
      expect(await (await commit(`Mit ${kind}`, kind)).done, kind).toMatchObject({ ok: true })
      expect(await locked(), kind).toBeUndefined()
      expect(await git('log', '-1', '--format=%s')).toBe(`Mit ${kind}\n`)
    }
    // Eine bekannte Abfrage beendet den Lauf weiter, und der nächste Commit geht.
    await hook('pre-commit', "printf 'Enter passphrase: '\nsleep 30")
    expect(await (await commit('Gefragt')).done).toEqual({ ok: false, reason: 'input-needed' })
    expect(await locked()).toBeUndefined()
    await hook('pre-commit', 'true')
    expect(await (await commit('Danach')).done).toMatchObject({ ok: true })
  }, 60_000)
})
