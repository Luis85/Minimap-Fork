/** Von der Mindmap aus in die gewählte Session schreiben oder von ihr abzweigen (remote-control/308). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { SURE_MS } from '@src/renderer/src/phone/composables/use-sure-gone'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remotePaths, type RemoteStart, type RemoteView } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, pairedPage, settle, stubResize } from './phone-page'

const P = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { start: true, control: true })
  computer.projects.push({ id: P, name: 'minimap' })
  computer.offers.set(P, {
    worktree: true,
    providers: [
      {
        ...{ id: 'claude', state: 'ready', profiles: ['ask-first'] },
        models: [{ id: 'opus', efforts: [], defaultEffort: null }]
      }
    ]
  })
  chat('a', 'Export')
  chat('b', 'Format', 'a')
  chat('c', 'Rechte', 'a')
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

function chat(id: string, title: string, from?: string): void {
  const nth = computer.rows.length + 1
  computer.add(
    { ...{ id, title, projectId: P, nth, gist: `Kern ${id}` }, ...(from && { origins: [{ session: from }] }) },
    { writable: true }
  )
}
const nodes = (page: VueWrapper) => page.findAll('[data-slot=node]')
const field = (page: VueWrapper) => page.get<HTMLTextAreaElement>('.view textarea')
const heading = (page: VueWrapper) => page.get('.view h1').text()
const name = (page: VueWrapper) => page.get('.view [data-slot=target-title]').text()
const line = (page: VueWrapper) => page.get('.view [data-slot=target-line]').text()
const active = (page: VueWrapper) => page.findAll('[data-slot=node][aria-current]').map((node) => node.text())
const prompts = () => computer.sent.filter(({ path }) => path === remotePaths.prompt).map(({ body }) => body)
async function tap(page: VueWrapper, at: number): Promise<void> {
  await nodes(page)[at]!.trigger('click')
  await settle()
}
/** Aus dem Chat „Export“ in die Mindmap. */
async function mapped(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  await page.get('.view .phone-composer .beside .way').trigger('click')
  await settle()
  return page
}
async function send(page: VueWrapper, text: string): Promise<void> {
  await field(page).setValue(text)
  await page.get('.view .send').trigger('click')
  await settle()
}
async function becomes(id: string, view: Partial<RemoteView>): Promise<void> {
  computer.views.set(id, { ...computer.views.get(id)!, ...view })
  computer.changed()
  await settle()
}

describe('Wählen', () => {
  it('beginnt mit dem Chat, aus dem man kam; ein Tipp wählt einen anderen, ohne dass die Karte springt', async () => {
    const page = await mapped()
    expect(name(page)).toBe('Export')
    expect(active(page)).toEqual([expect.stringContaining('Export')])
    const area = page.get('.area').element
    area.scrollLeft = 70
    area.scrollTop = 30
    await tap(page, 1)
    expect(name(page)).toBe('Format')
    expect(active(page)).toEqual([expect.stringContaining('Format')])
    // Auch ohne Farbe: ein Zeichen am Knoten, und zum Vorlesen ein Satz.
    expect(nodes(page)[1]!.find('[data-slot=active] svg').exists()).toBe(true)
    expect(page.findAll('[data-slot=active]')).toHaveLength(1)
    expect(nodes(page)[1]!.get('.sr-only').text()).toBe('Gewählt, noch einmal tippen öffnet den Chat')
    expect(page.get('.area').element).toBe(area)
    expect([area.scrollLeft, area.scrollTop]).toEqual([70, 30])
  })

  it('öffnet den gewählten Chat mit dem Knopf im Feld oder einem zweiten Tipp', async () => {
    const page = await mapped()
    const way = () => page.get('.view .phone-composer .beside .way')
    expect(way().attributes('aria-label')).toBe('Zurück zum Chat: Export')
    await tap(page, 1)
    expect(way().attributes('aria-label')).toBe('Chat öffnen: Format')
    await way().trigger('click')
    await settle()
    expect([heading(page), nodes(page).length]).toEqual(['Format', 0])
    await page.get('.view .phone-composer .beside .way').trigger('click')
    await settle()
    await tap(page, 2)
    await tap(page, 2)
    expect([heading(page), nodes(page).length]).toEqual(['Rechte', 0])
  })

  it('ist nach dem Zusammenführen wieder beim vorher gewählten', async () => {
    const page = await mapped()
    await tap(page, 1)
    await click(page, 'Zusammenführen')
    expect(active(page)).toEqual([])
    await tap(page, 2)
    await click(page, 'Abbrechen')
    expect(name(page)).toBe('Format')
    expect(active(page)).toEqual([expect.stringContaining('Format')])
  })
})

