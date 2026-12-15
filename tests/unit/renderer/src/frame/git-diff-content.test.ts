import { describe, expect, it } from 'vitest'
import { single, split, type Content } from '@src/renderer/src/frame/layout'
import { storable } from '@src/renderer/src/frame/layout-memory'
import { gitDiffOf, overviewWorktreeOf, worktreeDiffOf } from '@src/renderer/src/frame/main-view'
import { paneFacts } from '@src/renderer/src/frame/pane-announcement'
import { paneShowing } from '@src/renderer/src/frame/pane-showing'
import type { PaneId } from '@src/shared/pane'

// Der Diff einer Datei aus der Git-Leiste in einem Feld (git/06): ein eigener Inhalt, nie gemerkt.
const HASH = 'a'.repeat(40)
const diff = (path: string, hash = HASH): Content => ({
  kind: 'gitDiff',
  target: { kind: 'commit', hash, path, from: null }
})
const working: Content = { kind: 'gitDiff', target: { kind: 'staged', path: 'x.md', from: null } }

describe('Diff der Git-Leiste als Inhalt eines Feldes (git/06)', () => {
  it('steht höchstens einmal: dasselbe Ziel findet sein Feld, ein anderes nicht', () => {
    const layout = split(single('p1' as PaneId, diff('x.md')), 'p1' as PaneId, 'right', 'p2' as PaneId, working)
    expect(paneShowing(layout, diff('x.md'))?.id).toBe('p1')
    expect(paneShowing(layout, working)?.id).toBe('p2')
    expect(paneShowing(layout, diff('x.md', 'b'.repeat(40)))).toBeUndefined()
    expect(
      paneShowing(layout, { kind: 'gitDiff', target: { kind: 'unstaged', path: 'x.md', from: null } })
    ).toBeUndefined()
  })

  it('wird nicht gemerkt; die Kopfzeile nennt den Namen der Datei', () => {
    expect(storable(diff('docs/x.md'))).toBe(false)
    expect(gitDiffOf(diff('docs/x.md'))?.target.path).toBe('docs/x.md')
    expect(gitDiffOf({ kind: 'file', path: 'x' })).toBeUndefined()
    const none = () => ({ title: '', status: '' })
    expect(paneFacts(diff('docs/x.md'), { session: none, shell: none, worktree: () => '' }, 'leer')).toEqual({
      title: 'x.md',
      status: ''
    })
  })
})

describe('Diff aus der Ansicht eines Worktrees als Inhalt eines Feldes (worktree-management/30)', () => {
  const inWorktree = (path: string, worktree: string | null = '/wt'): Content => ({
    kind: 'worktreeDiff',
    target: { worktree, comparison: { kind: 'uncommitted' }, path }
  })

  it('steht je Worktree, Vergleich und Datei höchstens einmal und wird nicht gemerkt', () => {
    const layout = single('p1' as PaneId, inWorktree('docs/x.md'))
    expect(paneShowing(layout, inWorktree('docs/x.md'))?.id).toBe('p1')
    expect(paneShowing(layout, inWorktree('docs/x.md', null))).toBeUndefined()
    expect(
      paneShowing(layout, {
        kind: 'worktreeDiff',
        target: { worktree: '/wt', comparison: { kind: 'branch' }, path: 'docs/x.md' }
      })
    ).toBeUndefined()
    expect(storable(inWorktree('docs/x.md'))).toBe(false)
    expect(worktreeDiffOf(inWorktree('docs/x.md'))?.target.path).toBe('docs/x.md')
    expect(worktreeDiffOf(working)).toBeUndefined()
    const none = () => ({ title: '', status: '' })
    expect(paneFacts(inWorktree('docs/x.md'), { session: none, shell: none, worktree: () => '' }, 'leer').title).toBe(
      'x.md'
    )
  })

  it('unter einem Overlay bleibt die Ansicht des Worktrees die der Übersicht', () => {
    const worktree = { kind: 'worktree' as const, path: null }
    const layout = single('p1' as PaneId, inWorktree('x.md'))
    expect(overviewWorktreeOf(worktree)).toEqual({ path: null })
    expect(overviewWorktreeOf({ kind: 'detail', layout, under: worktree })).toEqual({ path: null })
    expect(overviewWorktreeOf({ kind: 'detail', layout })).toBeUndefined()
    expect(overviewWorktreeOf({ kind: 'grid' })).toBeUndefined()
  })
})
