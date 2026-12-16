import { describe, expect, it } from 'vitest'
import { single, split, type Content } from '@src/renderer/src/frame/layout'
import { storable } from '@src/renderer/src/frame/layout-memory'
import { gitDiffOf } from '@src/renderer/src/frame/main-view'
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
