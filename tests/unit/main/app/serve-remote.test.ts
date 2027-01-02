/** Aufträge vom Terminal an die Freigabe (remote-control/369): „Aus“ wartet auf nichts, und nach dem Ende gilt keiner mehr. */
import { expect, it, vi } from 'vitest'
import { remoteTerminal } from '@src/main/app/serve-remote'
import type { ServedShare } from '@src/main/ports/served-share'
import type { ServedNews, ServedOrder } from '@src/shared/agent-api/core-remote'
import { deferred } from '@tests/support/deferred'

const settle = () => new Promise((done) => setTimeout(done, 5))

function setup() {
  const begun = deferred<undefined>()
  const done: string[] = []
  const share: ServedShare = {
    state: () => ({ devices: [] }),
    async order(order: ServedOrder) {
      done.push(order.do)
      if (order.do !== 'on') return undefined
      await begun.promise
      return 'failed'
    },
    watch: () => ({ dispose: () => {} }),
    dispose: vi.fn()
  }
  const said: ServedNews[] = []
  const terminal = remoteTerminal(share, (news) => said.push(news))
  const orders = (...all: ServedOrder[]) => all.forEach(terminal.order)
  return { terminal, begun, done, said, share, orders }
}

it('„Aus“ und Geräte warten nicht auf das Einschalten; was davor einschalten wollte, entfällt', async () => {
  const { orders, begun, done, said } = setup()
  orders({ do: 'on' })
  await settle()
  orders({ do: 'pair' }, { do: 'remove', device: 'a' }, { do: 'off' })
  await settle()
  expect(done.toSorted()).toEqual(['off', 'on', 'remove'])
  begun.resolve(undefined)
  await settle()
  expect(done).not.toContain('pair')
  // Dass der Beginn abbrach, wollte der Mensch am Terminal: kein Fehler.
  expect(said.some(({ problem }) => problem)).toBe(false)
})

it('schaltet nach „Aus“ wieder ein, wenn es danach getippt wurde', async () => {
  const { orders, begun, done } = setup()
  begun.resolve(undefined)
  orders({ do: 'on' }, { do: 'off' }, { do: 'on' })
  await settle()
  expect(done).toEqual(['off', 'on'])
})

it('führt nach dem Ende des Terminals nichts Wartendes mehr aus', async () => {
  const { orders, terminal, begun, done, said, share } = setup()
  orders({ do: 'on' }, { do: 'pair' })
  await settle()
  terminal.end()
  const before = said.length
  begun.resolve(undefined)
  await settle()
  expect(done).toEqual(['on'])
  expect(said).toHaveLength(before)
  expect(share.dispose).toHaveBeenCalledOnce()
})
