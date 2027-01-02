/** Zeichen statt Wörter im Eingabefeld (remote-control/283): Ein Wort steht nur an dem, was von der Vorgabe abweicht. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteOffer } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { narrow, open, openTab, pairedPage, settle, stubResize } from './phone-page'

const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
const OTHER = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b22'
const CHAT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const offer: RemoteOffer = {
  worktree: true,
  providers: [
    {
      ...{ id: 'claude', state: 'ready', profiles: ['read-only', 'approval', 'ask-first', 'allow-all'] },
      models: [
        { id: 'opus', efforts: ['low', 'high'], defaultEffort: 'high' },
        { id: 'sonnet', efforts: ['low', 'medium'], defaultEffort: 'medium' }
      ]
    }
  ]
}
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { control: true, start: true, inbox: true })
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.offers.set(PROJECT, offer)
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

const box = (page: VueWrapper) => page.findAll('.phone-composer').at(-1)!
/** Jedes sichtbare Wort im Feld, ohne die Listen, die erst ein Tipp öffnet. */
const words = (page: VueWrapper) =>
  box(page)
    .findAll('.choice > .truncate')
    .map((word) => word.text())
const field = (page: VueWrapper, name: string) => box(page).get<HTMLSelectElement>(`select[aria-label="${name}"]`)
async function writing(page: VueWrapper): Promise<VueWrapper> {
  await box(page).get('textarea').trigger('focusin')
  await settle()
  return page
}
async function chat(allowsAll: boolean): Promise<VueWrapper> {
  computer.add({ id: CHAT, title: 'Export', projectId: PROJECT, nth: 1 }, { allowsAll, writable: true })
  const page = await pairedPage()
  await open(page)
  return writing(page)
}

it('zeigt im neuen Chat lauter Zeichen; nur was abweicht, bekommt sein Wort und verliert es wieder', async () => {
  const page = await writing(await pairedPage())
  expect(words(page)).toEqual([])
  expect(box(page).findAll('.options .choice svg, .options .choice img')).toHaveLength(4)
  await field(page, 'Aufwand').setValue('low')
  expect(words(page)).toEqual(['Niedrig'])
  await field(page, 'Berechtigungen').setValue('read-only')
  expect(words(page)).toEqual(['Nur lesen', 'Niedrig'])
  await field(page, 'Aufwand').setValue('high')
  await field(page, 'Berechtigungen').setValue('ask-first')
  expect(words(page)).toEqual([])
})

it('nennt nach einem anderen Modell nur das Modell, nicht dessen Aufwand', async () => {
  const page = await writing(await pairedPage())
  await field(page, 'Modell').setValue('claude sonnet')
  expect(words(page)).toEqual(['sonnet'])
  expect(field(page, 'Modell').element.value).toBe('claude sonnet')
})

it('misst an den Vorgaben dieses Geräts, nicht an denen des Rechners', async () => {
  localStorage.setItem(
    'minimap-start-defaults',
    JSON.stringify({ profile: 'allow-all', effort: 'low', model: 'opus', provider: 'claude' })
  )
  const page = await writing(await pairedPage())
  expect(words(page)).toEqual([])
  await field(page, 'Berechtigungen').setValue('ask-first')
  expect(words(page)).toEqual(['Erst fragen'])
})

it.each(['read-only', 'approval', 'ask-first', 'allow-all'] as const)(
  'hat für „%s“ ein eigenes Zeichen',
  async (profile) => {
    localStorage.setItem('minimap-start-defaults', JSON.stringify({ profile }))
    const page = await writing(await pairedPage())
    const icon = box(page).get(`[data-profile]`)
    expect(icon.attributes('data-profile')).toBe(profile)
    expect(icon.classes('all')).toBe(profile === 'allow-all')
    const drawn = new Set<string>()
    for (const one of ['read-only', 'approval', 'ask-first', 'allow-all']) {
      await field(page, 'Berechtigungen').setValue(one)
      drawn.add(box(page).get('[data-profile]').element.innerHTML)
    }
    expect(drawn.size).toBe(4)
  }
)

it.each([
  ['fragt', false, undefined, []],
  ['erlaubt alles', true, undefined, ['Alles erlauben']],
  ['erlaubt alles, wie vorgegeben', true, 'allow-all', []],
  ['fragt, entgegen der Vorgabe', false, 'allow-all', ['Erst fragen']]
] as const)('nennt im Chat die Berechtigung nur, wenn sie abweicht: %s', async (_name, all, profile, shown) => {
  if (profile) localStorage.setItem('minimap-start-defaults', JSON.stringify({ profile }))
  const page = await chat(all)
  expect(words(page)).toEqual(shown)
  expect(box(page).get('[data-profile]').attributes('data-profile')).toBe(all ? 'allow-all' : 'ask-first')
  expect(field(page, 'Berechtigungen').element.value).toBe(all ? 'all' : 'ask')
})

it('nennt in der Inbox Projekt und Empfänger erst, wenn man andere wählt', async () => {
  computer.inbox.addProject(PROJECT, 'minimap')
  computer.inbox.addProject(OTHER, 'lager')
  const page = await pairedPage()
  await openTab(page, 'Inbox')
  await writing(page)
  expect(words(page)).toEqual([])
  await field(page, 'Projekt').setValue(OTHER)
  expect(words(page)).toEqual(['lager'])
})

it('lässt von hinten her Wörter weg, bis alles passt, und zeigt sie wieder, sobald Platz ist', async () => {
  let room = 1
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    if (!this.matches('.options')) return 100
    return this.querySelectorAll('.choice.differs:not([data-tight])').length > room ? 101 : 100
  })
  const page = await writing(await pairedPage())
  await field(page, 'Berechtigungen').setValue('read-only')
  await field(page, 'Modell').setValue('claude sonnet')
  await settle()
  const tight = () =>
    box(page)
      .findAll('.choice.differs')
      .map((one) => one.attributes('data-tight') !== undefined)
  expect(tight()).toEqual([false, true])
  room = 2
  await field(page, 'Aufwand').setValue('low')
  await field(page, 'Aufwand').setValue('medium')
  await settle()
  expect(tight()).toEqual([false, false])
})
