/** „⋯“ im Kopf eines Chats (remote-control/260): was dort steht, wie es sich öffnet und schließt. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openMenu, pairedPage, settle, way } from './phone-page'

const A = '7d1f0c52-6f0b-4a55-8a2e-1b2f3c4d5e6f'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { start: true, control: true })
  computer.add({ id: 'chat', title: 'Export', kind: 'native', projectId: A, nth: 1 }, { writable: true })
  computer.add({ id: 'zweig', title: 'Format', projectId: A, nth: 2, origins: [{ session: 'chat' }] })
  vi.stubGlobal('fetch', computer.fetch)
  history.replaceState(null, '')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const sheet = (page: VueWrapper) => page.find('dialog')
const opener = (page: VueWrapper) => page.get('[data-slot="menu-button"]')
async function menu(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  await openMenu(page)
  return page
}

it('nennt alle Aktionen in Gruppen mit ihrem Stand, Archivieren zuletzt; das Blatt mit den Angaben hat keine', async () => {
  Object.assign(computer.views.get('chat')!, {
    daily: { time: '08:00', text: 'Lies' },
    wake: { file: '.scratch/plan.md', text: 'Lies', halted: 'limit' },
    events: { allowed: true, items: [] }
  })
  const page = await menu()
  expect(
    sheet(page)
      .findAll('[data-slot="way"]')
      .map((item) => item.text())
  ).toEqual([
    ...['Umbenennen', 'Mindmap, 1 Zweig'],
    ...['Bei ÄnderungAngehalten', 'Täglich08:00', 'Durch den AgentenAus'],
    'Mit 1 Zweig archivieren'
  ])
  await click(page, 'Schließen')
  await page.get('.meter').trigger('click')
  await settle()
  expect(sheet(page).text()).not.toMatch(/Umbenennen|archivieren|wecken/)
})

it('führt aus jedem Feld ohne Umweg in den Chat, nicht in ein Blatt', async () => {
  const ways = [
    ['Umbenennen', 'Abbrechen'],
    ['Bei Änderung', 'Schließen'],
    ['Täglich', 'Schließen'],
    ['Mit 1 Zweig archivieren', 'Abbrechen']
  ] as const
  for (const [title, leave] of ways) {
    const page = await pairedPage()
    await open(page)
    await openMenu(page, title)
    expect(sheet(page).find('.dock').exists(), title).toBe(true)
    await sheet(page)
      .findAll('.dock button')
      .find((item) => item.text() === leave)!
      .trigger('click')
    await settle()
    expect(sheet(page).exists(), title).toBe(false)
    expect(page.get('.view h1').text()).toBe('Export')
    page.unmount()
  }
})

it.each([
  ['mit dem Knopf', (page: VueWrapper) => click(page, 'Schließen')],
  [
    'mit einem Tipp daneben',
    async (page: VueWrapper) => {
      await sheet(page).trigger('pointerdown')
      await sheet(page).trigger('click')
    }
  ],
  ['mit „Zurück“', async () => history.back()]
])('schließt %s; der Entwurf bleibt, der Fokus liegt wieder auf dem Knopf', async (_, close) => {
  const page = await pairedPage()
  await open(page)
  await page.get('textarea').setValue('Halb fertig')
  expect(opener(page).attributes('aria-expanded')).toBe('false')
  await openMenu(page)
  expect(opener(page).attributes('aria-expanded')).toBe('true')
  await close(page)
  await vi.waitFor(async () => {
    await settle()
    expect(sheet(page).exists()).toBe(false)
  })
  expect(page.get<HTMLTextAreaElement>('textarea').element.value).toBe('Halb fertig')
  expect(document.activeElement).toBe(opener(page).element)
})

it('öffnet die Mindmap; „Zurück“ führt in den Chat', async () => {
  const page = await menu()
  await way(page, 'Mindmap, 1 Zweig')!.trigger('click')
  await settle()
  expect(sheet(page).exists()).toBe(false)
  history.back()
  await vi.waitFor(async () => {
    await settle()
    expect(page.find('textarea').exists()).toBe(true)
  })
  expect(sheet(page).exists()).toBe(false)
})

it('schließt mit der Tastatur über Esc und lässt die Leseposition, wo sie war', async () => {
  const page = await pairedPage()
  await open(page)
  const reading = page.get('.view .scroll').element
  Object.defineProperties(reading, { scrollHeight: { value: 3000 }, clientHeight: { value: 600 } })
  reading.scrollTop = 420
  reading.dispatchEvent(new Event('scroll'))
  ;(opener(page).element as HTMLElement).focus()
  await openMenu(page)
  // Vorleser beginnen am Titel des Blatts, von dort führt die Tab-Taste zu den Aktionen.
  expect(document.activeElement).toBe(sheet(page).get('h2').element)
  expect(sheet(page).attributes('aria-labelledby')).toBe(sheet(page).get('h2').attributes('id'))
  for (const item of sheet(page).findAll('[data-slot="way"]')) expect(item.element.tagName).toBe('BUTTON')
  await sheet(page).trigger('cancel')
  await settle()
  await settle()
  expect(sheet(page).exists()).toBe(false)
  expect(page.get('.view .scroll').element.scrollTop).toBe(420)
  expect(document.activeElement).toBe(opener(page).element)
})
