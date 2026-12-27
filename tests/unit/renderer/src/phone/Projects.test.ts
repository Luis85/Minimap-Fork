// Die Projektauswahl, mit der die Handyseite beginnt (remote-control/83, 208): wählen, am Rechner öffnen, merken.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { remotePaths } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, openPage, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  narrow()
  computer = fakeComputer()
  computer.state.start = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  page.unmount()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const shop = { id: crypto.randomUUID(), name: 'shop' }
const minimap = { id: crypto.randomUUID(), name: 'minimap' }
const offer = {
  worktree: true,
  providers: [
    {
      id: 'claude',
      state: 'ready' as const,
      models: [{ id: 'opus', efforts: [], defaultEffort: null }],
      profiles: ['read-only' as const]
    }
  ]
}
/** Eine Zeile der Auswahl; an ihr kann noch stehen, wie viele Chats dich brauchen. */
const project = (name: string) => page.findAll('.master [data-slot="row"]').find((row) => row.text().startsWith(name))!
/** Ohne die Zeile „Berichte“, die unter den Projekten steht (remote-control/143). */
const names = () =>
  page
    .findAll('.master :is([data-slot="row-title"], [data-slot=row-title])')
    .map((title) => title.text())
    .filter((name) => name !== 'Berichte')
const chosen = () => page.findAll('.master [aria-current] [data-slot="row-title"]').map((title) => title.text())
const tab = () => page.get('nav.tabs [aria-current]').text()
async function pick(name: string): Promise<void> {
  await project(name).trigger('click')
  await settle()
}
/** Die Seite neu geöffnet, wie vom Homescreen: Der Weg von vorhin ist weg. */
async function fresh(): Promise<VueWrapper> {
  sessionStorage.clear()
  history.replaceState(null, '')
  localStorage.setItem('minimap-profil', 'zugang')
  return await openPage()
}

it('beginnt mit der Projektauswahl, nennt das zuletzt gewählte und zeigt danach nur dessen Chats', async () => {
  computer.projects.push(minimap, shop)
  computer.add({ id: 'Titelzeile', project: 'minimap' })
  page = await fresh()
  expect(tab()).toBe('Projekte')
  expect(names()).toEqual(['minimap', 'shop', 'Alle Projekte'])
  await pick('shop')
  expect(tab()).toBe('Chats')
  expect(page.get('.master header').text()).toContain('shop')
  expect(page.text()).not.toContain('Titelzeile')
  // Neuladen bleibt an der Stelle, neu geöffnet beginnt es bei der Auswahl.
  page.unmount()
  page = await openPage()
  expect(tab()).toBe('Chats')
  page.unmount()
  page = await fresh()
  expect(tab()).toBe('Projekte')
  expect(chosen()).toEqual(['shop'])
  expect(project('shop').text()).toContain('zuletzt gewählt')
  await pick('Alle Projekte')
  expect(page.text()).toContain('Titelzeile')
  expect(computer.open).not.toHaveBeenCalled()
})

it('nennt an jedem offenen Projekt, wie viele Chats dich brauchen', async () => {
  computer.projects.push(minimap, shop)
  computer.add({ id: 'a', status: 'needs-you' })
  computer.add({ id: 'b', status: 'needs-you' })
  computer.add({ id: 'c', project: 'shop', status: 'running' })
  page = await fresh()
  expect(project('Alle Projekte').text()).toContain('2 brauchen dich')
  expect(project('minimap').text()).toContain('2 brauchen dich')
  expect(project('shop').text()).toBe('shopnichts wartet')
})

it('führt mit dem Haus aus jedem Reiter dorthin, und angefangene Texte bleiben', async () => {
  computer.projects.push(minimap)
  computer.offers.set(minimap.id, offer)
  page = await pairedPage()
  expect(page.findAll('nav.tabs button')[0]!.text()).toBe('Projekte')
  await page.get('textarea').setValue('Angefangen')
  for (const from of ['Einstellungen', 'Chats']) {
    await openTab(page, from)
    await openTab(page, 'Projekte')
    expect(tab()).toBe('Projekte')
    expect(page.find('textarea').exists()).toBe(false)
  }
  await pick('minimap')
  expect(page.get('textarea').element.value).toBe('Angefangen')
  await openTab(page, 'Einstellungen')
  expect(page.find('.master .scroll [aria-label="Projekt"]').exists()).toBe(false)
})

