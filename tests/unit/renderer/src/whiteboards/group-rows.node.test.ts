import { describe, expect, it } from 'vitest'
import { groupRows, viewKey, viewOfKey } from '@src/renderer/src/whiteboards/group-rows'

/** Der Abschnitt Gruppen der Seitenleiste (whiteboards/04). */

const groups = [
  { id: 'g-produkt', name: 'Produkt' },
  { id: 'g-konzept', name: 'Konzeption', parent: 'g-produkt' },
  { id: 'g-recherche', name: 'Recherche', parent: 'g-konzept' },
  { id: 'g-leer', name: 'Archivideen' }
]
const boards = [
  { archived: false, group: 'g-konzept' },
  { archived: false, group: 'g-recherche' },
  { archived: true, group: 'g-konzept' },
  { archived: false }
]
const words = {
  ungrouped: 'Ohne Gruppe',
  count: (count: number) => `${count} Whiteboards`,
  expand: (name: string) => `${name} aufklappen`,
  collapse: (name: string) => `${name} zuklappen`
}

describe('groupRows', () => {
  it('zeigt den Baum mit Einzug, Pfeilen nur an Zweigen, leeren Gruppen und „Ohne Gruppe“ zuletzt', () => {
    const rows = groupRows({ groups, boards, collapsed: new Set(), current: 'g-konzept' }, words)

    expect(rows.map((row) => [row.key, row.depth ?? 0, row.meta, row.expanded])).toEqual([
      ['group:g-leer', 0, '0', undefined],
      ['group:g-produkt', 0, '0', true],
      ['group:g-konzept', 1, '1', true],
      ['group:g-recherche', 2, '1', undefined],
      ['ungrouped', 0, '1', undefined]
    ])
    expect(rows.filter((row) => row.current).map((row) => row.key)).toEqual(['group:g-konzept'])
    expect(rows[1]).toMatchObject({ toggleLabel: 'Produkt zuklappen', spokenMeta: '0 Whiteboards' })
  })

  it('lässt unter einem zugeklappten Zweig die Nachfahren weg', () => {
    const rows = groupRows({ groups, boards, collapsed: new Set(['g-produkt']), current: undefined }, words)

    expect(rows.map((row) => row.key)).toEqual(['group:g-leer', 'group:g-produkt', 'ungrouped'])
    expect(rows[1]).toMatchObject({ expanded: false, toggleLabel: 'Produkt aufklappen' })
  })
})

describe('viewKey und viewOfKey', () => {
  it('trennen Gruppen von den festen Ansichten', () => {
    expect(viewKey('all')).toBe('all')
    expect(viewKey('g1')).toBe('group:g1')
    expect(viewOfKey('group:g1')).toBe('g1')
    expect(viewOfKey('ungrouped')).toBe('ungrouped')
    expect(viewOfKey('group:')).toBeUndefined()
    expect(viewOfKey('fremd')).toBeUndefined()
  })
})
