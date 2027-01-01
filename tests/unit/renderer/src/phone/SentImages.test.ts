/** Gesendete Bilder im Verlauf (remote-control/227): Vorschau, sobald sie zu sehen ist, und groß auf einen Tipp. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { imagePath } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, open, openPage, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const TURN = 'auftrag-1'
const url = (text: string) => `data:image/png;base64,${text}`
let computer: ReturnType<typeof fakeComputer>
/** Was die Seite beobachtet; `see` rollt alles davon ins Bild. */
let watched: Set<() => void>
const see = async (): Promise<void> => {
  watched.forEach((report) => report())
  await settle()
}
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
  watched = new Set()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      readonly report: () => void
      constructor(report: IntersectionObserverCallback) {
        this.report = () => report([{ isIntersecting: true } as IntersectionObserverEntry], this as never)
      }
      observe(): void {
        watched.add(this.report)
      }
      disconnect(): void {
        watched.delete(this.report)
      }
    }
  )
  computer.add({ id: ID, title: 'Chat' }, { writable: true })
  computer.histories.set(ID, [
    { kind: 'message', role: 'user', text: 'Was ist das?', images: 2 },
    { kind: 'message', role: 'assistant', text: 'Zwei Katzen.' }
  ])
  computer.marks.set(ID, { pictures: [{ at: 0, turn: TURN }] })
  computer.pictures.set(`${ID}/${TURN}/0`, { url: url('EINS') })
  computer.pictures.set(`${ID}/${TURN}/1`, { url: url('ZWEI') })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

async function chat(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  return page
}
const asked = () => computer.reads.filter((path) => path.startsWith('/image/'))
const shown = (page: VueWrapper) => page.findAll('.tile img').map((image) => image.attributes('src'))

it('hält den Platz frei und lädt erst, wenn die Nachricht zu sehen ist', async () => {
  const page = await chat()
  expect(page.findAll('button.tile').map((tile) => tile.attributes('aria-label'))).toEqual([
    'Bild 1 von 2, öffnen',
    'Bild 2 von 2, öffnen'
  ])
  expect(asked()).toEqual([])
  await see()
  expect(shown(page)).toEqual([url('EINS'), url('ZWEI')])
  expect(asked()).toEqual([imagePath(ID, TURN, 0), imagePath(ID, TURN, 1)])
})

it('öffnet ein Bild groß und schließt es mit dem Knopf und mit „Zurück“ über demselben Verlauf', async () => {
  const page = await chat()
  await see()
  const messages = page.get('[data-slot=chat-messages], .messages, main').element
  await click(page, 'Bild 2 von 2, öffnen')
  const large = page.get('dialog[open]')
  expect(large.get('h2').text()).toBe('Bild 2 von 2')
  expect(large.get('img').attributes('src')).toBe(url('ZWEI'))
  await large.get('button[aria-label="Schließen"]').trigger('click')
  await settle()
  expect(page.find('dialog[open]').exists()).toBe(false)
  expect(messages.isConnected).toBe(true)

  await click(page, 'Bild 1 von 2, öffnen')
  expect(page.find('dialog[open]').exists()).toBe(true)
  history.back()
  await settle(50)
  expect(page.find('dialog[open]').exists()).toBe(false)
  expect(page.text()).toContain('Zwei Katzen.')
})

it('sagt an der Stelle des Bilds, dass es nicht mehr da ist', async () => {
  computer.pictures.delete(`${ID}/${TURN}/1`)
  const page = await chat()
  await see()
  expect(shown(page)).toEqual([url('EINS')])
  expect(page.get('.tile.gone').text()).toBe('Bild nicht mehr da')
  expect(button(page, 'Bild 1 von 2, öffnen').exists()).toBe(true)
})

it('nennt nur die Zahl, wo der Rechner die Bilder nicht zeigen kann', async () => {
  computer.marks.delete(ID)
  const page = await chat()
  expect(page.find('.tile').exists()).toBe(false)
  expect(page.text()).toContain('2 Bilder')
})

it('lässt nichts vom Bild im Speicher des Browsers, auch nicht nach dem Neuladen', async () => {
  const page = await chat()
  await see()
  await click(page, 'Bild 1 von 2, öffnen')
  await settle(1_000)
  const kept = () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, history.state])
  expect(kept()).not.toContain('EINS')
  page.unmount()
  expect(kept()).not.toContain('EINS')
  const again = await openPage()
  await see()
  expect(again.find('dialog[open] img').attributes('src')).toBe(url('EINS'))
})
