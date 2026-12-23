/**
 * Anhängen über den Startdienst (`claude.terminal`, cli-aufrufe/45): Die Route klärt vor der PTY, was `claude attach`
 * nicht abwarten kann, und gibt es dem Befehl mit.
 */
import { expect, it, vi } from 'vitest'
import { createCliCalls } from '@src/main/cli-calls'
import type { AgentCli } from '@src/main/ports/agent-cli'
import type { PathOverrides } from '@src/shared/cli-calls/types'
import { fakePage } from '@tests/fakes/connection'
import { aid, sid } from '@tests/fakes/session-id'
import { world } from './terminal-route-harness'

function calls(extra: readonly string[]) {
  const cli: AgentCli = {
    spawn: async (_plan, _options, stdout) => {
      stdout('Usage: claude [options]\n  --add-dir <dirs>\n')
      return { exitCode: 0, stderr: '' }
    },
    terminal: (plan) => ({ file: 'claude', args: [...plan.args], env: {}, startMarker: null })
  }
  return createCliCalls(cli, (path): PathOverrides => (path === 'claude.terminal' ? { extra } : {}))
}
const page = () => ({ ...fakePage(1), isClosed: () => false, send: vi.fn() })

it('ein unbekanntes Zusatzargument hängt nicht an und nennt flag-unknown', async () => {
  const app = world(undefined, calls(['--erfunden']))
  app.sessions.listedNow.mockResolvedValue({ attachId: aid('kurz') })
  await expect(app.attach(sid('s'), page())).rejects.toMatchObject({ failure: { kind: 'flag-unknown' } })
  expect(app.ptys.spawned).toEqual([])
})

it('ein bekanntes hängt an', async () => {
  const app = world(undefined, calls(['--add-dir', '../docs']))
  app.sessions.listedNow.mockResolvedValue({ attachId: aid('kurz') })
  expect(await app.attach(sid('s'), page())).toEqual({ ok: true, attached: true })
  expect(app.ptys.last().request.args).toEqual(expect.arrayContaining(['attach', 'kurz', '--add-dir', '../docs']))
})
