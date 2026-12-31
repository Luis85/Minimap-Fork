import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { chooseFor, click, narrow, openTab, pairedPage, settle, stubResize } from './phone-page'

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
  return pairedPage()
}
async function choose(page: VueWrapper, name: string) {
  await page
    .findAll('[data-slot=row]')
    .find((row) => row.find('[data-slot=row-title]').text() === name)!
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
  expect(page.text().split('Rot oder Blau?')).toHaveLength(2)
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
  expect(page.find('button[aria-label="Agent oder Gespräch suchen"]').exists()).toBe(false)
})
it('findet Agenten ohne Gespräch und bietet ohne Schreibrecht keinen Start an', async () => {
  computer.state.start = false
  const page = await overview()
  await click(page, 'Agent oder Gespräch suchen')
  await page.get('dialog input[type=search]').setValue('Mia')
  await page.get('dialog [data-slot=row]').trigger('click')
  await settle()
  expect(page.find('button[aria-label="Neue Session"]').exists()).toBe(false)
  expect(computer.inbox.act).not.toHaveBeenCalled()
})

const directory = (page: VueWrapper) => page.find('button[aria-label="Agent oder Gespräch suchen"]').exists()
const chatButton = (page: VueWrapper) =>
  page.findAll('nav.tabs button').find((item) => item.text().startsWith('Chats'))!
it('springt aus dem Entwurf direkt zur Agentenliste und wechselt erst dort zur Sessionliste', async () => {
  const page = await overview()
  expect(directory(page)).toBe(true)
  expect(page.find('select[aria-label="Chatansicht"]').exists()).toBe(false)
  await choose(page, 'Reviewer')
  await click(page, 'Neue Session')
  await page.get('textarea').setValue('Entwurf')
  expect(chatButton(page).attributes('aria-description')).toBe('Agenten – Übersicht öffnen')
  await openTab(page, 'Chats')
  expect(directory(page)).toBe(true)
  expect(chatButton(page).attributes('aria-description')).toBe('Zu Sessions wechseln')
  await openTab(page, 'Chats')
  expect(directory(page)).toBe(false)
  expect(chatButton(page).attributes('aria-description')).toBe('Zu Agenten wechseln')
  await openTab(page, 'Chats')
  await choose(page, 'Reviewer')
  await click(page, 'Neue Session')
  expect(page.get('textarea').element.value).toBe('Entwurf')
})
it('öffnet bei der Rückkehr aus einem anderen Reiter die letzte Übersicht und behält die Wahl beim Neuladen', async () => {
  const page = await overview()
  await choose(page, 'Reviewer')
  await openTab(page, 'Einstellungen')
  await openTab(page, 'Chats')
  expect(directory(page)).toBe(true)
  page.unmount()
  const again = await pairedPage()
  expect(directory(again)).toBe(true)
  await openTab(again, 'Chats')
  expect(directory(again)).toBe(false)
})
it('kehrt aus einer nativen Session zunächst zur Liste zurück, auch nach einem Reiterwechsel', async () => {
  localStorage.setItem('minimap-chat-view', 'sessions')
  computer.inbox.list.projects[0]!.agentChats = true
  computer.projects.push({ id: project, name: 'minimap' })
  computer.add({ id: 'chat', title: 'Suchindex', projectId: project }, { writable: true })
  const page = await pairedPage()
  await choose(page, 'Suchindex')
  expect(page.find('.view h1').exists()).toBe(true)
  await openTab(page, 'Chats')
  expect(page.find('.view h1').exists()).toBe(false)
  expect(directory(page)).toBe(false)
  await choose(page, 'Suchindex')
  await openTab(page, 'Einstellungen')
  await openTab(page, 'Chats')
  expect(page.find('.view h1').exists()).toBe(false)
  expect(directory(page)).toBe(false)
  await openTab(page, 'Chats')
  expect(directory(page)).toBe(true)
})

