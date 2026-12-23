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

  it('hält andere Pull Requests nicht auf', async () => {
    const { read, sent, start } = await listening()
    await read(named('a;id'), pull(3, { labels: dev }))
    await sent('implement', 1)
    expect(JSON.stringify(start.mock.calls[0])).not.toContain('a;id')
  })
})
