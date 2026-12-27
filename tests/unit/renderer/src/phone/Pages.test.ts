/** Berichte am Handy (remote-control/143): Karte im Chat, Liste, geöffneter Bericht, Verweise und die Erlaubnis. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle } from './phone-page'

const CHAT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const PROJECT = '7d1f0c52-6f0b-4a55-8a2e-1b2f3c4d5e6f'
const table = {
  ...{ id: 'arbeit', title: 'In Arbeit' },
  columns: [
    { key: 'ticket', label: 'Ticket', kind: 'text' as const },
    { key: 'stand', label: 'Stand', kind: 'text' as const }
  ],
  rows: [{ rowId: 'eins', cells: ['remote-control/143', 'im Bau, danach #12'] }]
}

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, control: true })
  computer.pages.list.projects.push({ id: PROJECT, name: 'minimap', access: 'on' })
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const card = (page: VueWrapper) => page.find('[data-slot="page-card"]')
/** Auf dem schmalen Bildschirm liegt das Geöffnete über der Liste. */
const heading = (page: VueWrapper) => page.findAll('h1').at(-1)!.text()
const rows = (page: VueWrapper) =>
  page.findAll('[data-slot="row"]').filter((row) => /Angelegt|Aktualisiert/.test(row.text()))
const links = (page: VueWrapper) => page.findAll('[data-slot="page-link"]')
const link = (page: VueWrapper, text: string) => links(page).find((item) => item.text() === text)!
async function back(page: VueWrapper): Promise<void> {
  await page.get('.back').trigger('click')
  await settle()
}
async function tap(target: { trigger(event: string): Promise<void> }): Promise<void> {
  await target.trigger('click')
  await settle()
}
/** Ein Bericht, der sein Ticket und einen Pull Request nennt. */
function addReport() {
  const pull = computer.addPull({ id: 'p', number: 12, title: 'CSV-Export' })
  const view = { description: '', author: 'kim', assignees: [], branch: 'csv', base: 'main' }
  computer.pullViews.set('p', { row: pull, view: { ...view, tickets: { items: [], total: 0 } } })
  const row = computer.pages.add(
    { id: 'stand', title: 'Stand' },
    { summary: 'Zwei Tickets fertig, fremd/9 nicht.', tables: [table] },
    {
      'remote-control/143': { kind: 'ticket', ticket: 'remote-control/143' },
      '#12': { kind: 'pull', pull }
    }
  )
  computer.pages.tickets.set('stand/remote-control/143', {
    ...{ ticket: 'remote-control/143', title: 'Berichte öffnen', text: 'Der Nutzer liest den Stand.' }
  })
  return row
}
async function openChat(): Promise<VueWrapper> {
  computer.add({ id: CHAT, title: 'Projektleitung' }, { writable: true })
  computer.histories.set(CHAT, [
    { kind: 'message', role: 'user', text: 'Wie steht es?' },
    { kind: 'message', role: 'assistant', text: 'Siehe Bericht.' }
  ])
  const page = await pairedPage()
  await open(page)
  return page
}
async function openList(page: VueWrapper): Promise<void> {
  await openTab(page, 'Projekte')
  await click(page, 'Berichte')
}

describe('Karte im Chat', () => {
  it('erscheint ohne Neuladen, öffnet den Bericht und führt zurück in den Chat, mit dem Fokus auf ihr', async () => {
    const page = await openChat()
    expect(card(page).exists()).toBe(false)
    const row = addReport()
    computer.marks.set(CHAT, { pages: [{ at: 2, page: row }] })
    computer.changed()
    await settle(1_000)
    expect(card(page).text()).toContain('Stand')
    expect(card(page).text()).toContain('Angelegt')
    await tap(card(page))
    expect(heading(page)).toBe('Stand')
    expect(page.text()).toContain('Zwei Tickets fertig')
    await back(page)
    expect(heading(page)).toBe('Projektleitung')
    expect(document.activeElement).toBe(card(page).element)
  })

  it('verweist bei allem, was kein Bericht ist, auf den Rechner und öffnet nichts', async () => {
    const quiz = { id: 'q', title: 'Quiz', purpose: 'quiz' as const, project: 'minimap', changedMs: 0 }
    computer.marks.set(CHAT, { pages: [{ at: 2, page: quiz }] })
    const page = await openChat()
    expect(card(page).element.tagName).toBe('DIV')
    expect(card(page).text()).toContain('Am Rechner öffnen')
    await tap(card(page))
    expect(heading(page)).toBe('Projektleitung')
  })
})

