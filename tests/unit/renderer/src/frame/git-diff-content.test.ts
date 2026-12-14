import { describe, expect, it } from 'vitest'
import { panes, single, split, type Content, type Layout } from '@src/renderer/src/frame/layout'
import { storable } from '@src/renderer/src/frame/layout-memory'
import { gitDiffOf, layoutOf, next } from '@src/renderer/src/frame/main-view'
import { paneFacts } from '@src/renderer/src/frame/pane-announcement'
import { paneShowing } from '@src/renderer/src/frame/pane-showing'
import type { View } from '@src/renderer/src/frame/view-history'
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

// Ein Klick auf eine weitere Datei zeigt ihren Diff im schon offenen Diff-Feld, statt
// für jede Datei ein neues Feld daneben zu legen.
describe('Ein weiterer Diff aus der Git-Leiste', () => {
  const p = (id: string) => id as PaneId
  const view = (layout: Layout): View => ({ kind: 'open', layout })
  const opened = (before: View, content: Content): Layout | undefined =>
    layoutOf(next(before, { type: 'open', content, edge: 'right' }, p('p9')))
  const contents = (layout: Layout | undefined) => layout && panes(layout).map(({ id, content }) => [id, content])

  it('steht im schon offenen Diff-Feld statt in einem neuen daneben', () => {
    const file: Content = { kind: 'file', path: 'a.md' }
    const layout = split(single(p('p1'), file), p('p1'), 'right', p('p2'), diff('x.md'))
    const after = opened(view({ ...layout, active: p('p1') }), diff('y.md'))
    expect(contents(after)).toEqual([
      ['p1', file],
      ['p2', diff('y.md')]
    ])
    expect(after?.active).toBe('p2')
  })

  it('lässt ein gesperrtes Diff-Feld stehen und öffnet daneben', () => {
    const after = opened(view(single(p('p1'), diff('x.md'), true)), diff('y.md'))
    expect(contents(after)).toEqual([
      ['p1', diff('x.md')],
      ['p9', diff('y.md')]
    ])
  })

  it('springt zu einem Diff, der schon in einem Feld steht', () => {
    const layout = split(single(p('p1'), diff('x.md')), p('p1'), 'right', p('p2'), diff('y.md'))
    const after = opened(view(layout), diff('x.md'))
    expect(contents(after)).toEqual([
      ['p1', diff('x.md')],
      ['p2', diff('y.md')]
    ])
    expect(after?.active).toBe('p1')
  })
})
