/** Bestehende Sessions an einen Agenten hängen und lösen (remote-control/535). */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeComputer } from './fake-computer'
import { chooseFor, click, narrow, openTab, pairedPage, rowMenu, settle, stubResize } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
const project = crypto.randomUUID()
const mia = { address: 'agent:design', name: 'Mia', role: 'Gestaltung' }
const reviewer = 'agent:reviewer'
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { inbox: true, pulls: true, start: true, control: true })
  computer.projects.push({ id: project, name: 'minimap' })
  computer.inbox.addProject(project, 'minimap')
  const team = computer.inbox.list.projects[0]!
  team.agentChats = true
  team.contacts!.push(mia)
  const written = { writable: true, control: true }
  computer.add({ id: 'a', title: 'Suchindex', projectId: project }, written)
  computer.add({ id: 'b', title: 'Umlaute', projectId: project, origins: [{ session: 'a' }] }, written)
  computer.add({ id: 't', title: 'Server', kind: 'terminal', place: 'terminal', status: 'running', home: project })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
const agents = () => computer.rows.map(({ agent }) => agent)
const orders = () => computer.sent.filter(({ path }) => path === '/assign').map(({ body }) => body)
const headings = (page: VueWrapper) => page.findAll('h2').map((heading) => heading.text())
const dialog = (page: VueWrapper) => page.find('dialog')
const alertIn = (page: VueWrapper) => page.get('dialog [role=alert]').text()
const row = (page: VueWrapper, title: string) =>
  page.findAll('[data-slot=row]').find((one) => one.find('[data-slot=row-title]').text() === title)!
/** Die Übersicht der Sessions; der Reiter „Chats“ zeigt zuerst die Agenten. */
async function sessions(): Promise<VueWrapper> {
  const page = await pairedPage()
  await openTab(page, 'Chats')
  return page
}
async function agentPage(name: string): Promise<VueWrapper> {
  const page = await pairedPage()
  await row(page, name).trigger('click')
  await settle()
  return page
}
async function check(page: VueWrapper, title: string): Promise<void> {
  const label = page.findAll('dialog label').find((one) => one.text().includes(title))!
  await label.get('input').setValue(true)
}

describe('Im Menü der Session', () => {
  it('hängt ein Tipp das ganze Gespräch an; danach lässt es sich nur lösen', async () => {
    const page = await sessions()
    await chooseFor(page, 'Suchindex', 'An einen Agenten hängen')
    expect(
      dialog(page)
        .findAll('[data-slot=row-title]')
        .map((one) => one.text())
    ).toEqual(['Reviewer', 'Mia'])
    expect(dialog(page).text()).toContain('Gestaltung')
    await row(page, 'Mia').trigger('click')
    await settle()
    expect(orders()).toEqual([{ session: 'a', more: ['b'], agent: mia.address }])
    expect(dialog(page).exists()).toBe(false)
    expect(row(page, 'Suchindex').text()).toContain('Mia')
    expect(page.text()).toContain('„Suchindex“ gehört jetzt zu Mia.')
    const entries = (await rowMenu(page, 'Suchindex')).map(({ textContent }) => textContent.trim())
    expect(entries).toContain('Vom Agenten lösen')
    expect(entries).not.toContain('An einen Agenten hängen')
  })

  it('löst das ganze Gespräch', async () => {
    computer.rows.forEach((one) => (one.agent = mia.address))
    const page = await sessions()
    await chooseFor(page, 'Suchindex', 'Vom Agenten lösen')
    await settle()
    expect(orders()).toEqual([{ session: 'a', more: ['b'] }])
    expect(agents()).toEqual([undefined, undefined, mia.address])
  })

  it('schickt einen zweiten Auftrag nach dem ersten, statt ihn zu verschlucken', async () => {
    computer.rows.forEach((one) => (one.agent = mia.address))
    const page = await sessions()
    let answer = () => {}
    const slow = new Promise<void>((done) => (answer = done))
    vi.stubGlobal('fetch', async (...input: Parameters<typeof computer.fetch>) => {
      if (String(input[0]).endsWith('/assign') && !orders().length) await slow
      return computer.fetch(...input)
    })
    await chooseFor(page, 'Suchindex', 'Vom Agenten lösen')
    await chooseFor(page, 'Server', 'Vom Agenten lösen')
    expect(orders()).toEqual([])
    answer()
    await settle()
    await settle()
    expect(orders()).toEqual([
      { session: 'a', more: ['b'] },
      { session: 't', more: [] }
    ])
    expect(agents()).toEqual([undefined, undefined, undefined])
    expect(page.text()).toContain('„Server“ gehört zu keinem Agenten mehr.')
  })

  it('nennt einen deaktivierten Agenten weiter und bietet ihn nicht an', async () => {
    const team = computer.inbox.list.projects[0]!
    team.contacts!.splice(team.contacts!.indexOf(mia), 1)
    team.resting = [mia]
    computer.rows[0]!.agent = mia.address
    const page = await sessions()
    expect(row(page, 'Suchindex').text()).toContain('Mia')
    await chooseFor(page, 'Server', 'An einen Agenten hängen')
    expect(dialog(page).text()).not.toContain('Mia')
  })

  it('findet die Agenten auch für die andere Arbeitskopie desselben Projekts', async () => {
    const copy = crypto.randomUUID()
    computer.inbox.list.projects[0]!.copies = [copy]
    computer.rows[2]!.home = copy
    const page = await sessions()
    await chooseFor(page, 'Server', 'An einen Agenten hängen')
    await row(page, 'Mia').trigger('click')
    await settle()
    expect(orders()).toEqual([{ session: 't', more: [], agent: mia.address }])
  })

  it('nennt den Grund und lässt die Wahl offen, wenn ein anderes Gerät schneller war', async () => {
    computer.state.refuseAssign = 'taken'
    const page = await sessions()
    await chooseFor(page, 'Server', 'An einen Agenten hängen')
    await row(page, 'Mia').trigger('click')
    await settle()
    expect(alertIn(page)).toBe('Gehört inzwischen zu einem anderen Agenten.')
    expect(agents()).toEqual([undefined, undefined, undefined])
  })

  it('sagt, warum es nicht geht, und fehlt ohne das Recht dazu', async () => {
    computer.rows[2]!.closed = true
    const page = await sessions()
    const entry = (await rowMenu(page, 'Server')).find(({ textContent }) => textContent.includes('Agenten hängen'))!
    expect([entry.textContent, entry.hasAttribute('data-disabled')]).toEqual([
      expect.stringContaining('Projekt geschlossen'),
      true
    ])
    page.unmount()
    localStorage.clear()
    history.replaceState(null, '', '/')
    computer.state.control = false
    const without = (await rowMenu(await sessions(), 'Suchindex')).map(({ textContent }) => textContent)
    expect(without.join()).not.toContain('Agenten')
  })
})

