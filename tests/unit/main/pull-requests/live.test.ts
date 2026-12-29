/** Tickets am Commit eines Pull Requests, ohne dass jemand auf GitHub wartet (remote-control/373). */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { createLive } from '@src/main/pull-requests/live'
import { absolutePath } from '@src/shared/brands'
import type { PullRequest } from '@src/shared/pull-requests'
import { deferred } from '@tests/support/deferred'

const root = absolutePath('/shop')
const path = '.scratch/kasse/issues/01-beleg.md'
const pr = { id: 'pr-a', commit: 'c'.repeat(40), tickets: [path] } as PullRequest
const text = '# 01: Beleg\n'
const beleg = [expect.objectContaining({ path, ticket: expect.objectContaining({ title: expect.any(String) }) })]

beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }))
afterEach(() => void vi.useRealTimers())

function setup(texts: NonNullable<PullRequestGit['texts']>) {
  const read = vi.fn(texts)
  return { live: createLive({ texts: read } as unknown as Parameters<typeof createLive>[0]), read }
}

it('hält beim Zeigen niemanden auf, liest weiter und nennt sie beim nächsten Mal', async () => {
  const github = deferred<string[]>()
  const { live, read } = setup(() => github.promise)
  expect(await live.tickets(root, 'shop', pr, true)).toBeUndefined()
  const whole = live.tickets(root, 'shop', pr)
  github.resolve([text])
  expect(await whole).toEqual(beleg)
  expect(await live.tickets(root, 'shop', pr, true)).toEqual(beleg)
  expect(read).toHaveBeenCalledOnce()
})

it('fragt nach einem Ausfall nicht bei jedem Lesen neu, aber nach einer Weile wieder', async () => {
  const { live, read } = setup(async () => undefined)
  expect(await live.tickets(root, 'shop', pr, true)).toBeUndefined()
  expect(await live.tickets(root, 'shop', pr)).toBeUndefined()
  expect(read).toHaveBeenCalledOnce()
  vi.setSystemTime(Date.now() + 30_000)
  read.mockResolvedValue([text])
  expect(await live.tickets(root, 'shop', pr)).toEqual(beleg)
})

it('liest einen neuen Commit neu', async () => {
  const { live, read } = setup(async () => [text])
  await live.tickets(root, 'shop', pr)
  await live.tickets(root, 'shop', { ...pr, commit: 'd'.repeat(40) })
  expect(read).toHaveBeenCalledTimes(2)
})