describe('Liste der Berichte', () => {
  it('zeigt sie in der Folge des Rechners und ohne Fragen und Quiz', async () => {
    computer.pages.add({ id: 'neu', title: 'Neu' })
    computer.pages.add({ id: 'q', title: 'Quizfrage', purpose: 'quiz' })
    computer.pages.add({ id: 'alt', title: 'Alt', changedMs: 86_400_000, revised: true })
    const page = await pairedPage()
    await openList(page)
    expect(rows(page).map((row) => row.get('[data-slot="row-title"]').text())).toEqual(['Neu', 'Alt'])
    expect(page.text()).toContain('Aktualisiert')
    await tap(rows(page)[1]!)
    expect(heading(page)).toBe('Alt')
    await back(page)
    expect(heading(page)).toBe('Berichte')
  })

  it('sagt, ob Chats welche anlegen dürfen, und nimmt es nach einem Tipp zurück', async () => {
    const page = await pairedPage()
    await openList(page)
    expect(page.text()).toContain('Noch keine Berichte')
    await tap(page.get('[aria-label="Zurücknehmen: minimap"]'))
    expect(computer.pages.allow).toHaveBeenCalledExactlyOnceWith({ project: PROJECT, on: false })
    expect(page.find('[aria-label="Erlauben: minimap"]').exists()).toBe(true)
    computer.pages.allow.mockReturnValueOnce({ reason: 'unsaved' })
    await tap(page.get('[aria-label="Erlauben: minimap"]'))
    expect(page.get('[role="alert"]').text()).toBe('Nicht gespeichert')
  })

  it('lässt ein Gerät ohne das Recht nur lesen', async () => {
    computer.state.control = false
    const page = await pairedPage()
    await openList(page)
    expect(page.text()).toContain('Erlaubt')
    expect(page.find('[aria-label="Zurücknehmen: minimap"]').exists()).toBe(false)
  })
})

describe('Geöffneter Bericht', () => {
  async function opened(): Promise<VueWrapper> {
    addReport()
    const page = await pairedPage()
    await openList(page)
    await tap(rows(page)[0]!)
    return page
  }

  it('macht nur antippbar, was der Rechner auflöst', async () => {
    const page = await opened()
    expect(links(page).map((item) => item.text())).toEqual(['remote-control/143', '#12'])
    expect(page.text()).toContain('fremd/9')
  })

  it('öffnet ein Ticket und führt zurück auf den Verweis', async () => {
    const page = await opened()
    await tap(link(page, 'remote-control/143'))
    expect(heading(page)).toBe('Berichte öffnen')
    expect(page.text()).toContain('Der Nutzer liest den Stand.')
    await back(page)
    expect(heading(page)).toBe('Stand')
    expect(document.activeElement).toBe(link(page, 'remote-control/143').element)
  })

  it('öffnet einen Pull Request und führt zurück in den Bericht', async () => {
    const page = await opened()
    await tap(link(page, '#12'))
    expect(heading(page)).toContain('CSV-Export')
    await back(page)
    expect(heading(page)).toBe('Stand')
    expect(document.activeElement).toBe(link(page, '#12').element)
  })

  it('zeigt eine neue Fassung mit ihrer Uhrzeit, ohne die Ansicht neu aufzubauen', async () => {
    const page = await opened()
    const reading = page.get('article').element
    const was = computer.pages.opened.get('stand')!
    computer.pages.opened.set('stand', {
      ...was,
      row: { ...was.row, changedMs: 0, revised: true },
      report: { ...was.report!, summary: 'Alle drei fertig.' }
    })
    await settle(11_000)
    expect(page.text()).toContain('Alle drei fertig.')
    expect(page.text()).toContain('Aktualisiert')
    expect(page.get('article').element).toBe(reading)
  })

  it('schließt sich mit einem Satz, wenn es ihn nicht mehr gibt', async () => {
    const page = await opened()
    computer.pages.opened.delete('stand')
    await settle(11_000)
    expect(heading(page)).toBe('Berichte')
    expect(page.text()).toContain('Dieser Bericht ist nicht mehr verfügbar.')
  })
})

