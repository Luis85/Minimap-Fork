/** Der Branchname eines Pull Requests im Auftrag (workflows/74): Ihn wählt, wer den Branch anlegt. */
import { describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { branchName } from '@src/shared/git/checkout-ids'
import { pull } from '@tests/fakes/watched-pulls'
import { chain, dev, only } from './chain-harness'

const named = (name: string) => pull(2, { branch: v.parse(branchName, name), labels: dev })
const listening = () => chain({ definitions: only('implement'), pulls: [pull(2)] })

describe('Der Branchname im Auftrag', () => {
  it.each(['a$(id)', 'a`id`', 'a;id', 'a|id', 'a&id', '(a)', 'a>b', 'a<b', "a'b", 'a"b', 'a%PATH%', '{a,b}', 'a’b'])(
    'sendet nichts mit %s und nennt den Grund',
    async (name) => {
      const { read, tick, run, start } = await listening()
      await read(named(name))
      await vi.waitFor(() =>
        expect(run('implement')?.checkpoints.at(-1)).toMatchObject({
          blockedBy: 'branch-name',
          state: { status: 'blocked' }
        })
      )
      await tick()
      expect(start).not.toHaveBeenCalled()
    }
  )

  it.each(['feature/überblick-ß_1.2', 'fix/#12+a@b', 'dependabot/npm_and_yarn/@types/node-22.1.0'])(
    'sendet den Auftrag mit %s',
    async (name) => {
      const { read, sent, start } = await listening()
      await read(named(name))
      await sent('implement', 1)
      expect(JSON.stringify(start.mock.calls[0])).toContain(name)
    }
  )

  it.each(['restart', 'fork'] as const)(
    'sendet ihn auch nicht, wenn ein Mensch den Lauf wiederholt (%s)',
    async (kind) => {
      const { app, page, read, run, runs, start, cancel } = await listening()
      await read(named('a;id'))
      await vi.waitFor(() => expect(run('implement')?.checkpoints.at(-1)?.blockedBy).toBe('branch-name'))
      const held = run('implement')
      if (!held) throw new Error('Lauf fehlt')
      // Neu starten geht erst nach dem Abbrechen.
      if (kind === 'restart') await cancel()
      const sequence = run('implement')?.checkpoints.length ?? 0
      const again = await app.monitor.control({ kind, runId: held.runId, sequence }, page)
      if ('reason' in again) throw new Error(again.reason)
      const copy = () =>
        runs()
          .find(({ runId }) => runId === again.runId)
          ?.checkpoints.at(-1)
      const failed = copy()?.state.pending.find(({ status }) => status === 'failed')
      // Die Abzweigung übernimmt den abgewiesenen Schritt; ein Mensch wiederholt ihn.
      if (kind === 'fork' && failed && copy()) {
        const { invocationId } = failed
        const retry = { kind: 'retry', runId: again.runId, sequence: copy()?.sequence ?? 0, invocationId } as const
        expect(await app.monitor.control(retry, page)).not.toHaveProperty('reason')
      }
      await vi.waitFor(() => expect(copy()).toMatchObject({ kind: 'blocked', blockedBy: 'branch-name' }))
      expect(start).not.toHaveBeenCalled()
    }
  )

  it('prüft nach dem Merge auch den Zielbranch, den „Retro“ bekommt', async () => {
    const { read, run, start } = await chain({ definitions: only('retro'), pulls: [pull(2)] })
    await read(pull(2, { open: false, merged: true, base: v.parse(branchName, 'a;id') }))
    await vi.waitFor(() => expect(run('retro')?.checkpoints.at(-1)?.blockedBy).toBe('branch-name'))
    expect(start).not.toHaveBeenCalled()
  })

  it('hält andere Pull Requests nicht auf', async () => {
    const { read, sent, start } = await listening()
    await read(named('a;id'), pull(3, { labels: dev }))
    await sent('implement', 1)
    expect(JSON.stringify(start.mock.calls[0])).not.toContain('a;id')
  })
})
