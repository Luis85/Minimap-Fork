// @vitest-environment happy-dom
/** Ungelesene Chats in der Liste und wann einer als gelesen gilt (remote-control/294). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteRow } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage, rowMenu, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let hidden = false
let resize: () => void
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers()
  hidden = false
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
  ;({ resize } = stubResize())
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const HOLD = 500
const add = (id: string, more: Partial<RemoteRow> = {}, sequence = 4) =>
  computer.add({ id, title: `Chat ${id}`, kind: 'native', ...more }, { writable: true, sequence })
const rowOf = (page: VueWrapper, title: string) =>
  page.findAll('[data-slot=row]').find((row) => row.get('[data-slot=row-title]').text() === title)!
/** Ob der Titel kräftig steht, und was ein Vorleser dazu sagt. */
function look(page: VueWrapper, title: string) {
  const row = rowOf(page, title)
  const classes = row.get('[data-slot=row-title]').classes()
  const said = row.findAll('.sr-only').map((one) => one.text())
  return {
    strong: classes.includes('text-highlighted'),
    fine: classes.includes('text-toned'),
    weight: classes.filter((name) => name.startsWith('font-')),
    said: said.filter((word) => word.includes('gelesen'))
  }
}

describe('in der Liste', () => {
  it('steht Ungelesenes kräftiger und Gelesenes feiner, beides mit derselben Schriftstärke', async () => {
    add('neu', { unread: true })
    add('alt')
    const page = await pairedPage()
    expect(look(page, 'Chat neu')).toEqual({ strong: true, fine: false, weight: ['font-medium'], said: ['Ungelesen'] })
    expect(look(page, 'Chat alt')).toEqual({ strong: false, fine: true, weight: ['font-medium'], said: [] })
  })

  it('bleibt „braucht dich“ davon getrennt, und der Reiter zählt nur das', async () => {
    add('neu', { unread: true, status: 'free' })
    add('frage', { status: 'needs-you' })
    const page = await pairedPage()
    expect(look(page, 'Chat frage').strong).toBe(false)
    expect(rowOf(page, 'Chat frage').get('[data-slot=state]').text()).toBe('braucht dich')
    expect(page.findAll('nav.tabs button').map((tab) => tab.text())).toContain('Chats1 braucht dich')
  })

  it('hat jeder Zweig seinen Stand; verdeckt die Liste einen ungelesenen, zeigt es der oberste Chat', async () => {
    add('a')
    const from = { origins: [{ session: 'a' }] }
    for (const id of ['b', 'c', 'd']) add(id, { ...from, status: 'running' })
    add('e', { ...from, status: 'free', unread: true })
    const page = await pairedPage()
    expect(look(page, 'Chat a')).toMatchObject({ strong: true, said: ['Zweige mit Ungelesenem'] })
    await click(page, '1 weiterer Zweig')
    expect(look(page, 'Chat a')).toMatchObject({ strong: false, said: [] })
    expect(look(page, 'Chat e')).toMatchObject({ strong: true, said: ['Ungelesen'] })
    expect(look(page, 'Chat b').strong).toBe(false)
  })
})

describe('gelesen ist ein Chat', () => {
  it.each([
    ['App', false],
    ['Server', true]
  ])('sobald sein Ende zu sehen war (%s)', async (_place, served) => {
    computer.state.served = served
    add('chat', { unread: true })
    const page = await pairedPage()
    await settle(HOLD)
    expect(computer.seen).toEqual([])
    await open(page)
    await settle(HOLD)
    expect(computer.seen).toEqual([{ session: 'chat', sequence: 4 }])
  })

  it('nicht durch das Menü seiner Zeile', async () => {
    add('chat', { unread: true })
    const page = await pairedPage()
    await rowMenu(page, 'Chat chat')
    await settle(HOLD)
    expect(computer.seen).toEqual([])
  })

  it('nicht, solange man weiter oben liest', async () => {
    add('chat', { unread: true })
    const page = await pairedPage()
    await open(page)
    const box = page.get('.log').element
    Object.defineProperties(box, { clientHeight: { value: 100 }, scrollHeight: { value: 900 } })
    resize()
    box.scrollTop = 100
    box.dispatchEvent(new Event('scroll'))
    await settle(HOLD)
    expect(computer.seen).toEqual([])
    box.scrollTop = 800
    box.dispatchEvent(new Event('scroll'))
    await settle(HOLD)
    expect(computer.seen).toHaveLength(1)
  })

  it('nicht bei gesperrtem Handy', async () => {
    add('chat', { unread: true })
    const page = await pairedPage()
    hidden = true
    await open(page)
    await settle(HOLD)
    expect(computer.seen).toEqual([])
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    await settle(HOLD)
    expect(computer.seen).toHaveLength(1)
  })

  it('erst, wenn der Agent fertig ist; wer vorher geht, hat bis dahin gelesen', async () => {
    add('chat', { status: 'running' })
    const page = await pairedPage()
    await open(page)
    await settle(HOLD)
    expect(computer.seen).toEqual([])
    await openTab(page, 'Einstellungen')
    expect(computer.seen).toEqual([{ session: 'chat', sequence: 4 }])
  })

  it('im Terminal gar nicht: Davon weiß Minimap nichts', async () => {
    add('chat', { kind: 'terminal' })
    const page = await pairedPage()
    await open(page)
    await settle(HOLD)
    expect(computer.seen).toEqual([])
  })
})
