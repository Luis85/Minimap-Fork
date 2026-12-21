/** Der Startdienst (cli-aufrufe/02): setzt zusammen und startet über den Port; ein Grund startet nichts. */
import { expect, it, vi } from 'vitest'
import { createCliCalls } from '@src/main/cli-calls'
import type { AgentCli } from '@src/main/ports/agent-cli'

const options = { cwd: '/repo', deadline: Date.now() + 1000, signal: new AbortController().signal }
const request = {
  values: { tools: { value: 'Read' }, 'permission-mode': { value: 'default' }, 'session-id': { value: 's' } },
  input: { kind: 'stream-json', value: 'zeile\n' }
} as const

it('startet den zusammengesetzten Aufruf über den Port, mit Zusatzvariablen und der Eingabe auf stdin', async () => {
  const spawn = vi.fn<AgentCli['spawn']>(async (_plan, _options, stdout) => {
    stdout('ausgabe')
    return { exitCode: 0, stderr: '' }
  })
  const stdout = vi.fn()
  const overrides = { env: [{ name: 'HTTPS_PROXY', value: 'http://127.0.0.1:3128' }] }
  const result = await createCliCalls({ spawn }).start('claude.chat', { ...request, overrides }, options, stdout)
  expect(result).toEqual({ exitCode: 0, stderr: '' })
  expect(stdout).toHaveBeenCalledWith('ausgabe')
  const [plan, given] = spawn.mock.calls[0]!
  expect(plan).toMatchObject({ path: 'claude.chat', stdin: 'zeile\n', env: { HTTPS_PROXY: 'http://127.0.0.1:3128' } })
  expect(plan.args).toEqual(expect.arrayContaining(['--session-id', 's']))
  expect(given).toBe(options)
})

it('gibt den Grund der Zusammensetzung zurück und startet dann nichts', async () => {
  const spawn = vi.fn<AgentCli['spawn']>()
  const calls = createCliCalls({ spawn })
  const locked = { ...request, overrides: { env: [{ name: 'MINIMAP_AGENT_TOKEN', value: 'mma_x' }] } }
  expect(await calls.start('claude.chat', locked, options, () => {})).toEqual({ reason: 'flag-locked' })
  expect(await calls.start('codex.chat', request, options, () => {})).toEqual({ reason: 'path-unsupported' })
  expect(spawn).not.toHaveBeenCalled()
})
