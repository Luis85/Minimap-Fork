import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { browser } from '@src/shared/contract/browser'
import { emptyGuest, type GuestState } from '@src/shared/browser'
import { surfaceOf } from '@src/renderer/src/browser/tabs'
import { useBrowserTabsStore } from '@src/renderer/src/stores/browser-tabs'
import { useViewStore } from '@src/renderer/src/stores/view'
import { fakeApi } from '../../../api-module'

const dev = { kind: 'url', origin: 'http://localhost:5173', route: '/kunden' } as const
const file = { kind: 'file', path: 'docs/clickdummy.html' } as const

let epoch = 0
function answerOpen(reason?: 'blocked-origin' | 'failed' | 'limit') {
  fakeApi().answer(browser.openTab, () => (reason ? { reason } : { documentEpoch: ++epoch }))
  fakeApi().answer(browser.navigate, () => (reason ? { reason } : { documentEpoch: ++epoch }))
}

let seq = 0
const guest = (tabId: string, change: Partial<GuestState>) =>
  fakeApi().emit('browser.snapshotChanged', { seq: ++seq, guest: { ...emptyGuest(tabId), ...change } })

beforeEach(() => {
  setActivePinia(createPinia())
  fakeApi().answer(browser.restore, () => ({ tabs: [], active: 0, draft: null }))
  fakeApi().answer(browser.closeTab, () => undefined)
})

