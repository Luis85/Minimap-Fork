/** „PR erstellen“ neben „Senden“ (remote-control/212): was vor der Bestätigung dasteht, wann es gesperrt ist, und Fehler. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteWorkOrder, WorkReason } from '@src/shared/remote/work'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const version = 'a'.repeat(64)
const place = { repository: 'example/buchungen', isPublic: true }
const files = ['src/a.ts', 'src/b.ts']

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { start: true, control: true, pulls: true })
  computer.places.set(ID, place)
  computer.works.set(ID, { title: 'Export', files, total: 2, version })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})
/** Ein offener Chat mit einer fertigen Antwort. */
async function chat(
  ...[row, view]: [Partial<Parameters<typeof computer.add>[0]>?, Parameters<typeof computer.add>[1]?]
) {
  computer.add({ id: ID, title: 'Export', projectId: ID, ...row }, { writable: true, ...view })
  computer.histories.set(ID, [
    { kind: 'message', role: 'user', text: 'Export' },
    { kind: 'message', role: 'assistant', text: 'Fertig.' }
  ])
  const page = await pairedPage()
  await open(page)
  await settle()
  return page
}
const pull = (page: VueWrapper) => page.find('.dock .pull')
const bar = (page: VueWrapper) => page.find('.bar.work')
const confirm = (page: VueWrapper) => bar(page).findAll('button').at(-1)!
async function tap(page: VueWrapper): Promise<void> {
  await pull(page).trigger('click')
  await settle(GUARD_MS)
}
async function agree(page: VueWrapper): Promise<void> {
  await confirm(page).trigger('click')
  await settle()
}
const orders = () =>
  computer.sent.filter(({ path }) => path === '/publish-work').map(({ body }) => body as RemoteWorkOrder)

it('steht statt „Abzweigen“ neben „Senden“; abgezweigt wird an der Antwort', async () => {
  computer.histories.clear()
  computer.marks.set(ID, { turns: [{ at: 2, turn: 't1' }] })
  const page = await chat()
  expect(pull(page).attributes('aria-label')).toBe('PR erstellen')
  expect(page.find('.dock').text()).not.toContain('Abzweigen')
  await click(page, 'Abzweigen')
  expect(page.find('.spot').exists()).toBe(true)
  expect(pull(page).exists()).toBe(false)
})

describe('Bestätigung', () => {
  it('nennt Titel, Ziel und Dateien, legt erst danach an und führt dann zum Pull Request', async () => {
    const page = await chat()
    await page.get('textarea').setValue('Noch nicht gesendet')
    await tap(page)
    expect(bar(page).text()).toContain('Export')
    expect(bar(page).text()).toContain('example/buchungen · öffentlich')
    expect(
      bar(page)
        .findAll('li')
        .map((file) => file.text())
    ).toEqual(files)
    expect(orders()).toEqual([])
    computer.worked.push({ number: 12 })
    await agree(page)
    expect(orders()).toMatchObject([{ id: ID, ...place, title: 'Export', version }])
    expect(computer.sent.some(({ path }) => path === '/prompt')).toBe(false)
    expect(page.get('textarea').element.value).toBe('Noch nicht gesendet')
    expect(bar(page).exists()).toBe(false)
    expect(pull(page).attributes('aria-label')).toBe('PR #12 öffnen')
  })

  it('sagt, wie viele Dateien nicht dastehen', async () => {
    computer.works.set(ID, { title: 'Export', files, total: 5, version })
    const page = await chat()
    await tap(page)
    expect(bar(page).text()).toContain('5 geänderte Dateien')
    expect(bar(page).get('li:last-child').text()).toBe('3 weitere')
  })

  it('ist ohne Ziel gesperrt und liest es auf „Erneut versuchen“ noch einmal', async () => {
    computer.places.set(ID, { reason: 'signed-out' })
    const page = await chat()
    await tap(page)
    expect(bar(page).get('[role=alert]').text()).toBe('GitHub am Rechner nicht angemeldet.')
    computer.places.set(ID, place)
    await agree(page)
    expect(orders()).toEqual([])
    expect(confirm(page).text()).toBe('Draft-PR anlegen')
  })

  it('lässt sich abbrechen', async () => {
    const page = await chat()
    await tap(page)
    await click(page, 'Abbrechen')
    expect(bar(page).exists()).toBe(false)
    expect(orders()).toEqual([])
  })
})