it('gruppiert nach Agent: Angehängtes steht unter seinem Namen, ein entfernter Agent zählt nicht', async () => {
  const [index, , server] = computer.rows
  index!.agent = mia.address
  server!.agent = 'agent:entfernt'
  computer.inbox.add(crypto.randomUUID(), {
    row: { projectId: project, title: 'Farbwahl', lead: mia.address, members: [mia.address] }
  })
  const page = await sessions()
  await page.get('select[aria-label="Gruppierung"]').setValue('agent')
  await settle()
  expect(headings(page)).toEqual(['Mia · 2', 'Ohne Zuordnung · 1'])
})

it('trennt zwei gleichnamige Agenten und folgt einem neuen Namen', async () => {
  const twin = { address: 'agent:design-2', name: 'Mia' }
  computer.inbox.list.projects[0]!.contacts!.push(twin)
  computer.rows[0]!.agent = mia.address
  computer.rows[2]!.agent = twin.address
  const page = await sessions()
  expect(row(page, 'Server').text()).toContain('Mia · agent:design-2')
  await page.get('select[aria-label="Gruppierung"]').setValue('agent')
  await settle()
  expect(headings(page)).toEqual(['Mia · agent:design · 1', 'Mia · agent:design-2 · 1'])
  page.unmount()
  twin.name = 'Lea'
  history.replaceState(null, '', '/')
  expect(headings(await pairedPage())).toEqual(['Lea · 1', 'Mia · 1'])
})