describe('Browser-Tabs des Studios', () => {
  it('öffnet eine Quelle als Tab, zeigt das Studio und merkt sich die Tabs', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev, { prototypeId: 'pr-1' })
    expect(useViewStore().page).toBe('studio')
    expect(store.tabs).toHaveLength(1)
    // Mit Prototyp: Seine Session bestimmt die Wurzel einer Datei (S12, design-studio/11).
    expect(fakeApi().browser.openTab).toHaveBeenCalledWith({ tabId: store.activeId, source: dev, prototypeId: 'pr-1' })
    expect(fakeApi().browser.save).toHaveBeenLastCalledWith({
      tabs: [{ source: dev, prototypeId: 'pr-1', viewport: { preset: 'fit' } }],
      active: 0,
      draft: null
    })
  })

  it('kehrt nach der Chat-Vorschau zum aktiven Studio-Tab zurück und lässt den Entwurf unangetastet', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    const active = store.activeId!
    await store.openTab(file)
    await store.activate(active)
    store.setDraft('Farben prüfen')
    const before = store.draft
    const id = await store.openCheckTab(dev, 'chat', true)
    if (typeof id !== 'string') throw new Error('Prüftab fehlt')
    expect(fakeApi().browser.openTab).toHaveBeenLastCalledWith({
      tabId: id,
      source: dev,
      prototypeId: 'chat',
      check: true,
      chat: true
    })
    expect(await store.openCheckTab(file, 'anderer-chat', true)).toEqual({ reason: 'busy' })
    store.setMode('area')
    await store.closeTab(id)
    expect(store.activeId).toBe(active)
    expect(store.mode).toBe('browse')
    expect(store.draft).toEqual(before)
    expect(store.tabs).toHaveLength(2)
  })
  it('Prüftab (design-studio/20): eigener Tab, nie gespeichert, nur bei gleicher Quelle wiederverwendet', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev, { prototypeId: 'pr-1' })
    const first = await store.openCheckTab(dev, 'pr-1')
    expect(store.tabs).toHaveLength(2)
    expect(fakeApi().browser.openTab).toHaveBeenLastCalledWith({
      tabId: first,
      source: dev,
      prototypeId: 'pr-1',
      check: true
    })
    expect(await store.openCheckTab(dev, 'pr-1')).toBe(first)
    await store.openTab(dev, { prototypeId: 'pr-1' })
    expect(store.tabs).toHaveLength(2)
    const other = await store.openCheckTab(file, 'pr-2')
    expect(other).not.toBe(first)
    expect(fakeApi().browser.closeTab).toHaveBeenCalledWith({ tabId: first })
    expect(store.tabs.filter((tab) => tab.check).map((tab) => tab.id)).toEqual([other])
    expect(fakeApi().browser.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ tabs: [{ source: dev, prototypeId: 'pr-1', viewport: { preset: 'fit' } }] })
    )
  })

  it('zeigt einen schon offenen Prototyp, statt einen zweiten Tab zu öffnen', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev, { prototypeId: 'pr-1' })
    await store.openTab(file)
    await store.openTab({ ...dev, route: '/anders' }, { prototypeId: 'pr-1' })
    expect(store.tabs).toHaveLength(2)
    expect(store.active?.prototypeId).toBe('pr-1')
  })

  it('ergibt beim neunten Tab limit als Wort und öffnet keinen Gast mehr (S14)', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    for (let n = 0; n < 8; n++) await store.openTab({ ...dev, route: `/${n}` })
    expect(await store.openTab({ ...dev, route: '/9' })).toEqual({ reason: 'limit' })
    expect(store.tabs).toHaveLength(8)
    expect(store.limited).toBe(true)
    expect(fakeApi().browser.openTab).toHaveBeenCalledTimes(8)
    expect(store.newTab()).toBeUndefined()
    await store.closeTab(store.tabs[0]!.id)
    expect(store.limited).toBe(false)
  })

  it('bringt Tabs, aktiven Tab und Entwurf nach einem Neustart zurück und lädt nur den sichtbaren', async () => {
    answerOpen()
    fakeApi().answer(browser.restore, () => ({
      tabs: [
        { source: dev, viewport: { preset: 'desktop' } },
        { source: file, prototypeId: 'pr-2', viewport: { preset: 'mobile' } }
      ],
      active: 1,
      draft: { tab: 1, text: 'Knopf größer' }
    }))
    const store = useBrowserTabsStore()
    await store.restore()
    await store.activate(store.activeId!)
    expect(store.tabs.map((tab) => tab.source)).toEqual([dev, file])
    expect(store.active?.viewport).toEqual({ preset: 'mobile' })
    expect(store.draft).toEqual({ tab: 1, text: 'Knopf größer' })
    expect(fakeApi().browser.openTab).toHaveBeenCalledExactlyOnceWith({
      tabId: store.activeId,
      source: file,
      prototypeId: 'pr-2'
    })
  })

  it('wartet beim Öffnen auf die Wiederherstellung, damit sie den neuen Tab nicht überschreibt', async () => {
    answerOpen()
    fakeApi().answer(browser.restore, () => ({
      tabs: [{ source: file, viewport: { preset: 'fit' } }],
      active: 0,
      draft: null
    }))
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    expect(store.tabs.map((tab) => tab.source)).toEqual([file, dev])
  })

  it('nennt abgewiesene Adressen, einen nicht erreichbaren Dev-Server und räumt nach einem neuen Dokument auf', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    await store.openTab(dev)
    await store.load('javascript:alert(1)')
    expect(surfaceOf(store.active!)).toBe('blocked')
    answerOpen('blocked-origin')
    await store.load('https://example.com/')
    expect(surfaceOf(store.active!)).toBe('blocked')
    answerOpen('failed')
    await store.reload()
    expect(surfaceOf(store.active!)).toBe('unreachable')
    guest(store.activeId!, { documentEpoch: 9, url: 'https://example.com/' })
    expect(surfaceOf(store.active!)).toBe('guest')
  })

  it('zeigt „beendet“ nach einem Absturz, auch wenn ein späterer Aufruf in die Zeitgrenze läuft', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    await store.openTab(dev)
    const id = store.activeId!
    guest(id, { documentEpoch: 1, crashed: true })
    fakeApi().answer(browser.navigate, () => ({ reason: 'timeout' }))
    await store.reload()
    expect(surfaceOf(store.active!)).toBe('crashed')
  })

  it('zeigt „beendet“, auch wenn ein Aufruf nach dem Absturz nie antwortet', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    await store.openTab(dev)
    fakeApi().answer(browser.navigate, () => new Promise<never>(() => {}))
    void store.reload()
    guest(store.activeId!, { documentEpoch: 1, crashed: true })
    await Promise.resolve()
    expect(surfaceOf(store.active!)).toBe('crashed')
  })

  it('verwirft ältere Stände und folgt der Route auf derselben Herkunft', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    await store.openTab(dev)
    const id = store.activeId!
    guest(id, { documentEpoch: 2, url: 'http://localhost:5173/neu', canGoBack: true })
    fakeApi().emit('browser.snapshotChanged', { seq: 1, guest: { ...emptyGuest(id), title: 'alt' } })
    expect(store.active?.guest).toMatchObject({ documentEpoch: 2, canGoBack: true })
    expect(store.active?.source).toEqual({ ...dev, route: '/neu' })
  })

  it('verlässt mit escape den Markiermodus; im Durchsuchen tut es nichts', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    store.setMode('elements')
    expect(store.escape()).toBe(true)
    expect(store.mode).toBe('browse')
    expect(store.escape()).toBe(false)
  })

  it('schließt einen Tab und aktiviert den Nachbarn', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    await store.openTab(file)
    const [first, second] = store.tabs.map((tab) => tab.id)
    expect(await store.closeTab(second!)).toBe(first)
    expect(store.activeId).toBe(first)
    expect(fakeApi().browser.closeTab).toHaveBeenCalledWith({ tabId: second })
    expect(await store.closeTab(first!)).toBe('new-tab')
    expect(store.active).toBeUndefined()
  })

  it('merkt einen Kommentar-Entwurf am aktiven Tab, nie den Gastzustand', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    store.setDraft('Abstand prüfen')
    expect(fakeApi().browser.save).toHaveBeenLastCalledWith({
      tabs: [{ source: dev, viewport: { preset: 'fit' } }],
      active: 0,
      draft: { tab: 0, text: 'Abstand prüfen' }
    })
  })

  it('der Entwurf bleibt an seinem Tab, wenn ein Tab links davon schließt (BR-06)', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    await store.openTab(dev)
    const left = store.activeId!
    await store.openTab(file)
    const own = store.activeId!
    store.setDraft('Abstand prüfen')
    await store.closeTab(left)
    expect(fakeApi().browser.save).toHaveBeenLastCalledWith({
      tabs: [{ source: file, viewport: { preset: 'fit' } }],
      active: 0,
      draft: { tab: 0, text: 'Abstand prüfen' }
    })
    // Der Wächter schützt weiter den Tab des Entwurfs.
    const reloads = fakeApi().browser.navigate.mock.calls.length
    fakeApi().emit('browser.sourceChanged', { tabId: own })
    expect(fakeApi().browser.navigate).toHaveBeenCalledTimes(reloads)
    expect(store.active?.newVersion).toBe(true)
  })

  it('lädt beim Speichern der Datei neu, mit Entwurf oder beim Markieren zeigt es „Neue Version verfügbar“', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    await store.openTab(file)
    const id = store.activeId!
    fakeApi().emit('browser.sourceChanged', { tabId: id })
    await Promise.resolve()
    expect(fakeApi().browser.navigate).toHaveBeenLastCalledWith({ tabId: id, action: { kind: 'reload' } })
    const reloads = fakeApi().browser.navigate.mock.calls.length
    store.setMode('elements')
    fakeApi().emit('browser.sourceChanged', { tabId: id })
    expect(store.active?.newVersion).toBe(true)
    store.setMode('browse')
    store.setDraft('Abstand prüfen')
    fakeApi().emit('browser.sourceChanged', { tabId: id })
    expect(fakeApi().browser.navigate).toHaveBeenCalledTimes(reloads)
    // Ein neues Dokument (Neu laden) räumt den Hinweis weg.
    guest(id, { documentEpoch: 9 })
    expect(store.active?.newVersion).toBeUndefined()
  })

  it('übergeht die Meldung für einen Tab ohne Gast', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    store.follow()
    fakeApi().emit('browser.sourceChanged', { tabId: 'unbekannt' })
    expect(fakeApi().browser.navigate).not.toHaveBeenCalled()
    expect(store.tabs).toEqual([])
  })
})