describe('Fehler', () => {
  it.each<[WorkReason, string]>([
    ['commit', 'Commit fehlgeschlagen.'],
    ['push', 'Push fehlgeschlagen.'],
    ['github', 'GitHub antwortet nicht.'],
    ['changed', 'Änderungen oder Ziel sind nicht mehr dieselben.']
  ])('%s: nennt den Grund und versucht es mit dem neuen Stand noch einmal', async (reason, text) => {
    const page = await chat()
    await tap(page)
    computer.worked.push({ reason }, { number: 12 })
    computer.works.set(ID, { title: 'Export', files, total: 2, version: 'b'.repeat(64) })
    await agree(page)
    expect(bar(page).get('[role=alert]').text()).toBe(text)
    expect(confirm(page).text()).toBe('Erneut versuchen')
    await agree(page)
    const [first, second] = orders()
    expect(second!.version).toBe('b'.repeat(64))
    expect(second!.request).not.toBe(first!.request)
    expect(pull(page).attributes('aria-label')).toBe('PR #12 öffnen')
  })

  it('fragt nach einer verlorenen Antwort mit derselben Kennung nach', async () => {
    const page = await chat()
    await tap(page)
    computer.worked.push('lost', 'lost', 'lost', 'lost')
    await agree(page)
    await settle(60_000)
    computer.worked.splice(0, Infinity, { number: 12 })
    if (bar(page).exists()) await agree(page)
    expect(new Set(orders().map(({ request }) => request)).size).toBe(1)
    expect(pull(page).attributes('aria-label')).toBe('PR #12 öffnen')
  })
})

describe('Gesperrt', () => {
  it.each<[WorkReason, string]>([
    ['main', 'Der Chat arbeitet im Hauptordner.'],
    ['empty', 'Keine Änderungen.'],
    ['shared', 'In diesem Worktree hat auch ein anderer Chat gearbeitet.'],
    ['foreign', 'Der Branch enthält Commits von vor diesem Chat. Am Rechner prüfen.']
  ])('%s: sagt beim Antippen, warum', async (reason, text) => {
    computer.works.set(ID, { reason })
    const page = await chat()
    expect(pull(page).attributes('aria-disabled')).toBe('true')
    await tap(page)
    expect(bar(page).get('[role=alert]').text()).toBe(text)
    expect(bar(page).findAll('button')).toHaveLength(1)
  })

  it('solange der Agent arbeitet', async () => {
    const page = await chat({ status: 'running' }, { status: 'running' })
    expect(pull(page).attributes('aria-disabled')).toBe('true')
    await tap(page)
    expect(bar(page).text()).toContain('Der Agent arbeitet noch.')
  })
})

describe('Kein Knopf', () => {
  it('ohne das Recht zu starten', async () => {
    computer.state.start = false
    expect(pull(await chat()).exists()).toBe(false)
  })

  it('bei einer Idee, die ihren eigenen Weg hat', async () => {
    expect(pull(await chat({ idea: {} })).exists()).toBe(false)
  })
})

it('führt auch zu einem Pull Request, den bisher nur Git kennt, statt einen zweiten anzubieten', async () => {
  const known = computer.addPull({ id: 'p', title: 'Export', project: 'minimap' })
  computer.pullViews.set('p', 'pending')
  const page = await chat({ pull: known })
  expect(pull(page).attributes('aria-label')).toBe('Pull Request')
  await pull(page).trigger('click')
  await settle()
  expect(page.get('.view h1').text()).toContain('Export')
  expect(orders()).toEqual([])
})

it('führt zum Pull Request, den der Chat schon hat', async () => {
  const known = computer.addPull({ id: 'p', number: 7, title: 'Export', project: 'minimap' })
  computer.pullViews.set('p', 'pending')
  const page = await chat({ pull: known })
  expect(pull(page).attributes('aria-label')).toBe('PR #7 öffnen')
  expect(pull(page).attributes('aria-disabled')).toBe('false')
  await pull(page).trigger('click')
  await settle()
  expect(page.get('.view h1').text()).toContain('Export')
  expect(page.find('.dock .pull').exists()).toBe(false)
  expect(orders()).toEqual([])
})

it('kommt aus dem Pull Request in den Chat zurück, aus dem man ihn öffnete, und umgekehrt', async () => {
  const known = computer.addPull({ id: 'p', number: 7, title: 'Export-PR', project: 'minimap' })
  computer.pullViews.set('p', 'pending')
  computer.pullSessions.set('p', { sessions: [ID], worktree: true })
  const page = await chat({ pull: known })
  const heading = () => page.get('.view h1').text()
  const from = heading()
  await pull(page).trigger('click')
  await settle()
  expect(heading()).toContain('Export-PR')
  await click(page, 'Zur Session')
  expect(heading()).toBe(from)
  await page.get('.view .back').trigger('click')
  await settle()
  expect(heading()).toContain('Export-PR')
  await page.get('.view .back').trigger('click')
  await settle()
  expect(heading()).toBe(from)
})
