/**
 * Zusatzargumente am Kontingent von Codex (cli-aufrufe/46): Die Probe `--help` davor nimmt die gespeicherten
 * Abweichungen von `codex.probe`, wie jede andere Probe von Codex.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { accountQuotas } from '@src/main/adapters/quota'
import type { PathOverrides } from '@src/shared/cli-calls/types'

const { execFile, spawn } = vi.hoisted(() => ({ execFile: vi.fn(), spawn: vi.fn() }))
vi.mock('node:child_process', () => ({ execFile, spawn }))
afterEach(() => void vi.resetAllMocks())

it('die Hilfe vor dem Kontingent fragt mit den Abweichungen von codex.probe', async () => {
  execFile.mockImplementation((_file, _args, _options, done) =>
    done(null, { stdout: 'Usage: codex app-server [OPTIONS]\n  -c, --config <key=value>\n' })
  )
  const paths: Record<string, PathOverrides> = {
    'codex.quota': { extra: ['--erfunden'] },
    'codex.probe': { env: [{ name: 'HTTPS_PROXY', value: 'http://proxy' }] }
  }
  const sources = accountQuotas(
    async () => ({ file: process.execPath }),
    'linux',
    undefined,
    (path) => paths[path] ?? {}
  )
  const codex = sources.find((source) => source.id === 'codex')
  expect(await codex?.read(new AbortController().signal)).toEqual([])
  expect(spawn).not.toHaveBeenCalled()
  expect(execFile.mock.calls.map(([, args]) => args)).toEqual([['app-server', '--help']])
  expect(execFile.mock.calls[0]?.[2].env).toMatchObject({ HTTPS_PROXY: 'http://proxy' })
})
