import { describe, expect, it, vi } from 'vitest'
import { currentIndex, ribbonGroups, type RibbonState } from '@src/renderer/src/frame/ribbon-entries'
import { de } from '@src/shared/i18n/de'
import { ribbonAreas } from '@src/shared/ribbon-areas'

const texts = de.sidebar.ribbon

function setup(patch: Partial<RibbonState> = {}) {
  const actions = { pick: vi.fn(), settings: vi.fn(), setExpanded: vi.fn() }
  const state: RibbonState = {
    host: { id: 'win32' },
    current: 'sessions',
    onSettings: false,
    expanded: true,
    narrow: false,
    counts: {},
    badges: {},
    focused: undefined,
    ...patch
  }
  const [areas, end] = ribbonGroups(texts, state, actions)
  return { areas: areas!.entries, end: end!.entries, actions }
}

describe('ribbonGroups: die Knöpfe des Ribbons (app-rahmen/65, technik/248)', () => {
  it('nennt jeden Bereich mit Symbol und markiert den gewählten', () => {
    const { areas } = setup()
    expect(areas.map(({ id }) => id)).toEqual(ribbonAreas.map(({ id }) => `ribbon-${id}`))
    const sessions = areas.find(({ id }) => id === 'ribbon-sessions')!
    expect(sessions).toMatchObject({ icon: 'cards', name: texts.areas.sessions, current: 'true' })
    expect(areas.filter(({ current }) => current)).toHaveLength(1)
  })

  it('trägt das Wort des Zählers in den Namen für Vorleser und die Zahl als Abzeichen', () => {
    const { areas } = setup({
      counts: { inbox: { text: '3 offen', spoken: true } },
      badges: { inbox: 12 }
    })
    const inbox = areas.find(({ id }) => id === 'ribbon-inbox')!
    expect(inbox.label).toBe(texts.areaLabel(texts.areas.inbox, '3 offen'))
    expect(inbox.badge).toBe('9+')
  })

  it('nennt das Kürzel eines Bereichs im Titel und für Vorleser, nur wo es eins gibt', () => {
    const { areas } = setup()
    const withKeys = areas.filter(({ keys }) => keys)
    expect(withKeys.length).toBeGreaterThan(0)
    for (const entry of withKeys) expect(entry.title).toMatch(new RegExp(`^${entry.name} \\(.+\\)$`))
    for (const entry of areas.filter(({ keys }) => !keys)) expect(entry.title).toBe(entry.name)
  })

  it('gibt den Tabstopp dem gewählten Bereich, mit Fokus dem fokussierten Knopf', () => {
    const chosen = setup()
    const all = [...chosen.areas, ...chosen.end]
    expect(all.filter(({ tabindex }) => tabindex === 0).map(({ id }) => id)).toEqual(['ribbon-sessions'])
    const focused = setup({ focused: ribbonAreas.length })
    expect([...focused.areas, ...focused.end].find(({ tabindex }) => tabindex === 0)?.id).toBe('ribbon-settings')
    expect(focused.end.map(({ index }) => index)).toEqual([ribbonAreas.length, ribbonAreas.length + 1])
  })

  it('löst Bereich, Einstellungen und Einklappen mit ihren Argumenten aus', () => {
    const { areas, end, actions } = setup()
    void areas[2]!.run()
    expect(actions.pick).toHaveBeenCalledWith(ribbonAreas[2]!.id, 2)
    void end[0]!.run()
    expect(actions.settings).toHaveBeenCalled()
    void end[1]!.run()
    expect(actions.setExpanded).toHaveBeenCalledWith(false)
  })

  it('beschriftet Ein-/Ausklappen nach dem Zustand und lässt es im schmalen Fenster weg', () => {
    expect(setup({ expanded: false }).end[1]).toMatchObject({ icon: 'right', name: texts.expand })
    expect(setup({ expanded: true }).end[1]).toMatchObject({ icon: 'left', name: texts.collapse })
    expect(setup({ narrow: true }).end.map(({ id }) => id)).toEqual(['ribbon-settings'])
  })

  it('markiert die Einstellungen als Seite, wenn sie offen sind', () => {
    expect(setup({ onSettings: true }).end[0]!.current).toBe('page')
    expect(setup().end[0]!.current).toBeUndefined()
  })
})

describe('currentIndex: die Stelle des gewählten Bereichs (technik/248)', () => {
  it('zählt in der Reihenfolge des Ribbons, ohne Bereich -1', () => {
    expect(currentIndex(ribbonAreas[3]!.id)).toBe(3)
    expect(currentIndex(undefined)).toBe(-1)
  })
})
