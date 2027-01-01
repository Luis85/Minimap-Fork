// Das Backlog nach Features (remote-control/325).
import { describe, expect, it } from 'vitest'
import {
  featureBacklog,
  featureFoldState,
  featureLines,
  foldedFeatures,
  needingBelow,
  toggledLine,
  toggledRest
} from '@src/renderer/src/phone/pulls/feature-tree'
import type { TreeFolds } from '@src/renderer/src/phone/tree-list'
import type { RemoteFeature, RemotePull } from '@src/shared/remote/pulls'

const pull = (id: string, features: string[] = [], part: Partial<RemotePull> = {}): RemotePull => ({
  ...{ id, title: id, project: 'minimap', stage: null, draft: true, review: false, blocked: false, blockers: [] },
  features,
  ...part
})
const feature = (id: string, epic?: string, part: Partial<RemoteFeature> = {}): RemoteFeature => ({
  ...{ id, title: id, project: 'minimap', tickets: { open: 1, built: 0, human: 0 } },
  ...(epic && { epic }),
  ...part
})
const epics = ['bau', 'wege', 'still'].map((id) => ({ id, project: 'minimap', title: id }))
const none: TreeFolds = { shut: [] }

function nameOf(item: ReturnType<typeof featureLines>[number]['item']): string {
  if (item.kind === 'group') return `${typeof item.of === 'string' ? item.of : item.of.title} (${item.count})`
  if (item.kind === 'rest') return item.shown ? 'weniger' : `${item.count} weitere`
  if (item.kind === 'pull') return item.pull.id + (item.spans ? ` an ${item.spans}` : '')
  return item.feature.id
}
function lines(pulls: RemotePull[], features: RemoteFeature[], marks = none, waiting?: true, sort?: 'own') {
  const rows = featureLines(featureBacklog(pulls, epics, features), marks, waiting, sort)
  return rows.map((row) => {
    const { item, depth, shut } = row
    return `${'-'.repeat(depth)}${nameOf(item)}${shut ? ' zu' : ''}`
  })
}

describe('Ordnung', () => {
  const features = [
    ...[feature('a', 'bau'), feature('b', 'bau'), feature('c', 'wege'), feature('d', 'still')],
    feature('frei')
  ]
  it('stehen Epics nach Aktivität, zuletzt „Übergreifend“ und „Ohne Epic“, auch wenn dort zuletzt etwas geschah', () => {
    const pulls = [
      pull('p', ['a'], { quietMs: 9 }),
      pull('q', ['c'], { quietMs: 5 }),
      pull('r', ['frei'], { quietMs: 1 }),
      pull('s', ['a', 'b', 'c', 'd'], { quietMs: 0 })
    ]
    expect(lines(pulls, features)).toEqual([
      'wege (1)',
      '-c zu',
      'bau (2)',
      '-a zu',
      '-1 weitere',
      'still (1) zu',
      'across (1)',
      '-s an 4',
      'loose (1)',
      '-frei zu'
    ])
  })
  it('zeigt übrige Features auf Wunsch, und ihre Zeile bietet dann das Gegenteil', () => {
    const more = toggledRest(none, 'epic/minimap/bau')
    expect(lines([pull('p', ['a'], { quietMs: 9 })], features, more).slice(0, 4)).toEqual([
      'bau (2)',
      '-a zu',
      '-b',
      '-weniger'
    ])
    expect(toggledRest(more, 'epic/minimap/bau').shut).toEqual([])
  })
  it('hält gleiche Kennungen aus zwei Projekten auseinander', () => {
    const other = { ...feature('a'), project: 'shop' }
    const { groups } = featureBacklog([pull('p', ['a'], { project: 'shop' })], [], [feature('a'), other])
    expect(groups[0]?.features.map(({ pulls }) => pulls.length)).toEqual([0, 1])
  })
})

describe('Aktiv ist ein Feature', () => {
  const at = (pulls: RemotePull[], part: Partial<RemoteFeature> = {}) => lines(pulls, [feature('a', 'bau', part)])
  it.each([
    ['mit offener Arbeit', [pull('p', ['a'])], {}, true],
    ['mit einem Chat daran', [], { chat: 'running' as const }, true],
    ['mit einem Chat, der auf dich wartet', [], { chat: 'waiting' as const }, true],
    ['mit dem Autopiloten an seiner Arbeit', [pull('p', ['a'], { handover: 'running' })], {}, true],
    [
      'nicht wegen offener Tickets oder früherer Chats',
      [],
      { tickets: { open: 9, built: 9, human: 9 }, quietMs: 1 },
      false
    ]
  ])('%s', (_name, pulls, part, active) => {
    expect(at(pulls, part)[0]).toBe(active ? 'bau (1)' : 'bau (1) zu')
    expect(at(pulls, part).some((line) => line.startsWith('-a'))).toBe(active)
  })
})

