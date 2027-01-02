/** Die Tickets eines Pull Requests für die Detailansicht im Fenster (remote-control/530, 532): lesen, verknüpfen, lösen. */
import { expect, it } from 'vitest'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { recorded } from '@tests/support/pull-request-records'
import { setUp } from './plugin-harness'

const at = (name: string) => `.scratch/export/issues/${name}.md`
const files = {
  [at('01-datei')]: '# 01: Datei\n\n**Status:** resolved\n',
  [at('02-trenner')]: '# 02: Trennzeichen\n',
  ...recorded('pr-eins', { tickets: [at('01-datei')] }).file
}

it('nennt Stand und Fortschritt, verknüpft und löst, und weckt den Autopiloten', async () => {
  const { route, page, touch } = setUp([], files, 'feature/pr-eins')
  const read = async () => route.call(pullRequests.tickets, { id: 'pr-eins' }, page)
  expect(await read()).toMatchObject({
    value: { tickets: { items: [{ path: at('01-datei'), built: true }], total: 1 }, progress: { built: 1, total: 1 } }
  })
  const link = { id: 'pr-eins', link: [at('02-trenner')], unlink: [] }
  expect(await route.call(pullRequests.linkTickets, link, page)).toEqual({ total: 2 })
  expect(touch).toHaveBeenCalled()
  expect(await read()).toMatchObject({ value: { progress: { built: 1, total: 2 } } })
  const unlink = { id: 'pr-eins', link: [], unlink: [at('01-datei'), at('02-trenner')] }
  expect(await route.call(pullRequests.linkTickets, unlink, page)).toEqual({ total: 0 })
  expect(await read()).toEqual({ value: { tickets: { items: [], total: 0 } } })
})

it('nennt den Grund, wenn es den Pull Request oder das Ticket nicht gibt', async () => {
  const { route, page } = setUp([], files, 'feature/pr-eins')
  const order = { id: 'pr-eins', link: [at('99-weg')], unlink: [] }
  expect(await route.call(pullRequests.linkTickets, order, page)).toEqual({ reason: 'no-ticket' })
  expect(await route.call(pullRequests.linkTickets, { ...order, id: 'fremd' }, page)).toEqual({ reason: 'gone' })
  expect(await route.call(pullRequests.tickets, { id: 'fremd' }, page)).toEqual({ reason: 'missing' })
})
