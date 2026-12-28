/** „Meine Ansicht“ am Eingabefeld (remote-control/291): anhängen, festhalten, entfernen, senden, wiederfinden. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b12'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  computer.state.start = true
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.state.pulls = true
  computer.add({ id: ID, title: 'CSV-Export', projectId: PROJECT }, { writable: true, images: true })
  computer.addPull({ id: 'pr-1', number: 7, title: 'Suche bauen', stage: 'design' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})
const attached = (page: VueWrapper) => page.findAll('.mentions li').map((item) => item.text())
async function attach(page: VueWrapper): Promise<void> {
  await click(page, 'Hinzufügen')
  await click(page, 'Meine Ansicht')
}
async function submit(page: VueWrapper): Promise<void> {
  await page.get('textarea').setValue('Das hier stimmt nicht')
  await page.get('form.phone-composer').trigger('submit')
  await settle()
}
const sentMentions = () => (computer.sent.at(-1)!.body as { mentions?: { view?: object }[] }).mentions
async function chat(): Promise<VueWrapper> {
  const page = await pairedPage()
  await openTab(page, 'Chats')
  await open(page)
  return page
}

it('geht nur nach einem Tipp mit, einmal, und lässt sich entfernen', async () => {
  const page = await chat()
  await submit(page)
  expect(sentMentions()).toBeUndefined()
  await attach(page)
  await attach(page)
  expect(attached(page)).toEqual(['AnsichtChats · CSV-Export'])
  await click(page, 'Chats · CSV-Export entfernen')
  expect(attached(page)).toEqual([])
  await attach(page)
  await submit(page)
  expect(sentMentions()).toMatchObject([
    { kind: 'view', view: { page: 'session', item: { kind: 'session', id: ID, title: 'CSV-Export' } } }
  ])
  expect(attached(page)).toEqual([])
  await submit(page)
  expect(sentMentions()).toBeUndefined()
})

it('bleibt, wie sie beim Anhängen war, auch wenn jemand weiterblättert', async () => {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await attach(page)
  expect(attached(page)).toEqual(['AnsichtBacklog'])
  await openTab(page, 'Inbox')
  await openTab(page, 'Backlog')
  await page
    .findAll('.master [data-slot=row]')
    .find((row) => row.text().includes('Suche bauen'))!
    .trigger('click')
  await settle()
  await openTab(page, 'Chats')
  expect(attached(page)).toEqual(['AnsichtBacklog'])
})

it('sagt vor dem Senden, dass sie zu einem anderen Projekt gehört', async () => {
  // Zwei offene Projekte heißen gleich: Welches die Liste zeigt, ist nicht sicher.
  computer.projects.push({ id: 'zweites', name: 'minimap' })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await attach(page)
  expect(attached(page)).toEqual(['AnsichtBackloganderes Projekt'])
})

it('steht im Verlauf und führt zurück zur Stelle, solange es sie gibt', async () => {
  const item = { kind: 'pull-request', id: 'pr-1', title: 'Suche bauen' } as const
  computer.histories.set(ID, [
    {
      ...{ kind: 'message', role: 'user', text: 'Hier' },
      mentions: [
        { kind: 'view', title: 'Backlog · Suche bauen', view: { page: 'pull', item } },
        { kind: 'view', title: 'Backlog · Weg', view: { page: 'pull', item: { ...item, id: 'weg' } } },
        {
          kind: 'view',
          title: 'Backlog · Review',
          view: { page: 'backlog', filter: { stage: 'in-review' }, sort: 'own' }
        }
      ]
    }
  ])
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await openTab(page, 'Chats')
  await open(page)
  const ways = () => page.findAll('button.mention').map((one) => one.get('.title').text())
  expect(ways()).toEqual(['Backlog · Suche bauen', 'Backlog · Review'])
  await page.findAll('button.mention')[0]!.trigger('click')
  await settle()
  expect(page.get('.view h1').text()).toContain('Suche bauen')
  await click(page, 'Zurück')
  await page.findAll('button.mention')[1]!.trigger('click')
  await settle()
  expect(page.find('.master').text()).toContain('Backlog')
  expect(page.find('.master').text()).not.toContain('Suche bauen')
})