describe('Auf der Seite des Agenten', () => {
  it('hängt mehrere auf einmal an, zeigt sie dort und löst sie einzeln', async () => {
    const page = await agentPage('Mia')
    await click(page, 'Bestehende Sessions anhängen')
    await check(page, 'Suchindex')
    await check(page, 'Server')
    await click(page, '2 anhängen')
    await settle()
    expect(orders()).toEqual([{ session: 'a', more: ['b', 't'], agent: mia.address }])
    expect(dialog(page).exists()).toBe(false)
    expect([row(page, 'Suchindex').exists(), row(page, 'Server').exists()]).toEqual([true, true])
    expect(page.text()).toContain('2 Sessions gehören jetzt zu Mia.')
    await click(page, 'Vom Agenten lösen: Server')
    await settle()
    expect(agents()).toEqual([mia.address, mia.address, undefined])
  })

  it('bietet nur an, was zu keinem Agenten gehört, und nichts aus anderen Projekten', async () => {
    computer.rows[0]!.agent = reviewer
    computer.rows[1]!.agent = reviewer
    computer.add({ id: 'x', title: 'Fremd', project: 'andere', projectId: crypto.randomUUID() }, { writable: true })
    // Ein anderes Projekt mit demselben Namen, auch mit einer Session im Terminal, und ein geschlossenes.
    computer.add({
      id: 'z',
      title: 'Vetter im Terminal',
      kind: 'terminal',
      place: 'terminal',
      home: crypto.randomUUID()
    })
    computer.add({ id: 'c', title: 'Zu', kind: 'terminal', place: 'terminal', closed: true })
    computer.add({ id: 'y', title: 'Namensvetter', projectId: crypto.randomUUID() }, { writable: true })
    const page = await agentPage('Mia')
    await click(page, 'Bestehende Sessions anhängen')
    expect(page.findAll('dialog label').map((one) => one.text())).toEqual([expect.stringContaining('Server')])
    await page.get('dialog input[type=search]').setValue('gibt es nicht')
    expect(dialog(page).text()).toContain('Keine Treffer')
  })

  it('fasst die Ziele seiner Sessions zusammen und führt dorthin und zurück (536)', async () => {
    computer.rows[0]!.agent = mia.address
    computer.agentLinks.set(`${project}/${mia.address}`, {
      links: [
        { kind: 'ticket', id: 'chat/01', title: 'Export bauen', working: true, session: 'a' },
        { kind: 'epic', id: 'handy', title: 'Handy', session: 'a' }
      ]
    })
    computer.linked.set('a/ticket/chat%2F01', { title: 'Export bauen', text: 'Alle Spalten.' })
    const page = await agentPage('Mia')
    const section = page.get('section[aria-label="Verknüpft"]')
    expect(section.findAll('li').map((one) => one.text())).toEqual([
      expect.stringMatching(/chat\/01.*Export bauen.*Arbeitet daran/),
      expect.stringMatching(/handy.*Handy/)
    ])
    await section.get('button.target').trigger('click')
    await settle()
    expect(page.text()).toContain('Alle Spalten.')
    await page.findAll('button[aria-label="Zurück"]').at(-1)!.trigger('click')
    await settle()
    expect(page.text()).not.toContain('Alle Spalten.')
    expect(page.find('section[aria-label="Verknüpft"]').exists()).toBe(true)
  })

  it('bietet ein Ziel ohne sichtbare Session nicht zum Antippen an und öffnet über jede, die in der Liste steht', async () => {
    computer.rows[0]!.agent = mia.address
    computer.agentLinks.set(`${project}/${mia.address}`, {
      links: [
        { kind: 'ticket', id: 'chat/01', title: 'Eins', session: 'nirgends' },
        { kind: 'ticket', id: 'chat/02', title: 'Zwei', session: 't' }
      ]
    })
    computer.linked.set('t/ticket/chat%2F02', { title: 'Zwei', text: 'Alle Zeilen.' })
    const page = await agentPage('Mia')
    const section = page.get('section[aria-label="Verknüpft"]')
    expect(section.findAll('li')).toHaveLength(2)
    expect(section.findAll('button.target').map((one) => one.text())).toEqual([expect.stringContaining('Zwei')])
    await section.get('button.target').trigger('click')
    await settle()
    expect(page.text()).toContain('Alle Zeilen.')
  })

  it('zeigt bei einem älteren Rechner, der den Weg nicht kennt, keinen Abschnitt', async () => {
    computer.rows[0]!.agent = mia.address
    const page = await agentPage('Mia')
    expect(row(page, 'Suchindex').exists()).toBe(true)
    expect(page.find('section[aria-label="Verknüpft"]').exists()).toBe(false)
  })

  it('sagt, wenn sich die Ziele nicht laden ließen, statt keine zu zeigen, und versucht es auf Wunsch noch einmal', async () => {
    computer.rows[0]!.agent = mia.address
    const place = `${project}/${mia.address}`
    computer.agentLinks.set(place, {} as never)
    const page = await agentPage('Mia')
    const section = page.get('section[aria-label="Verknüpft"]')
    expect(section.get('[role="alert"]').text()).toBe('Nicht geladen')
    computer.agentLinks.set(place, { links: [{ kind: 'epic', id: 'handy', title: 'Handy', session: 'a' }] })
    await section.get('button').trigger('click')
    await settle()
    expect(section.find('[role="alert"]').exists()).toBe(false)
    expect(section.findAll('li')).toHaveLength(1)
  })

  it('lässt ohne das Recht weder anhängen noch lösen', async () => {
    computer.rows[0]!.agent = mia.address
    computer.state.control = false
    const page = await agentPage('Mia')
    expect(row(page, 'Suchindex').exists()).toBe(true)
    expect(page.text()).not.toContain('Bestehende Sessions anhängen')
    expect(page.find('[aria-label^="Vom Agenten lösen"]').exists()).toBe(false)
  })
})
