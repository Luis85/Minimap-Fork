/** Eine zurückgenommene Nachricht bleibt beim Chat, auch wenn im Feld gerade ein Agent gewählt ist (remote-control/534). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteLapsed } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, pairedPage, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
const project = crypto.randomUUID()
const agent = 'agent:reviewer'
enableAutoUnmount(afterEach)
beforeEach(() => {
  localStorage.setItem('minimap-chat-view', 'sessions')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, start: true, control: true })
  computer.inbox.addProject(project, 'minimap')
  computer.inbox.list.projects[0]!.agentChats = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const field = (page: VueWrapper) => page.get('.view textarea').element as HTMLTextAreaElement
const prompts = () => computer.sent.flatMap(({ body }) => (Object.hasOwn(body as object, 'prompt') ? [body] : []))
const recipient = (page: VueWrapper) => page.get('[data-slot=agent-recipient]')
async function address(page: VueWrapper, name: string) {
  await page.get('button[aria-label^="Empfänger ändern"]').trigger('click', { button: 0 })
  await settle()
  const items = [...document.querySelectorAll<HTMLElement>('[role=menuitemcheckbox]')]
  items.find(({ textContent }) => textContent.includes(name))!.click()
  await settle()
}
const file = { kind: 'file' as const, id: 'src/alpha.ts', title: 'alpha.ts' }

/** Eine wartende Nachricht im Chat; daneben steht im Feld schon ein Text an den Agenten. */
async function writing(mentions: NonNullable<RemoteLapsed['mentions']> = []): Promise<VueWrapper> {
  const lapsed = [{ id: crypto.randomUUID(), text: 'Bitte mit Index', why: 'off' as const, mentions }]
  computer.projects.push({ id: project, name: 'minimap' })
  computer.add(
    { id: 'chat', status: 'needs-you', projectId: project, lapsed: 1 },
    { status: 'needs-you', writable: true, lapsed }
  )
  const page = await pairedPage()
  await open(page)
  await address(page, 'Reviewer')
  await page.get('.view textarea').setValue('Schau auf die Tests')
  await click(page, 'Zurücknehmen')
  return page
}

it.each([
  ['ohne Bezüge', []],
  ['mit Bezügen', [file]]
])('stellt sie %s zum Chat und lässt den Text an den Agenten in dessen Entwurf', async (_name, mentions) => {
  const page = await writing(mentions)
  expect(recipient(page).text()).toContain('Standard')
  expect(field(page).value).toBe('Bitte mit Index')
  expect(page.findAll('.mentions li')).toHaveLength(mentions.length)
  await address(page, 'Reviewer')
  expect(field(page).value).toBe('Schau auf die Tests')
  await address(page, 'Standard')
  expect(field(page).value).toBe('Bitte mit Index')
})

it('schickt danach jeden Text genau einmal an den angezeigten Empfänger', async () => {
  const page = await writing()
  await click(page, 'Senden')
  expect(prompts()).toMatchObject([{ id: 'chat', prompt: 'Bitte mit Index' }])
  expect(computer.inbox.act).not.toHaveBeenCalled()
  await address(page, 'Reviewer')
  await click(page, 'Senden')
  expect(computer.inbox.act.mock.calls.map(([order]) => order.move)).toMatchObject([
    { to: agent, body: 'Schau auf die Tests' }
  ])
  expect(prompts()).toHaveLength(1)
  // Der Entwurf des Agenten ist verbraucht: Ein neuer Text folgt wieder der Wahl des Empfängers.
  await page.get('.view textarea').setValue('Neu')
  await address(page, 'Reviewer')
  expect(field(page).value).toBe('Neu')
})
