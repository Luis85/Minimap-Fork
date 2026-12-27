/** Die Köpfe abonnierter Branches von GitHub (remote-control/236): eine Anfrage für alle, je bewegtem eine weitere. */
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { readBranches } from '@src/main/adapters/github-cli/branch-watch'
import type { GitHubAsk } from '@src/main/adapters/github-cli/query'
import { branchName } from '@src/shared/git/checkout-ids'
import { commitOf } from '@tests/fakes/watched-pulls'

const owned = ['-f', 'owner=org', '-f', 'name=demo']
const name = (branch: string) => v.parse(branchName, branch)
const [a, b] = [commitOf('a'), commitOf('b')]
const heads = (...oids: (string | null)[]) => ({
  value: {
    data: { repository: Object.fromEntries(oids.map((oid, at) => ['b' + at, oid && { target: { oid } }])) }
  }
})
const compared = (aheadBy: number, behindBy: number, oid: string = b) => ({
  value: { data: { repository: { ref: { target: { oid }, compare: { aheadBy, behindBy } } } } }
})
const asking = (...replies: Awaited<ReturnType<GitHubAsk>>[]) =>
  vi.fn<GitHubAsk>(async () => replies.shift() ?? { reason: 'unavailable' })

it('fragt ohne Branch nichts und für mehrere unveränderte einmal', async () => {
  const ask = asking(heads(a, null))
  expect(await readBranches(ask, owned, [])).toEqual({ value: [] })
  expect(ask).not.toHaveBeenCalled()
  const known = [{ branch: name('main'), commit: a }, { branch: name('feature/x') }]
  expect(await readBranches(ask, owned, known)).toEqual({
    value: [
      { branch: 'main', commit: a },
      { branch: 'feature/x', commit: null }
    ]
  })
  expect(ask).toHaveBeenCalledTimes(1)
  expect(ask.mock.calls[0]?.[0]).toEqual(expect.arrayContaining(['b0=refs/heads/main', 'b1=refs/heads/feature/x']))
})

it.each([
  ['neue Commits', compared(0, 3), { commits: 3, rewritten: false }],
  ['einen Force-Push', compared(2, 1), { commits: 1, rewritten: true }],
  ['einen alten Commit, den GitHub nicht mehr kennt', { reason: 'unavailable' as const }, {}],
  ['einen Branch, der sich inzwischen weiterbewegte', compared(0, 3, commitOf('c')), {}]
])('nennt für %s nur, was sicher ist', async (_, reply, more) => {
  const ask = asking(heads(b), reply)
  expect(await readBranches(ask, owned, [{ branch: name('main'), commit: a }])).toEqual({
    value: [{ branch: 'main', commit: b, ...more }]
  })
  expect(ask).toHaveBeenCalledTimes(2)
})

it('scheitert mit dem Grund von GitHub, statt einen Branch für gelöscht zu halten', async () => {
  const limited = { value: { errors: [{ type: 'RATE_LIMITED' }] } }
  expect(await readBranches(asking(limited), owned, [{ branch: name('main') }])).toEqual({ reason: 'rate-limit' })
})