it('gilt auch in Inbox, Backlog und Agenten; gefiltert wird nur unter „Alle Projekte“', async () => {
  Object.assign(computer.state, { inbox: true, pulls: true, control: true })
  for (const { id, name } of [minimap, shop]) {
    computer.projects.push({ id, name })
    computer.add({ id: `Chat in ${name}`, project: name })
    computer.pulls.projects.push({ name })
    computer.inbox.addProject(id, name)
    computer.inbox.add(crypto.randomUUID(), { row: { title: `Frage aus ${name}`, project: name } })
    computer.addPull({ id: name, title: `Umbau von ${name}`, project: name })
  }
  const lists = { Chats: 'Chat in', Inbox: 'Frage aus', Backlog: 'Umbau von' }
  page = await fresh()
  await pick('shop')
  for (const [list, title] of Object.entries(lists)) {
    await openTab(page, list)
    expect(page.text()).toContain(`${title} shop`)
    expect(page.text()).not.toContain(`${title} minimap`)
    expect(page.find('.master .chips [aria-label="Projekt"]').exists()).toBe(false)
  }
  await openTab(page, 'Einstellungen')
  await click(page, 'Agenten')
  expect(page.findAll('.view h2').map((heading) => heading.text())).toEqual(['shop'])
  await openTab(page, 'Projekte')
  await pick('Alle Projekte')
  await page.get('.master .chips [aria-label="Projekt"]').setValue('shop')
  for (const [list, title] of Object.entries(lists)) {
    await openTab(page, list)
    expect(page.text()).not.toContain(`${title} minimap`)
    expect(page.get<HTMLSelectElement>('.master .chips [aria-label="Projekt"]').element.value).toBe('shop')
  }
  // Der Filter ist keine Wahl: Die Agenten zeigt er nicht an, also grenzt er sie nicht ein.
  await openTab(page, 'Einstellungen')
  await click(page, 'Agenten')
  expect(page.findAll('.view h2').map((heading) => heading.text())).toEqual(['minimap', 'shop'])
})

it('öffnet am Rechner ein geschlossenes Projekt und lässt darin beginnen', async () => {
  computer.closed.push(shop)
  computer.offers.set(shop.id, offer)
  page = await pairedPage()
  expect(page.text()).toContain('Kein Projekt geöffnet')
  await click(page, 'Projekt wählen')
  expect(page.get('section[aria-labelledby] h2').text()).toBe('Nicht geöffnet')
  expect(names()).toEqual(['shop'])
  await pick('shop')
  expect(computer.open).toHaveBeenCalledExactlyOnceWith({ request: expect.any(String), project: shop.id })
  expect(tab()).toBe('Chats')
  await page.get('textarea').setValue('Los')
  await settle()
  expect(page.get('form').text()).toContain('shop')
})

it('nennt an der Zeile, warum ein Projekt zu bleibt, behält die Wahl und versucht es noch einmal', async () => {
  computer.projects.push(minimap)
  computer.closed.push(shop)
  computer.open.mockReturnValueOnce({ reason: 'failed' }).mockReturnValueOnce('lost')
  page = await fresh()
  for (const reason of ['Nicht geöffnet. Am Rechner prüfen.', 'Keine Antwort vom Rechner.']) {
    await pick('shop')
    expect(page.get('section[aria-labelledby] [role="alert"]').text()).toBe(reason)
    expect(tab()).toBe('Projekte')
    expect(chosen()).toEqual(['Alle Projekte'])
  }
  await pick('shop')
  expect(tab()).toBe('Chats')
})

