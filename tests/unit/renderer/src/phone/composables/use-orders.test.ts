import { createApp, effectScope } from 'vue'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { connectionKey, createConnection } from '@src/renderer/src/phone/composables/use-connection'
import { useOrders } from '@src/renderer/src/phone/composables/use-orders'

import { fakeComputer } from '../fake-computer'
import { click, open, pairedPage, settle } from '../phone-page'

enableAutoUnmount(afterEach)
const target = { id: 'a', sequence: 7 }
const prompt = 'Weiter'
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

function setup(...answers: (number | 'offline')[]) {
  const requests: { commandId: string; lookup?: boolean }[] = []
  vi.stubGlobal('fetch', async (_path: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)))
    const status = answers.shift()
    if (status === 'offline') throw new TypeError('offline')
    return new Response(status === 409 ? '{"reason":"failed"}' : null, { status: status ?? 500 })
  })
  const connection = createConnection('profil')
  const app = createApp({})
  app.provide(connectionKey, connection)
  const scope = effectScope()
  const delivered = vi.fn()
  const report = vi.fn()
  const orders = app.runWithContext(() => scope.run(() => useOrders(delivered, report)))!
  return { orders, delivered, report, requests, online: connection.online, scope }
}

it('holt nach Netzverlust von selbst nur die Quittung und gibt den gleichen Text danach für einen neuen Auftrag frei', async () => {
  const { orders, delivered, requests, online, scope } = setup('offline', 202, 204, 204)
  const waiting = orders.submit(target, prompt)
  await flushPromises()
  expect(online.value).toBe(false)
  expect(orders.pending('a')).toBe(true)
  expect(await orders.submit(target, prompt)).toBe('busy')
  await vi.advanceTimersByTimeAsync(10_000)
  expect(requests).toHaveLength(1)
  online.value = true
  await flushPromises()
  expect(requests).toHaveLength(2)
  await vi.advanceTimersByTimeAsync(1500)
  expect(await waiting).toBe('done')
  const first = requests[0]!
  expect(first).toEqual({ ...target, prompt, commandId: expect.any(String) })
  expect(requests.slice(1)).toEqual([
    { ...first, lookup: true },
    { ...first, lookup: true }
  ])
  expect(delivered).toHaveBeenCalledExactlyOnceWith('a', prompt)
  expect(orders.pending('a')).toBe(false)
  expect(await orders.submit(target, prompt)).toBe('done')
  expect(requests[3]).toEqual({ ...first, commandId: expect.any(String) })
  expect(requests[3]!.commandId).not.toBe(first.commandId)
  scope.stop()
})

it.each([
  [404, 'unconfirmed'],
  [410, 'expired'],
  [409, 'unconfirmed']
] as const)('meldet %i, behält den Entwurf und beendet die Nachfrage', async (status, reason) => {
  const { orders, delivered, report, requests, scope } = setup(202, status)
  const result = orders.submit(target, prompt)
  await vi.advanceTimersByTimeAsync(10_000)
  expect(await result).toBe(reason)
  expect(report).toHaveBeenLastCalledWith(reason)
  expect(requests).toEqual([requests[0], { ...requests[0], lookup: true }])
  expect(delivered).not.toHaveBeenCalled()
  expect(orders.pending('a')).toBe(false)
  scope.stop()
})

it('fragt nach 503 höchstens dreimal nach und warnt dann vor erneutem Senden', async () => {
  const { orders, requests, report, scope } = setup(503, 503, 503, 503, 204)
  const result = orders.submit(target, prompt)
  await vi.advanceTimersByTimeAsync(10_000)
  expect(await result).toBe('unconfirmed')
  expect(requests.slice(1)).toEqual(Array(3).fill({ ...requests[0], lookup: true }))
  expect(report).toHaveBeenLastCalledWith('unconfirmed')
  scope.stop()
})

it('vergisst beim Entkoppeln den offenen Auftrag auch während einer Netzstörung', async () => {
  const { orders, requests, online, delivered, scope } = setup('offline', 204)
  const waiting = orders.submit(target, prompt)
  await flushPromises()
  orders.reset()
  online.value = true
  expect(await waiting).toBe('offline')
  expect(requests).toHaveLength(1)
  expect(delivered).not.toHaveBeenCalled()
  scope.stop()
})

it.each([
  [410, 'Auftrag verfallen. Die Fernsteuerung wurde ausgeschaltet.'],
  [404, 'Versand unbestätigt. Vor erneutem Senden den Chat prüfen.']
] as const)(
  'zeigt nach dem Wiederverbinden die Meldung zu %i auch nach dem Wechsel zur Liste',
  async (status, notice) => {
    const computer = fakeComputer()
    computer.add({ id: '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11' }, { writable: true })
    const sent: object[] = []
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path === '/prompt') {
        sent.push(JSON.parse(String(init?.body)))
        if (sent.length === 1) throw new TypeError('offline')
        return new Response(null, { status })
      }
      return computer.fetch(path, init)
    })
    const page = await pairedPage()
    await open(page)
    await page.get('textarea').setValue('Weiter')
    await click(page, 'Senden')
    expect(page.find('.offline').exists()).toBe(true)
    await page.get('.back').trigger('click')
    await settle(15_000)
    expect(sent).toEqual([sent[0], { ...sent[0], lookup: true }])
    expect(page.get('[role="alert"]').text()).toBe(notice)
    await open(page)
    expect(page.get('textarea').element.value).toBe('Weiter')
  }
)