describe('Schreiben', () => {
  it('schickt in den gewählten Chat, die Karte bleibt offen, und sein Knoten zeigt es', async () => {
    const page = await mapped()
    await tap(page, 1)
    await send(page, 'Lieber JSON')
    expect(prompts()).toEqual([expect.objectContaining({ id: 'b', prompt: 'Lieber JSON' })])
    expect(nodes(page)).toHaveLength(3)
    expect(field(page).element.value).toBe('')
    computer.histories.set('b', [{ kind: 'message', role: 'user', text: 'Lieber JSON' }])
    await becomes('b', { status: 'running', writable: false, queues: true })
    expect(nodes(page)[1]!.text()).toContain('Du: Lieber JSON')
    expect(nodes(page)[0]!.text()).toContain('Kern a')
  })

  it('zeigt am Knoten, was am Rechner auf das Ende des Laufs wartet', async () => {
    await computerRuns()
    const page = await mapped()
    await tap(page, 1)
    await send(page, 'Danach Tests')
    await becomes('b', { waiting: { messages: [{ id: 'w1', text: 'Danach Tests' }] } })
    expect(prompts()).toHaveLength(1)
    expect(line(page)).toContain('Danach Tests')
    expect(nodes(page)[1]!.text()).toContain(line(page))
  })
  const computerRuns = async (): Promise<void> => {
    computer.views.set('b', { ...computer.views.get('b')!, status: 'running', writable: false, queues: true })
  }

  it('behält je Chat seinen Text, denselben wie im Chat', async () => {
    const page = await mapped()
    await field(page).setValue('Für Export')
    await tap(page, 1)
    expect(field(page).element.value).toBe('')
    await field(page).setValue('Für Format')
    await tap(page, 0)
    expect(field(page).element.value).toBe('Für Export')
    await tap(page, 1)
    await tap(page, 1)
    expect([heading(page), field(page).element.value]).toEqual(['Format', 'Für Format'])
    expect(prompts()).toEqual([])
  })
})

it('zweigt erst nach „Abzweigen“ ab, vom gewählten Chat, und sagt es vorher', async () => {
  computer.starts.push({ row: { ...computer.rows[1]!, id: 'neu', title: 'Neu' } })
  const page = await mapped()
  await tap(page, 1)
  const button = () => page.get('.view .phone-composer .send')
  await field(page).setValue('Nur Admins')
  expect(button().attributes('aria-label') ?? button().text()).toBe('Senden')
  await page.get('.view .phone-composer .split').trigger('click')
  expect(page.get('.view .phone-composer .place').text()).toBe('Ab „Format“')
  expect(button().attributes('aria-label') ?? button().text()).toBe('Abzweigen')
  expect(field(page).element.value).toBe('Nur Admins')
  await button().trigger('click')
  await settle()
  expect(computer.sent.at(-1)?.body as RemoteStart).toMatchObject({
    ...{ folder: 'branch', prompt: 'Nur Admins' },
    branches: [{ session: 'b' }]
  })
  expect(prompts()).toEqual([])
})

describe('Nimmt der gewählte Chat nichts an, steht der Grund da, und der Text bleibt', () => {
  const help = (page: VueWrapper) => page.findAll('.view [data-slot=target] button').at(-1)!
  const locked = (page: VueWrapper) => page.get('.view .send').attributes('disabled') !== undefined

  it('eine Freigabe steht offen: „Anfrage ansehen“ öffnet ihn', async () => {
    const page = await mapped()
    await tap(page, 1)
    await field(page).setValue('Weiter')
    const request = {
      runId: 'r',
      requestId: 'q',
      actionId: 'x',
      canApprove: true,
      kind: 'command' as const,
      subject: 'npm test'
    }
    await becomes('b', { status: 'needs-you', writable: false, requests: [request] })
    expect(line(page)).toContain('npm test')
    expect([locked(page), field(page).element.value]).toEqual([true, 'Weiter'])
    expect(help(page).text()).toBe('Anfrage ansehen')
    await help(page).trigger('click')
    await settle()
    expect([heading(page), nodes(page).length]).toEqual(['Format', 0])
  })

  it('sein Projekt ist geschlossen: „Chat öffnen“', async () => {
    const page = await mapped()
    await tap(page, 1)
    await field(page).setValue('Weiter')
    await becomes('b', { writable: false, closed: true })
    expect(line(page)).toContain('Projekt')
    expect([locked(page), field(page).element.value]).toEqual([true, 'Weiter'])
    expect(help(page).text()).toBe('Chat öffnen')
  })

  it('er liegt im Archiv: Die Karte bleibt, „Anderer Chat“ führt zum ersten', async () => {
    const page = await mapped()
    await tap(page, 1)
    await field(page).setValue('Weiter')
    computer.views.delete('b')
    computer.rows.splice(1, 1)
    computer.changed()
    await settle(SURE_MS)
    await settle()
    expect(line(page)).toBe('Diese Session ist nicht mehr verfügbar.')
    expect([locked(page), field(page).element.value]).toEqual([true, 'Weiter'])
    expect(nodes(page)).toHaveLength(2)
    expect(page.find('.view .split').exists()).toBe(false)
    expect(help(page).text()).toBe('Anderer Chat')
    await help(page).trigger('click')
    await settle()
    expect(name(page)).toBe('Export')
  })
})
