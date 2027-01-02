// Die Ansicht „Features“ im Backlog (remote-control/325).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remotePaths } from '@src/shared/remote'
import type { RemoteFeature } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, narrow, openPage, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let fetched: ReturnType<typeof vi.fn<ReturnType<typeof fakeComputer>['fetch']>>
enableAutoUnmount(afterEach)
beforeEach(() => {
  // Mittags: Kurz nach Mitternacht hieße „vor 2 Std.“ schon „gestern“.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: new Date(2026, 11, 28, 12) })
  computer = fakeComputer()
  computer.state.pulls = true
  fetched = vi.fn(computer.fetch)
  vi.stubGlobal('fetch', fetched)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

const PROJECT = '00000000-0000-4000-8000-00000000000a'
const feature = (id: string, part: Partial<RemoteFeature> = {}): RemoteFeature => ({
  ...{ id, title: id, project: 'minimap', tickets: { open: 3, built: 0, human: 0 } },
  ...part
})
function fill(): void {
  computer.board.epics = ['Bau', 'Still'].map((id) => ({ id, project: 'minimap', title: id }))
  computer.board.features = [
    feature('Export', { epic: 'Bau', tickets: { open: 62, built: 4, human: 2 } }),
    feature('Suche', { epic: 'Bau', chat: 'waiting', waitingMs: 9_000_000, quietMs: 3_600_000 }),
    feature('Kosten', { epic: 'Bau' }),
    feature('Karten', { epic: 'Still' }),
    feature('Frei', { chat: 'running', quietMs: 7_200_000 })
  ]
  computer.addPull({ id: 'csv', number: 7, features: ['Export', 'Suche'], ci: 'failed', quietMs: 300_000 })
  computer.addPull({ id: 'pdf', number: 8, features: ['Export'], quietMs: 600_000 })
  computer.addPull({ id: 'groß', number: 9, features: ['Export', 'Suche', 'Kosten', 'Karten'], conflict: true })
  computer.addPull({ id: 'ohne', number: 10 })
}
const view = async (page: VueWrapper, name: 'work' | 'features'): Promise<void> => {
  await page.get('.master select[aria-label="Ansicht"]').setValue(name)
  await settle()
}
async function features(): Promise<VueWrapper> {
  fill()
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await view(page, 'features')
  return page
}
const text = (row: { text(): string }) => row.text().replace(/\s+/g, ' ')
/** Ohne den alten Stand, der darüber noch vergeht (354). */
const titles = (page: VueWrapper) =>
  page.findAll('.master .scroll:not([aria-hidden]) [data-slot=row-title]').map((row) => row.text())
const rowOf = (page: VueWrapper, title: string) =>
  page.findAll('.master [data-slot=row]').find((row) => row.get('[data-slot=row-title]').text() === title)!
/** Der Pfeil davor. */
const unfold = async (page: VueWrapper, title: string): Promise<void> => {
  await page.get(`.master [data-slot=fold][aria-label="Unter ${title}"]`).trigger('click')
  await settle()
}
const tap = async (page: VueWrapper, title: string): Promise<void> => {
  await rowOf(page, title).trigger('click')
  await settle()
}

describe('Umschalter', () => {
  it('steht als Erstes in der Reihe, und das Gerät merkt sich die Wahl', async () => {
    const page = await features()
    const names = () => page.findAll('.master .chips select').map((one) => one.attributes('aria-label'))
    expect(names()).toEqual(['Ansicht', 'Sortierung'])
    expect(page.findAll('.master select[aria-label="Sortierung"] option').map((one) => one.text())).toEqual([
      'Letzte Aktivität',
      'Meine Reihenfolge'
    ])
    page.unmount()
    const again = await openPage()
    await openTab(again, 'Backlog')
    expect(titles(again)[0]).toBe('Bau')
    await view(again, 'work')
    expect(titles(again)).toContain('ohne')
  })
  it('fragt nur in dieser Ansicht nach den Features', async () => {
    fill()
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    const asked = () => fetched.mock.calls.filter(([path]) => String(path) === remotePaths.pullFeatures).length
    expect(asked()).toBe(0)
    await view(page, 'features')
    expect(asked()).toBe(1)
  })
  it('lässt Stufe und Reihenfolge der anderen Ansicht, wie sie waren', async () => {
    fill()
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    await page.get('.master select[aria-label="Stufe"]').setValue('done')
    await view(page, 'features')
    expect(titles(page)[0]).toBe('Bau')
    await view(page, 'work')
    expect(page.get<HTMLSelectElement>('.master select[aria-label="Stufe"]').element.value).toBe('done')
  })
})

describe('Zeilen', () => {
  it('zeigen Epics, darunter Features, unten „Übergreifend“ und „Ohne Epic“', async () => {
    const page = await features()
    expect(titles(page)).toEqual(['Bau', 'Export', 'Suche', 'Still', 'Übergreifend', 'groß', 'Ohne Epic', 'Frei'])
    expect(text(rowOf(page, 'Still'))).toBe('Still1 Feature')
    expect(text(rowOf(page, 'groß'))).toContain('4 Features')
  })
  it('nennen am Feature Arbeit, offene Tickets, Aktivität und höchstens eine Besonderheit', async () => {
    const page = await features()
    expect(text(rowOf(page, 'Export'))).toMatch(/^Export2 in Arbeit62 offenvor 5 Min\. ?1 braucht dich$/)
    expect(text(rowOf(page, 'Frei'))).toMatch(/^Frei3 offenvor 2 Std\. ?Team arbeitet$/)
    computer.pulls.rows = computer.pulls.rows.filter(({ id }) => id !== 'csv')
    await settle(15_000)
    expect(text(rowOf(page, 'Suche'))).toContain('Chat wartet auf deine Antwort')
  })
  it('klappen auf und holen auf Wunsch die übrigen Features dazu', async () => {
    const page = await features()
    await unfold(page, 'Export')
    expect(titles(page).slice(0, 5)).toEqual(['Bau', 'Export', 'csv', 'pdf', 'Suche'])
    await click(page, '1 weitere anzeigen')
    expect(titles(page)).toContain('Kosten')
    await click(page, 'Weniger anzeigen')
    expect(titles(page)).not.toContain('Kosten')
  })
  it('nennen zugeklappt, wie viel darunter dich braucht, mit eigenem Stand für „Alles zuklappen“', async () => {
    const page = await features()
    await click(page, 'Alles zuklappen')
    expect(titles(page)).toEqual(['Bau', 'Still', 'Übergreifend', 'Ohne Epic'])
    expect(text(rowOf(page, 'Bau'))).toMatch(/^Bau3 Features ?2 darunter brauchen dich$/)
    expect(text(rowOf(page, 'Übergreifend'))).toMatch(/^Übergreifend1 in Arbeit ?1 darunter braucht dich$/)
    await view(page, 'work')
    expect(titles(page)).toHaveLength(4)
    await view(page, 'features')
    await click(page, 'Wieder aufklappen')
    expect(titles(page)).toContain('Export')
  })
})

it('zeigt mit „Braucht dich“ nur diese Features, das am längsten Wartende zuerst, so viele, wie dort steht', async () => {
  const page = await features()
  await click(page, 'Braucht dich · 2')
  expect(titles(page)).toEqual(['Suche', 'Export'])
  computer.board.features = [feature('Export', { epic: 'Bau' })]
  computer.pulls.rows = []
  computer.addPull({ id: 'pdf', features: ['Export'] })
  await settle(15_000)
  expect(titles(page)).toEqual(['Bau', 'Export'])
})

it('öffnet Arbeit mit einem Tipp und kehrt zu genau der Zeile zurück, von der man kam', async () => {
  narrow()
  const page = await features()
  await unfold(page, 'Export')
  await unfold(page, 'Suche')
  const same = () => page.findAll('.master [data-slot=row]').filter((row) => text(row).startsWith('csv'))
  expect(same()).toHaveLength(2)
  await same()[1]!.trigger('click')
  await settle()
  expect(page.get('.view').text()).toContain('csv')
  await click(page, 'Zurück')
  expect(document.activeElement).toBe(same()[1]!.element)
})

it('sagt, wenn sich die Features nicht lesen lassen, und die Arbeit bleibt da', async () => {
  computer.addPull({ id: 'csv' })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await view(page, 'features')
  expect(page.get('.master [role=alert]').text()).toContain('Features nicht lesbar')
  await view(page, 'work')
  expect(titles(page)).toEqual(['csv'])
})

describe('Ein geöffnetes Feature (326)', () => {
  const heads = (page: VueWrapper) => page.findAll('.view h2').map((one) => one.text())
  const inside = (page: VueWrapper) => page.findAll('.view [data-slot=row-title]').map((one) => one.text())
  async function opened(): Promise<VueWrapper> {
    narrow()
    computer.state.start = true
    computer.add({ id: 'frage', title: 'Wie suchen?', status: 'needs-you', quietMs: 60_000 })
    computer.add({ id: 'alt', title: 'Suche entworfen', quietMs: 90_000 })
    const page = await features()
    computer.board.features = computer.board.features!.map((one) =>
      one.id === 'Suche'
        ? { ...one, chats: ['frage', 'fort', 'alt'], text: 'Findet alles.', tickets: { open: 5, built: 7, human: 2 } }
        : one
    )
    await settle(15_000)
    await tap(page, 'Suche')
    return page
  }

  it('zeigt zuerst, was dich braucht, dann Arbeit, Chats, Tickets, „Betroffen von“ und die Beschreibung', async () => {
    computer.addPull({ id: 'index', number: 3, features: ['Suche'] })
    const page = await opened()
    expect(page.get('.view h1').text()).toBe('Suche')
    expect(page.get('.view header').text()).toContain('Bau')
    expect(page.get('.view [data-slot=need]').text()).toContain('Chat wartet auf deine Antwort')
    expect(heads(page)).toEqual([
      ...['Braucht dich', 'Außerdem in Arbeit', 'Chats', 'Tickets', 'Betroffen von', 'Beschreibung']
    ])
    expect(inside(page)).toEqual(['csv', 'index', 'Wie suchen?', 'Suche entworfen', 'groß'])
    expect(page.findAll('.view [data-slot=fact]').map((one) => one.text())).toEqual([
      ...['Offen5', 'Gebaut, zur Prüfung7', 'Warten auf einen Menschen2']
    ])
    await click(page, 'Antworten')
    expect(page.get('.view h1').text()).toBe('Wie suchen?')
    await click(page, 'Zurück')
    expect(page.get('.view h1').text()).toBe('Suche')
  })

  it('lässt weg, was leer ist', async () => {
    narrow()
    fill()
    computer.board.features!.push(feature('Leer', { epic: 'Bau', tickets: { open: 0, built: 0, human: 0 } }))
    const page = await pairedPage()
    await openTab(page, 'Backlog')
    await view(page, 'features')
    await click(page, '2 weitere anzeigen')
    await tap(page, 'Leer')
    expect(heads(page)).toEqual([])
    expect(page.find('.view [data-slot=need]').exists()).toBe(false)
  })

  it('führt aus seiner Arbeit zurück zu ihm und aus ihm zu seiner Zeile', async () => {
    const page = await opened()
    const csv = () => page.findAll('.view [data-slot=row]').find((row) => text(row).startsWith('csv'))!
    await csv().trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toBe('csv')
    await click(page, 'Zurück')
    expect(page.get('.view h1').text()).toBe('Suche')
    expect(document.activeElement).toBe(csv().element)
    await click(page, 'Zurück')
    expect(document.activeElement).toBe(rowOf(page, 'Suche').element)
  })

  it('steht nach dem Neuladen wieder da', async () => {
    const page = await opened()
    page.unmount()
    const again = await openPage()
    await settle()
    expect(again.get('.view h1').text()).toBe('Suche')
  })

  it('sagt, wenn es das Feature nicht mehr gibt, aber nicht schon, wenn die Liste einmal fehlt', async () => {
    const page = await opened()
    const all = computer.board.features!
    computer.board.features = undefined as never
    await settle(15_000)
    expect(page.get('.view h1').text()).toBe('Suche')
    computer.board.features = all.filter(({ id }) => id !== 'Suche')
    await settle(15_000)
    await settle(2_000)
    expect(page.find('.view h1').exists()).toBe(false)
    expect(page.text()).toContain('Dieses Feature gibt es nicht mehr')
  })

  it('beginnt über „⋯“ einen Chat, an dem es hängt, auch aus der Liste', async () => {
    computer.projects.push({ id: PROJECT, name: 'minimap' })
    const page = await opened()
    const begin = async (at: string) => {
      const menu = page.get(`${at} [aria-label="Aktionen: Suche"]`)
      await menu.trigger('pointerdown', { button: 0, pointerType: 'mouse' })
      await menu.trigger('click')
      await settle()
      const item = [...document.querySelectorAll<HTMLElement>('[role=menuitem]')].find((one) =>
        one.textContent?.includes('Chat beginnen')
      )
      item!.click()
      await settle()
    }
    await begin('.view')
    expect(page.get('.view h1').text()).toBe('Neue Session')
    expect(page.get('.view').text()).toContain('Suche')
    await click(page, 'Zurück')
    expect(page.get('.view h1').text()).toBe('Suche')
    await click(page, 'Zurück')
    await begin('.master')
    expect(page.get('.view h1').text()).toBe('Neue Session')
  })
})

describe('Rangfolge (327)', () => {
  const rows = (page: VueWrapper) => page.findAll('.master ul > li:not([data-slot=gap])')
  const ranked = () => computer.sent.filter(({ path }) => path === remotePaths.rank).map(({ body }) => body)
  const note = (page: VueWrapper) => page.find('.master [role=status].line-clamp-4')
  const word = 'Rangfolge geändert. Gilt auch am Rechner und für den Autopiloten.'
  const finger = (type: string, clientY: number) =>
    new PointerEvent(type, {
      ...{ bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'touch', clientX: 100 },
      clientY
    })
  /** Zieht die Zeile mit diesem Titel auf die Höhe der Zeile `to`; jede ist 60 px hoch. */
  async function pullTo(page: VueWrapper, title: string, to: number): Promise<void> {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const at = rows(page).findIndex(({ element }) => element === this)
      return at < 0 ? new DOMRect(0, 0, 390, 900) : new DOMRect(0, at * 60, 390, 60)
    })
    const from = titles(page).indexOf(title)
    rowOf(page, title).element.dispatchEvent(finger('pointerdown', from * 60 + 30))
    await vi.advanceTimersByTimeAsync(500)
    document.dispatchEvent(finger('pointermove', to * 60 + 30))
    document.dispatchEvent(finger('pointerup', to * 60 + 30))
    await settle()
    vi.restoreAllMocks()
  }
  async function own(control = true): Promise<VueWrapper> {
    narrow()
    computer.state.control = control
    const page = await features()
    await page.get('.master select[aria-label="Sortierung"]').setValue('own')
    await settle()
    return page
  }
  const menuOf = async (page: VueWrapper, at: string, title: string): Promise<HTMLElement[]> => {
    const menu = page.find(`${at} [aria-label="Aktionen: ${title}"]`)
    if (!menu.exists()) return []
    await menu.trigger('pointerdown', { button: 0, pointerType: 'mouse' })
    await menu.trigger('click')
    await settle()
    return [...document.querySelectorAll<HTMLElement>('[role=menuitem]')]
  }

  it('zieht ein Feature in seinem Epic, sagt, für wen es gilt, und nimmt es zurück', async () => {
    const page = await own()
    expect(titles(page)).toEqual(['Bau', 'Export', 'Suche', 'Still', 'Übergreifend', 'groß', 'Ohne Epic', 'Frei'])
    await pullTo(page, 'Suche', 0)
    expect(titles(page).slice(0, 3)).toEqual(['Bau', 'Suche', 'Export'])
    const move = { project: 'offen minimap', kind: 'feature', id: 'Suche' }
    expect(ranked()).toEqual([{ ...move, spot: { how: 'before', at: 'Export' }, revision: 'r1' }])
    expect(note(page).text()).toBe(word)
    await click(page, 'Rückgängig')
    expect(titles(page).slice(0, 3)).toEqual(['Bau', 'Export', 'Suche'])
    expect(ranked().at(-1)).toEqual({ ...move, spot: { how: 'back' }, revision: 'r2' })
    expect(note(page).text()).toBe('Rückgängig gemacht')
  })

  it('zieht ein Epic mit allem darunter zwischen Epics, nie unter „Übergreifend“', async () => {
    const page = await own()
    await pullTo(page, 'Bau', 9)
    expect(titles(page)).toEqual(['Still', 'Bau', 'Export', 'Suche', 'Übergreifend', 'groß', 'Ohne Epic', 'Frei'])
    expect(ranked()).toMatchObject([{ kind: 'epic', id: 'Bau', spot: { how: 'after', at: 'Still' } }])
  })

  it('hebt „Übergreifend“, „Ohne Epic“, was darunter steht und Arbeit unter einem Feature nicht an', async () => {
    const page = await own()
    await unfold(page, 'Export')
    for (const title of ['Übergreifend', 'groß', 'Ohne Epic', 'Frei', 'csv']) await pullTo(page, title, 1)
    expect(ranked()).toEqual([])
    expect(note(page).exists()).toBe(false)
  })

  it('überschreibt nichts, was sich am Rechner änderte, und zeigt danach dessen Rangfolge; auch bei „Rückgängig“', async () => {
    const page = await own()
    computer.ranks.revision = 7
    computer.board.features = computer.board.features!.toReversed()
    await pullTo(page, 'Suche', 0)
    expect(note(page).text()).toMatch(/^Am Rechner hat sich inzwischen etwas geändert/)
    expect(titles(page).slice(0, 3)).toEqual(['Bau', 'Suche', 'Export'])
    expect(page.findAll('button').some((one) => one.text() === 'Rückgängig')).toBe(false)
    await pullTo(page, 'Export', 0)
    expect(note(page).text()).toBe(word)
    computer.ranks.revision = 20
    await click(page, 'Rückgängig')
    expect(note(page).text()).toMatch(/^Am Rechner hat sich inzwischen etwas geändert/)
    expect(titles(page).slice(0, 3)).toEqual(['Bau', 'Export', 'Suche'])
  })

  it('ist ohne das Recht zu steuern nur zu lesen', async () => {
    const page = await own(false)
    await pullTo(page, 'Suche', 0)
    expect(ranked()).toEqual([])
    expect(await menuOf(page, '.master', 'Suche')).toEqual([])
  })

  it('bietet „Nach ganz oben“ an Feature und Epic, aus jeder Sortierung; danach ist die Rangfolge zu sehen', async () => {
    const page = await own()
    const words = async (title: string) => (await menuOf(page, '.master', title)).map((one) => one.textContent?.trim())
    expect(await words('Bau')).toEqual([])
    expect(await words('Export')).toEqual([])
    await page.get('.master select[aria-label="Sortierung"]').setValue('activity')
    await settle()
    const [top, ...rest] = await menuOf(page, '.master', 'Still')
    expect([top?.textContent?.trim(), rest.length]).toEqual(['Nach ganz oben', 0])
    top!.click()
    await settle()
    expect(titles(page).slice(0, 2)).toEqual(['Still', 'Bau'])
    expect(page.get<HTMLSelectElement>('.master select[aria-label="Sortierung"]').element.value).toBe('own')
    await click(page, 'Rückgängig')
    expect(page.get<HTMLSelectElement>('.master select[aria-label="Sortierung"]').element.value).toBe('activity')
  })

  it('bietet es auch am geöffneten Feature und sagt es dort', async () => {
    const page = await own()
    await tap(page, 'Suche')
    const [top] = await menuOf(page, '.view', 'Suche')
    top!.click()
    await settle()
    expect(page.get('.view [role=status].line-clamp-4').text()).toBe(word)
    expect(ranked()).toMatchObject([{ id: 'Suche', spot: { how: 'top' } }])
  })

  it('sagt nach langem Druck in „Letzte Aktivität“, wo Ziehen geht', async () => {
    const page = await own()
    await page.get('.master select[aria-label="Sortierung"]').setValue('activity')
    await settle()
    await pullTo(page, 'Suche', 0)
    expect(note(page).text()).toBe('Ziehen geht in „Meine Reihenfolge“.')
    expect(ranked()).toEqual([])
  })
})
