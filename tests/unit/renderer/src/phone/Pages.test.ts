/** Berichte am Handy (remote-control/143): Karte im Chat, Liste, geöffneter Bericht, Verweise und die Erlaubnis. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SURE_MS } from '@src/renderer/src/phone/composables/use-sure-gone'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openPart, openTab, pairedPage, settle } from './phone-page'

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

  it('sagt statt eines toten Knopfs, dass ein Bericht nicht mehr aufbewahrt ist (remote-control/256)', async () => {
    const gone = {
      id: 'weg',
      title: '',
      purpose: 'report' as const,
      project: 'minimap',
      changedMs: 0,
      gone: true as const
    }
    computer.marks.set(CHAT, { pages: [{ at: 2, page: gone }] })
    const page = await openChat()
    expect(card(page).element.tagName).toBe('DIV')
    expect(card(page).text()).toContain('Nicht mehr aufbewahrt')
    expect(card(page).text()).not.toContain('Am Rechner öffnen')
    await tap(card(page))
    expect(heading(page)).toBe('Projektleitung')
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

describe('Zeichen am Ende des Auftrags (remote-control/254)', () => {
  const mark = (page: VueWrapper) => page.find('[data-slot="page-mark"]')
  it('steht unter der Antwort, die Karte bleibt; es öffnet den Bericht und führt auf sich zurück', async () => {
    const row = addReport()
    computer.marks.set(CHAT, { pages: [{ at: 1, page: row }], made: [{ at: 2, pages: [row] }] })
    const page = await openChat()
    expect(card(page).text()).toContain('Stand')
    expect(page.get('.more').find('[data-slot="page-mark"]').exists()).toBe(true)
    expect(mark(page).attributes('aria-label')).toBe('Bericht öffnen: Stand')
    expect(mark(page).text()).toBe('')
    await tap(mark(page))
    expect(heading(page)).toBe('Stand')
    await back(page)
    expect(heading(page)).toBe('Projektleitung')
    expect(document.activeElement).toBe(mark(page).element)
  })

  it('nennt bei mehreren die Anzahl und zeigt sie zur Wahl', async () => {
    const row = addReport()
    const second = computer.pages.add({ id: 'zwei', title: 'Zweiter' })
    computer.marks.set(CHAT, { made: [{ at: 2, pages: [row, second] }] })
    const page = await openChat()
    expect(mark(page).text()).toBe('2')
    expect(mark(page).attributes('aria-label')).toBe('2 Berichte öffnen')
    await tap(mark(page))
    const choices = page.get('dialog').findAll('[data-slot="row"]')
    expect(choices.map((choice) => choice.get('[data-slot="row-title"]').text())).toEqual(['Stand', 'Zweiter'])
    await tap(choices[1]!)
    expect(heading(page)).toBe('Zweiter')
  })

  it('steht ohne abschließende Antwort nach der letzten Zeile und fehlt bei allem, was nur der Rechner zeigt', async () => {
    const row = addReport()
    const quiz = { ...row, id: 'q', title: 'Quiz', purpose: 'quiz' as const }
    computer.add({ id: CHAT, title: 'Projektleitung' }, { writable: true })
    computer.histories.set(CHAT, [
      { kind: 'message', role: 'user', text: 'Wie steht es?' },
      { kind: 'tool', name: 'Befehl', target: 'ls', subagent: false },
      { kind: 'message', role: 'user', text: 'Und jetzt?' },
      { kind: 'message', role: 'assistant', text: 'Fertig.' }
    ])
    computer.marks.set(CHAT, {
      made: [
        { at: 2, pages: [row] },
        { at: 4, pages: [quiz] }
      ]
    })
    const page = await pairedPage()
    await open(page)
    expect(page.findAll('[data-slot="page-mark"]')).toHaveLength(1)
    expect(page.get('.more').find('[data-slot="page-mark"]').exists()).toBe(false)
  })
})

describe('Erstellt in „Mehr zum Chat“ (remote-control/255)', () => {
  const made = (page: VueWrapper) => page.find('dialog section[aria-label="Erstellt"]')
  const titles = (page: VueWrapper) =>
    made(page)
      .findAll('[data-slot="row-title"]')
      .map((title) => title.text())
  async function openSheet(count: number, purpose?: 'quiz'): Promise<VueWrapper> {
    const pages = Array.from({ length: count }, (_none, nth) =>
      computer.pages.add({ id: `b${nth}`, title: `Bericht ${nth}`, changedMs: nth, ...(purpose && { purpose }) })
    )
    const about = { quota: [], project: 'minimap', ...(count > 0 && { pages }) }
    computer.abouts.set(CHAT, { known: about, fresh: about })
    const page = await openChat()
    await tap(page.get('.meter'))
    if (count) await openPart(page, 'Verlauf')
    return page
  }

  it('nennt Titel, Art und Zeit und führt vom Bericht wieder ins Blatt auf dieselbe Zeile', async () => {
    const page = await openSheet(2)
    expect(titles(page)).toEqual(['Bericht 0', 'Bericht 1'])
    expect(made(page).text()).toMatch(/Bericht.*Angelegt/)
    await tap(made(page).findAll('[data-slot="row"]')[1]!)
    expect(heading(page)).toBe('Bericht 1')
    await back(page)
    expect(document.activeElement).toBe(made(page).findAll('[data-slot="row"]')[1]!.element)
  })

  it('zeigt die neuesten fünf, auf einen Tipp alle, und nach dem Zurück die ältere wieder', async () => {
    const page = await openSheet(7)
    expect(titles(page)).toHaveLength(5)
    await click(page, 'Alle 7 anzeigen')
    expect(titles(page)).toHaveLength(7)
    await tap(made(page).findAll('[data-slot="row"]')[6]!)
    await back(page)
    expect(titles(page)).toHaveLength(7)
    expect(document.activeElement).toBe(made(page).findAll('[data-slot="row"]')[6]!.element)
  })

  it('fehlt ohne Seiten', async () => {
    expect(made(await openSheet(0)).exists()).toBe(false)
  })

  it('verweist bei allem, was kein Bericht ist, auf den Rechner', async () => {
    const page = await openSheet(1, 'quiz')
    expect(made(page).text()).toContain('Am Rechner öffnen')
    expect(made(page).find('button').exists()).toBe(false)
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
    await settle(SURE_MS)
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

it('nennt die Aufbewahrung und den Weg am Rechner, ändert sie aber nicht (remote-control/256)', async () => {
  computer.pages.list.retention = '90-days'
  const page = await pairedPage()
  await openList(page)
  expect(page.text()).toContain('Aufbewahrung')
  expect(page.text()).toContain('90 Tage')
  expect(page.text()).toContain('Ändern am Rechner: Einstellungen, „Entscheidungen“')
  expect(page.findAll('select')).toHaveLength(0)
})