it('startet direkt bei den Agenten und lässt den Entwurf beim Filtern und Suchen stehen', async () => {
  const page = await overview()
  expect(directory(page)).toBe(true)
  expect(page.find('input[type=search]').exists()).toBe(false)
  await page.get('textarea').setValue('Mein Text')
  await page.get('[role=tab][data-tab=unread]').trigger('click')
  expect(page.get('[role=tabpanel]').text()).toContain('Alles gelesen')
  await click(page, 'Agent oder Gespräch suchen')
  await page.get('dialog input').setValue('Mia')
  expect(page.get('dialog').text()).toContain('Mia')
  await page.get('dialog').trigger('cancel')
  await settle()
  expect(page.find('dialog').exists()).toBe(false)
  expect(page.get('textarea').element.value).toBe('Mein Text')
  expect(page.get('[role=tab][aria-selected=true]').attributes('data-tab')).toBe('unread')
})
it('bevorzugt Minimap, merkt sich den Empfänger am Entwurf und setzt ihn nach Versand zurück', async () => {
  const assistant = 'agent:assistant'
  computer.inbox.list.projects[0]!.contacts!.push({ address: assistant, name: 'Minimap' })
  const page = await overview()
  const to = () => page.get('button[aria-label^="Empfänger ändern"]')
  expect(to().text()).toContain('Minimap')
  await page.get('textarea').setValue('Erste Idee')
  await to().trigger('click', { button: 0 })
  await settle()
  const items = [...document.querySelectorAll<HTMLElement>('[role=menuitemcheckbox]')]
  expect(items.find((item) => item.textContent.includes('Minimap'))?.getAttribute('aria-checked')).toBe('true')
  items.find((item) => item.textContent.includes('Mia'))!.click()
  await settle()
  await openTab(page, 'Chats')
  await openTab(page, 'Chats')
  expect(to().text()).toContain('Mia')
  expect(page.get('textarea').element.value).toBe('Erste Idee')
  await click(page, 'Senden')
  expect(computer.inbox.act.mock.calls[0]?.[0]).toMatchObject({
    project,
    move: { kind: 'begin', body: 'Erste Idee', to: mia.address }
  })
  expect(to().text()).toContain('Minimap')
  expect(page.get('textarea').element.value).toBe('')
})
it('lässt die verknüpfte Session ruhen und öffnet die neu angelegte Unterhaltung', async () => {
  localStorage.setItem(
    'minimap-target',
    JSON.stringify({ id: 's', title: 'Anderes Thema', project: 'minimap', kind: 'native' })
  )
  computer.inbox.act.mockImplementation(() => {
    computer.inbox.add(a, { row: { projectId: project, title: 'Neues Thema', members: [lead], lead } })
    return { chat: a }
  })
  const page = await overview()
  expect(page.findAll('textarea')).toHaveLength(1)
  await send(page, 'Neues Thema')
  expect(computer.inbox.act.mock.calls[0]?.[0].move).toMatchObject({ kind: 'begin', to: lead })
  expect(page.get('h1').text()).toBe('Neues Thema')
  expect(localStorage.getItem('minimap-target')).toContain('Anderes Thema')
})
it('führt Gruppen einmal auf, behält Favoriten und hebt das Ausblenden auf', async () => {
  computer.inbox.add(a, {
    row: { title: 'Farbwahl', projectId: project, members: [lead, mia.address], agents: ['Reviewer', 'Mia'], lead }
  })
  computer.inbox.add(b, {
    row: {
      title: 'Altes Thema',
      projectId: project,
      members: [lead, mia.address],
      agents: ['Reviewer', 'Mia'],
      lead,
      archived: true
    }
  })
  const page = await overview()
  expect(page.get('section[aria-label="Gruppen"]').findAll('[data-slot=row]')).toHaveLength(1)
  expect(page.text()).not.toContain('Altes Thema')
  await chooseFor(page, 'Reviewer', 'Zu Favoriten')
  await chooseFor(page, 'Mia', 'Ausblenden')
  expect(page.get('section[aria-label="Favoriten"]').text()).toContain('Reviewer')
  expect(page.get('details summary').text()).toContain('Ausgeblendete Agenten')
  page.unmount()
  const again = await pairedPage()
  expect(again.get('section[aria-label="Favoriten"]').text()).toContain('Reviewer')
  await again.get('details summary').trigger('click')
  await chooseFor(again, 'Mia', 'Einblenden')
  expect(again.get('section[aria-label="Alle Agenten"]').text()).toContain('Mia')
  await chooseFor(again, 'Farbwahl', 'Zu Favoriten')
  expect(again.get('section[aria-label="Favoriten"]').text()).toContain('Farbwahl')
  expect(again.find('section[aria-label="Gruppen"]').exists()).toBe(false)
})
it('behält beim Verlassen einer neuen Session Mitlesende und Nachricht zusammen', async () => {
  const page = await overview()
  await choose(page, 'Reviewer')
  await click(page, 'Neue Session')
  await page.get('input[type=checkbox]').setValue(true)
  await page.get('textarea').setValue('An alle')
  await openTab(page, 'Chats')
  await choose(page, 'Reviewer')
  await click(page, 'Neue Session')
  expect(page.get<HTMLInputElement>('input[type=checkbox]').element.checked).toBe(true)
  expect(page.get('textarea').element.value).toBe('An alle')
})
