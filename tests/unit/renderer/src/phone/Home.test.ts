// Der Reiter „Chat“, mit dem die Handyseite beginnt, gegen einen nachgestellten Rechner (remote-control/29).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteOffer, RemoteRow, RemoteStart } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, openPage, openTab, settle } from './phone-page'

const A = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const B = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b12'
const offer: RemoteOffer = {
  worktree: true,
  shared: true,
  providers: [
    {
      id: 'claude',
      state: 'ready',
      models: [{ id: 'opus', efforts: [], defaultEffort: null }],
      profiles: ['read-only', 'ask-first']
    }
  ]
}
const main: RemoteRow = {
  id: 'haupt',
  title: 'Minimap',
  project: 'minimap',
  provider: 'claude',
  status: 'free',
  kind: 'native',
  main: A
}
const said = { kind: 'message', role: 'assistant', text: 'Der Export fehlt.' } as const

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  computer.state.start = true
  computer.projects.push({ id: A, name: 'minimap' }, { id: B, name: 'shop' })
  computer.offers.set(A, offer).set(B, offer)
  vi.stubGlobal('fetch', computer.fetch)
  localStorage.setItem('minimap-profil', 'zugang')
  history.replaceState(null, '')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const field = (page: VueWrapper, name: string) => page.get<HTMLSelectElement>(`select[aria-label="${name}"]`)
const order = () => computer.sent.at(-1)?.body as RemoteStart
async function send(page: VueWrapper, text: string): Promise<void> {
  await page.get('textarea').setValue(text)
  await page.get('form').trigger('submit')
  await settle()
}

it('beginnt mit dem Eingabefeld; die erste Nachricht eröffnet den Hauptchat an derselben Stelle', async () => {
  computer.starts.push({ row: main })
  const page = await openPage()
  expect(page.get('.welcome').text()).toBe('Was steht an?')
  expect(page.find('select[aria-label="Arbeitsordner"]').exists()).toBe(false)
  computer.views.set('haupt', { sequence: 1, status: 'running', writable: false })
  const push = vi.spyOn(history, 'pushState')
  await send(page, 'Was ist offen?')
  expect(order()).toMatchObject({ folder: 'chat', project: A, prompt: 'Was ist offen?', profile: 'ask-first' })
  expect(page.get('.view h1').text()).toBe('minimap')
  expect(page.find('.back').exists()).toBe(false)
  expect(push).not.toHaveBeenCalled()
})

it('öffnet den laufenden Hauptchat gleich; er steht nicht noch einmal bei den Sessions', async () => {
  computer.add({ ...main, status: 'needs-you' }, { writable: true })
  computer.histories.set('haupt', [said])
  computer.add({ id: 'c', title: 'Tests reparieren' })
  const page = await openPage()
  expect(page.get('.view').text()).toContain('Der Export fehlt.')
  expect(page.get('nav.tabs button').text()).toBe('Chat1 braucht dich')
  await openTab(page, 'Sessions')
  expect(page.findAll('.row-title').map((row) => row.text())).toEqual(['Tests reparieren'])
})

it('wechselt zwischen den Projekten und bleibt, wo man ist', async () => {
  computer.add({ ...main, quietMs: 5 }, { writable: true })
  const page = await openPage()
  await field(page, 'Projekt').setValue(B)
  await settle()
  expect(page.get('.welcome').text()).toBe('Was steht an?')
  computer.changed()
  await settle(2_000)
  expect(field(page, 'Projekt').element.value).toBe(B)
  await field(page, 'Projekt').setValue(A)
  await settle()
  expect(page.get('.view h1').text()).toBe('minimap')
})

it('zweigt eine Session ab, auf Wunsch im geteilten Arbeitsordner; Zurück führt in den Chat', async () => {
  const id = '7d6f7d7e-3c0e-4a57-8f59-0f0f7f3f8a11'
  computer.add({ ...main, id }, { writable: true })
  computer.histories.set(id, [said])
  computer.starts.push({ row: { ...main, id: 'neu', title: 'Bau ihn', main: undefined } })
  computer.views.set('neu', { sequence: 1, status: 'running', writable: false })
  const page = await openPage()
  await click(page, 'Abzweigen')
  expect(page.get('.view h1').text()).toBe('Abzweigen')
  const folders = field(page, 'Arbeitsordner')
  expect(folders.element.value).toBe('main')
  expect(folders.findAll('option').map((item) => item.text())).toEqual([
    'Hauptordner · geteilt',
    'Neuer Worktree',
    'Idee mit Draft-PR'
  ])
  await send(page, 'Bau ihn')
  expect(order()).toMatchObject({
    folder: 'main',
    source: { session: id, parts: { ask: true, latest: true, files: false } }
  })
  expect(page.get('.view h1').text()).toBe('Bau ihn')
  vi.spyOn(history, 'go').mockImplementation(() => {})
  await click(page, 'Zurück')
  expect(page.get('.view h1').text()).toBe('minimap')
})

it('nennt im Kopf, was aus ihm abzweigte, und führt hin und zurück', async () => {
  computer.add(main, { writable: true })
  computer.histories.set('haupt', [said])
  computer.add({ id: 'c', title: 'Export bauen', status: 'needs-you', from: A }, { writable: true })
  computer.add({ id: 'd', title: 'Fremde Session' })
  const page = await openPage()
  await page.get('button[aria-label="1 Abzweigung"]').trigger('click')
  expect(page.findAll('.view .row-title').map((row) => row.text())).toEqual(['Export bauen'])
  expect(page.find('.view textarea').exists()).toBe(true)
  await page.get('.view .row-button').trigger('click')
  await settle()
  expect(page.get('.view h1').text()).toBe('Export bauen')
  await click(page, 'aus Chat')
  expect(page.get('.view h1').text()).toBe('minimap')
  expect(page.get('.view').text()).toContain('Der Export fehlt.')
})

it('zeigt ohne das Recht den Weg zu den Rechten', async () => {
  computer.state.start = false
  const page = await openPage()
  expect(page.find('textarea').exists()).toBe(false)
  await click(page, 'Rechte ansehen')
  expect(page.text()).toContain('Rechte dieses Geräts')
})
