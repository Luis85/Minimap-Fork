import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, openTab, pairedPage, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
const a = crypto.randomUUID()
const b = crypto.randomUUID()
const project = crypto.randomUUID()
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, pulls: true, start: true, control: true })
  computer.inbox.addProject(project, 'minimap')
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const mia = { address: 'agent:design', name: 'Mia' }
const lead = 'agent:reviewer'
async function overview(): Promise<VueWrapper> {
  const team = computer.inbox.list.projects[0]!
  team.agentChats = true
  team.contacts!.push(mia)
  const page = await pairedPage()
  await openTab(page, 'Chats')
  await page.get('select[aria-label="Chatansicht"]').setValue('agents')
  await settle()
  return page
}
async function choose(page: VueWrapper, name: string) {
  await page
    .findAll('[data-slot=row]')
    .find((row) => row.text().includes(name))!
    .trigger('click')
  await settle()
}
async function send(page: VueWrapper, body: string) {
  await page.get('textarea').setValue(body)
  await click(page, 'Senden')
}
it('trennt den Hauptentwurf von der neuen Session und legt sie erst beim Senden an', async () => {
  const page = await overview()
  await choose(page, 'Reviewer')
  await page.get('textarea').setValue('Später')
  await click(page, 'Neue Session')
  expect(page.get('textarea').element.value).toBe('')
  expect(computer.inbox.act).not.toHaveBeenCalled()
  await page.get('input[type=checkbox]').setValue(true)
  await send(page, 'Farbe')
  expect(computer.inbox.act.mock.calls[0]?.[0].move).toMatchObject({
    kind: 'begin',
    to: lead,
    listeners: [mia.address],
    body: 'Farbe'
  })
  expect(page.get('textarea').element.value).toBe('Später')
})
it('zeigt eine offene Frage vor der letzten Nachricht und sendet an die Leitung des gemeinsamen Gesprächs', async () => {
  computer.inbox.add(a, { row: { projectId: project, primary: true, lead, members: [lead], quietMs: 10 } })
  computer.inbox.add(b, {
    row: {
      projectId: project,
      title: 'Farbwahl',
      lead: mia.address,
      members: [mia.address, lead],
      agents: ['Mia', 'Reviewer'],
      prompt: 'Rot oder Blau?',
      latest: 'm'
    },
    contacts: [mia, { address: lead, name: 'Reviewer' }]
  })
  const page = await overview()
  expect(page.text().split('Rot oder Blau?')).toHaveLength(3)
  await choose(page, 'Reviewer')
  await send(page, 'Hallo')
  await choose(page, 'Farbwahl')
  await send(page, 'Blau')
  await send(page, '@Reviewer Bitte prüfen')
  expect(computer.inbox.act.mock.calls.map(([order]) => order.move)).toMatchObject([
    { chat: a, to: lead },
    { chat: b, to: mia.address },
    { chat: b, to: lead, body: 'Bitte prüfen' }
  ])
})
it('belässt ältere Gegenstellen auch bei gespeicherter Agentenwahl im Baum', async () => {
  localStorage.setItem('minimap-chat-view', 'agents')
  const page = await pairedPage()
  await openTab(page, 'Chats')
  expect(page.find('select[aria-label="Chatansicht"]').exists()).toBe(false)
  expect(page.find('input[placeholder="Agent oder Gespräch suchen"]').exists()).toBe(false)
})
it('findet Agenten ohne Gespräch und bietet ohne Schreibrecht keinen Start an', async () => {
  computer.state.start = false
  const page = await overview()
  await page.get('input[type=search]').setValue('Mia')
  await choose(page, 'Mia')
  expect(page.find('button[aria-label="Neue Session"]').exists()).toBe(false)
  expect(computer.inbox.act).not.toHaveBeenCalled()
})
