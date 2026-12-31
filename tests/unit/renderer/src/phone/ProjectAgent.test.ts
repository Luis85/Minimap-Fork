import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, openTab, pairedPage, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>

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
const button = '[data-slot=agent-recipient]'
it('merkt sich den Standard pro Projekt und lässt einen konkreten Chat vorgehen', async () => {
  const team = computer.inbox.list.projects[0]!
  team.contacts!.unshift({ address: 'agent:minimap', name: 'Minimap' })
  const page = await overview()
  await choose(page, 'Reviewer')
  await click(page, 'Profil')
  await page.get('input[aria-label="Standard für dieses Projekt"]').setValue(true)
  await click(page, 'Zurück')
  await click(page, 'Zurück')
  expect(page.get(button).text()).toContain('Reviewer')
  await choose(page, 'Mia')
  expect(page.get(button).text()).toContain('Mia')
  page.unmount()
  const again = await pairedPage()
  expect(again.get(button).text()).toContain('Reviewer')
  await openTab(again, 'Inbox')
  expect(again.get(button).text()).toContain('Reviewer')
})
it('versteckt die Auswahl nach Verlassen auch bei einem mehrzeiligen Entwurf', async () => {
  const page = await overview()
  const field = page.get('textarea')
  expect(page.get(button).isVisible()).toBe(false)
  await field.trigger('focusin')
  expect(page.get(button).isVisible()).toBe(true)
  await field.setValue('Eins\nZwei')
  await field.trigger('focusout')
  expect(page.get(button).isVisible()).toBe(false)
  expect(field.element.value).toBe('Eins\nZwei')
})
