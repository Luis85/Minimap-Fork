import { describe, expect, it } from 'vitest'
import { isEmpty, rebase, withChange, type LocalDraft } from '@src/renderer/src/work-contexts/draft'

const a = '11111111-1111-4111-8111-111111111111'
const n = '33333333-3333-4333-8333-333333333333'
const empty: LocalDraft = { id: 'd', base: 1, operationId: 'o1', changes: [] }
const add = (text: string) => ({ kind: 'add', entry: { id: n, section: 'notes', text } }) as const

describe('Nutzerentwurf zu einem Arbeitsstand (Ticket 50)', () => {
  it('fasst Änderungen je Eintrag zusammen', () => {
    let draft = withChange(empty, add('x'))
    draft = withChange(draft, { kind: 'edit', id: n, text: 'y' })
    expect(draft.changes).toEqual([add('y')])
    expect(withChange(draft, { kind: 'remove', id: n }).changes).toEqual([])
    draft = withChange(draft, { kind: 'edit', id: a, text: '1' })
    draft = withChange(draft, { kind: 'remove', id: a })
    expect(draft.changes).toEqual([add('y'), { kind: 'remove', id: a }])
    expect(isEmpty(empty)).toBe(true)
    expect(isEmpty({ ...empty, title: 'T' })).toBe(false)
  })
  it('hebt nach bestätigter Änderung nur das auf die neue Revision, was seither dazukam', () => {
    const sent: LocalDraft = { ...empty, title: 'T', changes: [add('x'), { kind: 'edit', id: a, text: '1' }] }
    expect(rebase(sent, sent, 4, 'o2')).toEqual({ id: 'd', base: 4, operationId: 'o2', changes: [] })
    const later = { ...sent, title: 'T2', changes: [add('x2'), { kind: 'edit', id: a, text: '1' }] } as LocalDraft
    expect(rebase(later, sent, 4, 'o2')).toEqual({
      id: 'd',
      base: 4,
      operationId: 'o2',
      title: 'T2',
      changes: [{ kind: 'edit', id: n, text: 'x2' }]
    })
    // Gesendet angelegt, danach im Entwurf wieder entfernt.
    const removed = { ...sent, changes: [{ kind: 'edit', id: a, text: '1' }] } as LocalDraft
    expect(rebase(removed, sent, 4, 'o2').changes).toEqual([{ kind: 'remove', id: n }])
  })
})
