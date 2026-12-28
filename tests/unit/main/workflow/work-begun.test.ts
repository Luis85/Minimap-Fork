/** Welche Worktrees zählen, wenn gefragt ist, ob die Arbeit an einem Ticket begann (workflow-board/82, E318). */
import { expect, it } from 'vitest'
import type { ReturnSources } from '@src/main/workflow/review-parts'
import { workBegun } from '@src/main/workflow/work-begun'
import { absolutePath, sessionIdFrom } from '@src/shared/brands'
import type { WorktreeOwner } from '@src/shared/git/worktrees'
import type { Ticket } from '@src/shared/workflow/model'
import { session, ticket } from '../../builders'

const TREE = '/tree'
const S1 = sessionIdFrom('s1')!
const OTHER: WorktreeOwner = { kind: 'ticket', feature: 'anderes', number: '01' }

/** Fragt nach einem Ticket in `Beta_Zwei`; der einzige Worktree gehört `owner` und hat eine offene Änderung. */
function ask(owner: WorktreeOwner, over: Partial<Ticket> = {}, hidden = false) {
  const sources = {
    trees: {
      viewsOf: () => [{ path: TREE, owner, state: null, since: 1 }],
      everyLinkedFolder: async () => (hidden ? undefined : [TREE]),
      details: async () => ({ ok: true, files: [], uncommitted: [{ path: 'package.json', from: null }] })
    },
    sessions: async () => [session({ id: S1, worktree: TREE })]
  } as unknown as ReturnSources
  const path = '.scratch/Beta_Zwei/issues/03-a.md'
  const asked = ticket({ path, feature: 'Beta_Zwei', number: '03', sessions: [], ...over })
  return workBegun(sources, { worktreesKnown: () => true }, absolutePath('/projekt'), asked)
}

it('der Worktree eines anderen Tickets zählt nicht, außer eine Session dieses Tickets arbeitet darin', async () => {
  expect(await ask(OTHER)).toBe(false)
  expect(await ask(OTHER, { sessions: [S1] })).toBe(true)
})

it('der Worktree, dessen Fassung gilt, zählt, gleich wem er gehört', async () => {
  expect(await ask(OTHER, { worktree: absolutePath(TREE) })).toBe(true)
})

it('das Feature aus einem Branch heißt wie sein Slug', async () => {
  expect(await ask({ kind: 'feature', feature: 'beta-zwei' })).toBe(true)
  expect(await ask({ kind: 'feature', feature: 'gamma' })).toBe(false)
})

it('verschweigt Git einen Worktree oder die Liste, ist offen, ob die Arbeit begann (worktree-management/36)', async () => {
  expect(await ask(OTHER, {}, true)).toBeUndefined()
})
