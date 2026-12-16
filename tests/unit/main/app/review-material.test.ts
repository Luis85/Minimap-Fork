import { it, expect, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { ticket } from '@tests/unit/builders'
import { reviewMaterial } from '@src/main/app/review-material'

const root = absolutePath('/app')
const item = ticket({
  worktree: '/tree',
  comments: 'Beurteilung',
  criteria: [{ checked: true, label: 'Fremdes Kriterium' }]
})
const original = {
  format: 1 as const,
  startedAt: 1,
  commit: 'b'.repeat(40),
  hash: 'old',
  path: item.path,
  title: 'Dialog',
  description: 'Speichern',
  criteria: ['Schließen'],
  sections: [],
  sources: []
}
const file = { path: 'a.ts', added: 1, deleted: 0, change: 'modified' as const, from: null }
const details = {
  ok: true as const,
  head: 'a'.repeat(40),
  files: [file, { ...file, path: item.path }],
  fileCount: 2,
  uncommitted: [],
  locked: false,
  ahead: 1,
  behind: 0,
  commits: []
}
const diff = {
  hunks: [{ header: '@@', lines: [{ kind: 'added' as const, old: null, new: 1, text: 'code change' }] }],
  binary: false
}
it('trennt Original und tatsächlichen Diff vom Urteil und den Häkchen der umsetzenden Session', async () => {
  const worktrees = { details: vi.fn(async () => details), reviewDiff: vi.fn(async () => diff) }
  const result = await reviewMaterial(root, item, original, worktrees)
  expect(result?.brief).toContain('Schließen')
  expect(result?.brief).toContain('code change')
  expect(result?.brief).not.toContain('Fremdes Kriterium')
  expect(result?.brief).not.toContain('Beurteilung')
  expect(worktrees.reviewDiff).toHaveBeenCalledTimes(1)
})
it('verweigert unvollständiges Prüfmaterial', async () => {
  const worktrees = { details: async () => details, reviewDiff: async () => ({ reason: 'too-large' as const }) }
  expect(await reviewMaterial(root, item, original, worktrees)).toBeUndefined()
  expect(await reviewMaterial(root, item, null, worktrees)).toBeUndefined()
})

it('liest erst die committeten, dann die offenen Dateien und lässt umbenannte Ticketdateien aus', async () => {
  const open = { path: 'b.ts', from: null, change: 'modified' as const, staging: 'unstaged' as const }
  const uncommitted = [
    { ...open, path: 'kopie.md', from: item.path },
    open,
    { ...open, path: '.minimap/workflow.json' }
  ]
  const worktrees = { details: async () => ({ ...details, uncommitted }), reviewDiff: vi.fn(async () => diff) }
  await reviewMaterial(root, item, original, worktrees)
  expect(worktrees.reviewDiff.mock.calls).toEqual([
    [root, { path: '/tree', source: 'committed', file: 'a.ts' }],
    [root, { path: '/tree', source: 'open', file: 'b.ts' }]
  ])
})
