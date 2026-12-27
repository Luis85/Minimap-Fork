/** Neue Commits in abonnierten Branches (remote-control/236): was der Vergleich zweier Lesungen meldet. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { compareBranches } from '@src/main/pull-requests/branch-compare'
import type { BranchHead } from '@src/main/ports/pull-request-watch'
import { branchName } from '@src/shared/git/checkout-ids'
import { commitOf } from '@tests/fakes/watched-pulls'

const branch = v.parse(branchName, 'main')
const [a, b] = [commitOf('a'), commitOf('b')]

it.each<[string, Parameters<typeof compareBranches>[0], Partial<BranchHead>, object[]]>([
  ['ein erstes Lesen', undefined, { commit: a }, []],
  ['einen eben erst abonnierten Branch', { andere: a }, { commit: a }, []],
  ['denselben Stand', { main: a }, { commit: a }, []],
  ['neue Commits', { main: a }, { commit: b, commits: 2 }, [{ change: 'pushed', from: a, to: b, commits: 2 }]],
  ['neue Commits ohne Zahl', { main: a }, { commit: b }, [{ change: 'pushed', from: a, to: b }]],
  [
    'einen Force-Push',
    { main: a },
    { commit: b, commits: 0, rewritten: true },
    [{ change: 'rewritten', from: a, to: b, commits: 0 }]
  ],
  ['einen gelöschten Branch', { main: a }, { commit: null }, [{ change: 'deleted', from: a }]],
  ['einen, den es weiter nicht gibt', { main: null }, { commit: null }, []],
  ['einen, den es jetzt gibt', { main: null }, { commit: a }, [{ change: 'pushed', to: a }]]
])('meldet für %s genau das Neue', (_, previous, read, changes) => {
  const found = compareBranches(previous, [{ branch, commit: null, ...read }])
  expect(found.changes).toEqual(changes.map((change) => ({ branch, ...change })))
  expect(found.branches).toEqual({ main: read.commit })
})