describe('Arbeit an mehreren Features', () => {
  const four = ['a', 'b', 'c', 'd'].map((id) => feature(id, 'bau'))
  const open = { shut: ['a', 'b', 'c', 'd'].map((id) => `open:feature/minimap/${id}`) }
  it('steht ohne Feature oder mit einem unbekannten nur unter „Arbeit“', () => {
    expect(lines([pull('p'), pull('q', ['weg'])], four)).toEqual(['bau (4) zu'])
  })
  it('steht unter jedem, bis zu dreien', () => {
    expect(lines([pull('p', ['a', 'a', 'b', 'c'])], four, open)).toEqual([
      ...['bau (4)', '-a', '--p', '-b', '--p', '-c', '--p', '-1 weitere']
    ])
    expect(lines([pull('p', ['a'])], four, open)).toEqual(['bau (4)', '-a', '--p', '-3 weitere'])
  })
  it('steht ab vieren einmal und macht keines aktiv; unbekannte zählen nicht mit', () => {
    expect(lines([pull('p', ['a', 'b', 'c', 'd', 'weg'])], four, open)).toEqual(['bau (4) zu', 'across (1)', '-p an 4'])
    expect(lines([pull('p', ['a', 'b', 'c', 'weg'])], four)).not.toContain('across (1)')
  })
})

describe('„Braucht dich“', () => {
  const failed = { ci: 'failed' as const }
  it('gilt für Arbeit und für Chats ohne Pull Request, das am längsten Wartende zuerst, ohne Epics', () => {
    const features = [
      feature('arbeit', 'bau'),
      feature('chat', undefined, { chat: 'waiting', waitingMs: 50, quietMs: 1 }),
      feature('läuft', 'bau', { chat: 'running', quietMs: 90 }),
      feature('tickets', 'wege', { tickets: { open: 30, built: 0, human: 0 } })
    ]
    const pulls = [pull('p', ['arbeit'], { ...failed, quietMs: 20 }), pull('q', ['arbeit', 'läuft'], { quietMs: 99 })]
    expect(lines(pulls, features, none, true)).toEqual(['chat', 'arbeit zu'])
    const opened = { shut: ['open:feature/minimap/arbeit'] }
    expect(lines(pulls, features, opened, true)).toEqual(['chat', 'arbeit', '-p', '-q'])
  })
  it('nennt an Zugeklapptem, wie viele darunter dich brauchen, unter „Übergreifend“ die Arbeit', () => {
    const features = ['a', 'b', 'c', 'd'].map((id) => feature(id, id === 'd' ? undefined : 'bau'))
    const pulls = [
      ...[pull('p', ['a', 'b'], failed), pull('q', ['a'], failed), pull('r', ['c'])],
      pull('s', ['a', 'b', 'c', 'd'], failed)
    ]
    const rows = featureLines(
      featureBacklog(pulls, epics, features),
      { shut: ['epic/minimap/bau', 'across'] },
      undefined
    )
    expect(rows.map((row) => [row.item.id, needingBelow(row)])).toEqual([
      ['epic/minimap/bau', 2],
      ['across', 1],
      ['loose', 0]
    ])
  })
})

describe('Zuklappen', () => {
  const backlog = featureBacklog([pull('p', ['a'])], epics, [feature('a', 'bau'), feature('d', 'still')])
  it('merkt sich nur, was von der Vorgabe abweicht', () => {
    const opened = toggledLine(backlog, none, 'feature/minimap/a')
    expect(opened.shut).toEqual(['open:feature/minimap/a'])
    expect(toggledLine(backlog, opened, 'feature/minimap/a').shut).toEqual([])
    expect(toggledLine(backlog, none, 'epic/minimap/bau').shut).toEqual(['epic/minimap/bau'])
    expect(toggledLine(backlog, none, 'epic/minimap/still').shut).toEqual(['open:epic/minimap/still'])
  })
  it('klappt alles zu und danach wieder auf, was offen war', () => {
    const before = toggledLine(backlog, none, 'feature/minimap/a')
    const all = foldedFeatures(backlog, before)
    expect(featureFoldState(backlog, all)).toBe('shut')
    expect(foldedFeatures(backlog, all).shut).toEqual(before.shut)
  })
  it('klappt jedes Epic auf, wenn von Anfang an alles zu war', () => {
    const still = featureBacklog([], epics, [feature('d', 'still')])
    expect(featureFoldState(still, none)).toBe('shut')
    expect(foldedFeatures(still, none)).toEqual({ shut: ['open:epic/minimap/still'] })
    expect(featureFoldState(featureBacklog([], [], []), none)).toBe('none')
  })
})

it('stehen in „Meine Reihenfolge“ wie am Rechner, auch dazugeholte an ihrem Platz; Arbeit bleibt nach Aktivität (327)', () => {
  const features = [feature('a', 'bau'), feature('still', 'bau'), feature('b', 'bau'), feature('c', 'wege')]
  const pulls = [
    pull('alt', ['a'], { quietMs: 9 }),
    pull('neu', ['a'], { quietMs: 8 }),
    pull('q', ['b'], { quietMs: 5 }),
    pull('r', ['c'], { quietMs: 1 }),
    pull('s', ['a', 'b', 'c', 'still'], { quietMs: 0 })
  ]
  const marks = { shut: ['more:epic/minimap/bau', 'open:feature/minimap/a'] }
  expect(lines(pulls, features, marks, undefined, 'own')).toEqual([
    ...['bau (3)', '-a', '--neu', '--alt', '-still', '-b zu', '-weniger', 'wege (1)', '-c zu', 'across (1)', '-s an 4']
  ])
})