describe('Browser-Tabs: Viewport (design-studio/12)', () => {
  it('neue Tabs starten mit „An Fläche anpassen“; der gewählte Viewport gilt je Tab und kommt nach einem Neustart zurück', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    expect(store.active?.viewport).toEqual({ preset: 'fit' })
    store.setViewport({ preset: 'mobile' })
    expect(store.active?.viewport).toEqual({ preset: 'mobile' })
    expect(fakeApi().browser.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ tabs: [{ source: dev, viewport: { preset: 'mobile' } }] })
    )
    await store.openTab(file)
    expect(store.active?.viewport).toEqual({ preset: 'fit' })
    store.setViewport({ preset: 'custom', width: 1024, height: 768 })
    expect(store.tabs.map((tab) => tab.viewport)).toEqual([
      { preset: 'mobile' },
      { preset: 'custom', width: 1024, height: 768 }
    ])
    expect(store.newTab()?.viewport).toEqual({ preset: 'fit' })
  })

  it('hält den Rahmen je Tab; der Maßstab des aktiven Tabs steht für die Markierungen bereit', async () => {
    answerOpen()
    const store = useBrowserTabsStore()
    await store.openTab(dev)
    const first = store.activeId!
    expect(store.activeFrame).toBeUndefined()
    store.reportFrame(first, { layout: { width: 1440, height: 900 }, width: 864, height: 540, scale: 0.6 })
    expect(store.activeFrame?.scale).toBe(0.6)
    await store.openTab(file)
    expect(store.activeFrame).toBeUndefined()
    await store.activate(first)
    expect(store.activeFrame).toMatchObject({ layout: { width: 1440, height: 900 }, scale: 0.6 })
    await store.closeTab(first)
    store.reportFrame('weg', { width: 10, height: 10, scale: 1 })
    expect(store.frames.size).toBe(0)
  })
})

it('öffnet nach dem Verlassen des Chats keinen verspäteten Prüftab', async () => {
  answerOpen()
  const store = useBrowserTabsStore()
  let active = true
  const result = store.openCheckTab(dev, 'chat', true, () => active)
  active = false
  expect(await result).toEqual({ reason: 'gone' })
  expect(store.tabs).toHaveLength(0)
  expect(fakeApi().browser.openTab).not.toHaveBeenCalled()
})
