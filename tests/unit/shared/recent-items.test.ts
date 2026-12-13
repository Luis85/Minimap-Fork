import { describe, expect, it } from 'vitest'
import { RECENT_PER_KIND, withOpened, type RecentItem } from '@src/shared/recent-items'

const file = (id: string, openedAt: number): RecentItem => ({ kind: 'file', id, openedAt })

describe('withOpened', () => {
  it('setzt das Geöffnete nach vorn und nimmt sein altes Vorkommen heraus', () => {
    const items = [file('b.md', 2), file('a.md', 1)]
    expect(withOpened(items, file('a.md', 3))).toEqual([file('a.md', 3), file('b.md', 2)])
  })

  it('begrenzt nur die Art des Geöffneten', () => {
    const files = Array.from({ length: RECENT_PER_KIND }, (_, index) => file(`${index}.md`, index))
    const session: RecentItem = { kind: 'session', id: 's', openedAt: 0 }
    const next = withOpened([...files, session], file('neu.md', 99))
    expect(next.filter(({ kind }) => kind === 'file')).toHaveLength(RECENT_PER_KIND)
    expect(next[0]).toEqual(file('neu.md', 99))
    expect(next).toContainEqual(session)
    expect(next).not.toContainEqual(file(`${RECENT_PER_KIND - 1}.md`, RECENT_PER_KIND - 1))
  })
})
