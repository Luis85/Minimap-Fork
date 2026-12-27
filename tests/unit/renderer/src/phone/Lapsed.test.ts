// Verfallene Nachrichten am Handy (remote-control/157): sagen, warum, noch einmal senden, den Text zurückholen.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteLapsed } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle } from './phone-page'

const message: RemoteLapsed = { id: crypto.randomUUID(), text: 'Bitte mit Index', why: 'off' }
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

function hold(...lapsed: RemoteLapsed[]): void {
  computer.add(
    { id: 'chat', status: 'needs-you', lapsed: lapsed.length },
    { status: 'needs-you', writable: true, lapsed }
  )
}
const section = (page: VueWrapper) => page.find('[data-slot=lapsed]')
const prompts = () => computer.sent.flatMap(({ body }) => (Object.hasOwn(body as object, 'prompt') ? [body] : []))

it('steht schon in der Übersicht und nennt im Chat den Grund', async () => {
  hold(message, { ...message, id: 'b', why: 'restart', bare: true }, { ...message, id: 'c', why: 'unclear' })
  const page = await pairedPage()
  expect(page.get('[data-slot=row-asks]').text()).toBe('3 Nachrichten nicht zugestellt')
  await open(page)
  const said = section(page)
    .findAll('.after p')
    .map((line) => line.text())
  expect(said).toEqual([
    'Nicht zugestellt. Remote Control wurde am Rechner ausgeschaltet.',
    'Nicht zugestellt. Minimap wurde neu gestartet. Bilder und Dateien fehlen.',
    'Offen, ob deine Nachricht ankam.'
  ])
  // Ohne ihre Anhänge geht nur noch ihr Text zurück ins Feld.
  expect(
    section(page)
      .text()
      .match(/Erneut senden/g)
  ).toHaveLength(2)
  expect(prompts()).toEqual([])
})

it('sendet sie unter derselben Kennung, einmal je Tipp, und lässt den Entwurf in Ruhe', async () => {
  hold(message)
  const page = await pairedPage()
  await open(page)
  await page.get('.view textarea').setValue('Etwas anderes')
  const again = button(page, 'Erneut senden')
  void again.trigger('click')
  void again.trigger('click')
  await settle()
  expect(prompts()).toMatchObject([{ id: 'chat', request: message.id, prompt: 'Bitte mit Index' }])
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Etwas anderes')
})

it('nimmt sie zurück und stellt ihren Text vor den angefangenen', async () => {
  hold(message)
  const page = await pairedPage()
  await open(page)
  await page.get('.view textarea').setValue('Schon getippt')
  await click(page, 'Zurücknehmen')
  expect(computer.actions()).toMatchObject([{ decision: 'withdraw', message: message.id }])
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Bitte mit Index\n\nSchon getippt')
})