describe('Eigene Seite eines Agenten (remote-control/144)', () => {
  const address = (digit: string) => `/draft/${digit.repeat(64)}/index.html`
  async function drawn(): Promise<VueWrapper> {
    const row = computer.pages.add({ id: 'entwurf', title: 'Luftig' })
    computer.pages.opened.set('entwurf', { row, links: {}, draft: address('a') })
    const page = await pairedPage()
    await openList(page)
    await tap(rows(page)[0]!)
    return page
  }

  it('läuft im abgeschotteten Rahmen; Titel und „Zurück“ stehen außerhalb und bleiben', async () => {
    const page = await drawn()
    const frame = page.get('iframe')
    expect(frame.attributes()).toMatchObject({
      ...{ src: address('a'), title: 'Luftig' },
      ...{ sandbox: 'allow-scripts allow-forms', referrerpolicy: 'no-referrer' }
    })
    expect(heading(page)).toBe('Luftig')
    expect(frame.element.closest('section')!.querySelector('header .back')).not.toBeNull()
    expect(frame.element.closest('header')).toBeNull()
    await back(page)
    expect(heading(page)).toBe('Berichte')
    expect(page.find('iframe').exists()).toBe(false)
  })

  it('geht nach „Zurück“ über die Sprünge der Seite hinweg, ohne sie wieder zu öffnen', async () => {
    const page = await drawn()
    const own = (history.state as { place: number }).place
    // Zwei Sprünge in der Seite: Je ein Schritt zurück führt erst zum vorigen, beide tragen die Stelle der Seite.
    vi.spyOn(history, 'go').mockImplementation(() => {})
    let left = 2
    const step = vi.spyOn(history, 'back').mockImplementation(() => {
      const place = --left ? own : own - 1
      history.replaceState({ place }, '')
      dispatchEvent(new PopStateEvent('popstate', { state: { place } }))
    })
    await back(page)
    await settle(2_000)
    expect(step).toHaveBeenCalledTimes(2)
    expect(page.find('iframe').exists()).toBe(false)
    expect(heading(page)).toBe('Berichte')
  })

  it('lädt erst eine neue Fassung neu', async () => {
    const page = await drawn()
    const frame = page.get('iframe').element
    await settle(11_000)
    expect(page.get('iframe').element).toBe(frame)
    expect(page.get('iframe').attributes('src')).toBe(address('a'))
    const was = computer.pages.opened.get('entwurf')!
    computer.pages.opened.set('entwurf', { ...was, draft: address('b') })
    await settle(11_000)
    expect(page.get('iframe').attributes('src')).toBe(address('b'))
  })
})

it('zeigt die Bitte eines Chats um Berichte und schickt das Ja', async () => {
  const subject = 'Alle Chats in „minimap“ dürfen Berichte anlegen.'
  const request = { requestId: 'q', actionId: 'a', runId: 'r', kind: 'pages' as const, subject, canApprove: true }
  computer.add({ id: CHAT, status: 'needs-you' }, { status: 'needs-you', runId: 'r', requests: [request] })
  const page = await pairedPage()
  await open(page)
  await settle(1_000)
  expect(page.text()).toContain(subject)
  await click(page, 'Für dieses Projekt erlauben')
  expect(computer.actions()).toMatchObject([{ decision: 'approve', requestId: 'q' }])
})