/** Ein geschlossenes Projekt mit einem Chat und seinem Zweig; `gate` hält den Auftrag oder die neue Liste an. */
async function reopening(held: string = remotePaths.sessions) {
  computer.closed.push(shop)
  computer.add({ id: 'Plan', project: 'shop', closed: true }, { closed: true })
  computer.add({ id: 'Zweig', project: 'shop', closed: true, origins: [{ session: 'Plan' }] }, { closed: true })
  computer.open.mockImplementation(() => {
    computer.projects.push(...computer.closed.splice(0))
    computer.rows.splice(0, 2, ...computer.rows.map(({ closed: _closed, ...row }) => ({ ...row, projectId: shop.id })))
    for (const id of ['Plan', 'Zweig']) computer.views.set(id, { sequence: 2, status: 'free', writable: true })
    return {}
  })
  page = await fresh()
  let pass = () => {}
  const gate = { answer: undefined as Response | undefined, release: () => pass() }
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const order = init?.method === 'POST'
    if (gate.answer && path === remotePaths.sessions) return gate.answer.clone()
    if (path === held && (order || (path === remotePaths.sessions && computer.open.mock.calls.length))) {
      await new Promise<void>((resolve) => (pass = resolve))
    }
    return computer.fetch(path, init)
  })
  return gate
}

it('wechselt erst mit der neuen Liste in ein geöffnetes Projekt', async () => {
  const gate = await reopening()
  await pick('shop')
  expect(computer.open).toHaveBeenCalledOnce()
  expect(tab()).toBe('Projekte')
  expect(page.get('.master [role="status"]').text()).toBe('Wird am Rechner geöffnet …')
  gate.release()
  await settle()
  expect(tab()).toBe('Chats')
  expect(names()).toEqual(['Plan', 'Zweig'])
  expect(page.text()).not.toContain('Nicht geöffnet')
})

it('macht einen offenen Chat bedienbar, sobald sein Projekt aufgeht, und nennt bis dahin das Öffnen', async () => {
  const gate = await reopening(remotePaths.switcher)
  await openTab(page, 'Chats')
  await page.findAll('.master [data-slot=row]')[0]!.trigger('click')
  await settle()
  expect(page.text()).toContain('Nur lesen')
  await openTab(page, 'Projekte')
  await project('shop').trigger('click')
  await openTab(page, 'Chats')
  await page.findAll('.master [data-slot=row]')[0]!.trigger('click')
  await settle()
  expect(page.text()).toContain('Wird am Rechner geöffnet …')
  expect(page.text()).not.toContain('Nur lesen')
  gate.release()
  await settle()
  expect(page.find('.detail textarea').exists()).toBe(true)
  expect(page.text()).not.toContain('Nur lesen')
})

it('bleibt bei der Auswahl, wenn die Liste danach fehlt, und liest sie auf Wunsch noch einmal', async () => {
  const gate = await reopening()
  gate.answer = new Response('', { status: 500 })
  await pick('shop')
  expect(tab()).toBe('Projekte')
  expect(page.get('.master [role="alert"]').text()).toBe('Chats nicht geladen.')
  expect(page.find('.master [role="status"]').exists()).toBe(false)
  gate.answer = Response.json(computer.rows)
  await click(page, 'Erneut versuchen')
  expect(tab()).toBe('Chats')
  expect(computer.open).toHaveBeenCalledOnce()
})

it('hält Laden, Fehler und kein Projekt auseinander und lässt Gezeigtes stehen', async () => {
  page = await fresh()
  expect(page.get('.master').text()).toContain('Kein Projekt geöffnet')
  computer.projects.push(minimap)
  await settle(30_000)
  expect(names()).toEqual(['minimap', 'Alle Projekte'])
  computer.state.online = false
  await settle(30_000)
  expect(names()).toEqual(['minimap', 'Alle Projekte'])
  page.unmount()
  page = await fresh()
  expect(page.get('.master').text()).toContain('Nicht geladen')
})

it('bietet geschlossene Projekte ohne das Recht zu starten nicht an und vergisst die Wahl beim Abmelden', async () => {
  computer.state.start = false
  computer.projects.push(minimap)
  computer.closed.push(shop)
  page = await fresh()
  expect(names()).toEqual(['minimap', 'Alle Projekte'])
  await pick('minimap')
  expect(localStorage.getItem('minimap-project')).toBe('minimap')
  await openTab(page, 'Einstellungen')
  await click(page, 'Abmelden')
  await page.get('.button.primary').trigger('click')
  await settle()
  expect(localStorage.getItem('minimap-project')).toBeNull()
})
