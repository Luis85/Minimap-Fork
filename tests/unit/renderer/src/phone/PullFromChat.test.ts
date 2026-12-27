/** „PR erstellen“ neben „Senden“ (remote-control/212): was vor der Bestätigung dasteht, wann es gesperrt ist, und Fehler. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { remoteItems } from '@src/shared/remote'
import type { RemoteWorkOrder, WorkReason } from '@src/shared/remote/work'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openMenu, pairedPage, settle, way } from './phone-page'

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
/** Kein Knopf im Eingabefeld, in Ruhe und beim Schreiben; das Menü führt zu ihm. */
async function onlyInMenu(page: VueWrapper, title: string): Promise<void> {
  expect(pull(page).exists()).toBe(false)
  const box = page.get('textarea')
  const before = box.element.value
  await box.trigger('focus')
  await box.setValue('Weiter')
  expect(pull(page).exists()).toBe(false)
  expect(page.find('.dock [aria-label="Senden"]').exists()).toBe(true)
  await box.setValue(before)
  await openMenu(page)
  expect(way(page, title)).toBeDefined()
}
const orders = () =>
  computer.sent.filter(({ path }) => path === '/publish-work').map(({ body }) => body as RemoteWorkOrder)

it('steht statt „Abzweigen“ neben „Senden“; abgezweigt wird an der Antwort', async () => {
  computer.histories.clear()
  computer.marks.set(ID, { turns: [{ at: 2, turn: 't1' }] })
  const page = await chat()
  expect(pull(page).attributes('aria-label')).toBe('PR erstellen, 2 geänderte Dateien')
  expect(page.find('.dock').text()).not.toContain('Abzweigen')
  await click(page, 'Abzweigen')
  expect(page.find('.spot').exists()).toBe(true)
  expect(pull(page).exists()).toBe(false)
})

describe('Bestätigung', () => {
  it('nennt Titel, Ziel und Dateien, legt erst danach an und lässt den Knopf dann weg', async () => {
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
    await onlyInMenu(page, 'Pull Request #12')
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
    await onlyInMenu(page, 'Pull Request #12')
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
    await onlyInMenu(page, 'Pull Request #12')
  })
})

describe('Gesperrt', () => {
  it.each<[WorkReason, string]>([
    ['shared', 'In diesem Worktree hat auch ein anderer Chat gearbeitet.'],
    ['foreign', 'Der Branch enthält Commits von vor diesem Chat. Am Rechner prüfen.']
  ])('%s: sagt beim Antippen, warum', async (reason, text) => {
    computer.works.set(ID, { reason, total: 12 })
    const page = await chat()
    expect(pull(page).attributes()).toMatchObject({
      'aria-disabled': 'true',
      'aria-label': 'PR erstellen, 12 geänderte Dateien'
    })
    await tap(page)
    expect(bar(page).get('[role=alert]').text()).toBe(text)
    expect(bar(page).findAll('button')).toHaveLength(1)
  })

  it('solange der Agent arbeitet', async () => {
    computer.works.set(ID, { reason: 'busy', total: 2 })
    const page = await chat({ status: 'running' }, { status: 'running' })
    expect(pull(page).attributes('aria-disabled')).toBe('true')
    await tap(page)
    expect(bar(page).text()).toContain('Der Agent arbeitet noch.')
  })
})

describe('Die Zahl der Änderungen (remote-control/277)', () => {
  const shows = (page: VueWrapper) => pull(page).get('.count').text()
  it.each([
    [1, '1', 'PR erstellen, 1 geänderte Datei'],
    [99, '99', 'PR erstellen, 99 geänderte Dateien'],
    [100, '99+', 'PR erstellen, 100 geänderte Dateien']
  ])('steht am Knopf und stimmt mit dem Blatt überein: %i', async (total, dot, label) => {
    computer.works.set(ID, { title: 'Export', files, total, version })
    const page = await chat()
    expect(shows(page)).toBe(dot)
    expect(pull(page).attributes('aria-label')).toBe(label)
    await tap(page)
    expect(label).toContain(bar(page).get('ul').attributes('aria-label'))
  })

  it('bleibt im Lauf stehen und stimmt danach von selbst', async () => {
    const page = await chat()
    expect(shows(page)).toBe('2')
    const becomes = async (status: 'running' | 'free') => {
      computer.rows[0]!.status = status
      computer.views.get(ID)!.status = status
      computer.changed()
      await settle()
    }
    computer.works.set(ID, { reason: 'busy', total: 5 })
    await becomes('running')
    expect(shows(page)).toBe('2')
    computer.works.set(ID, { title: 'Export', files, total: 7, version })
    await becomes('free')
    expect(shows(page)).toBe('7')
    await becomes('running')
    computer.works.set(ID, { reason: 'empty' })
    await becomes('free')
    expect(pull(page).exists()).toBe(false)
  })
})

describe('Kein Knopf', () => {
  it.each<WorkReason>(['main', 'empty'])('wo nichts zu zeigen ist: %s', async (reason) => {
    computer.works.set(ID, { reason })
    expect(pull(await chat()).exists()).toBe(false)
  })

  it('ohne das Recht zu starten', async () => {
    computer.state.start = false
    expect(pull(await chat()).exists()).toBe(false)
  })

  it('bei einer Idee, die ihren eigenen Weg hat', async () => {
    expect(pull(await chat({ idea: {} })).exists()).toBe(false)
  })
})

describe('Ein Chat mit offenem Pull Request', () => {
  function known(number?: number) {
    computer.pullViews.set('p', 'pending')
    return computer.addPull({ id: 'p', title: 'Export-PR', project: 'minimap', ...(number && { number }) })
  }

  it.each([
    ['mit Nummer', 7, 'Pull Request #7'],
    ['den bisher nur Git kennt', undefined, 'Pull Request']
  ])('hat keinen Knopf; das Menü öffnet ihn, %s', async (_name, number, title) => {
    const page = await chat({ pull: known(number) })
    await onlyInMenu(page, title)
    await way(page, title)!.trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toContain('Export-PR')
    expect(orders()).toEqual([])
  })

  it('auch solange nur der Rechner ihn nennt und die Zeile des Chats noch nicht', async () => {
    computer.works.set(ID, { exists: true, number: 7, pull: known(7) })
    const page = await chat()
    await onlyInMenu(page, 'Pull Request #7')
    await way(page, 'Pull Request #7')!.trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toContain('Export-PR')
  })

  it('zeigt den Knopf wieder, sobald er gemergt oder geschlossen ist', async () => {
    const page = await chat({ pull: known(7) })
    expect(pull(page).exists()).toBe(false)
    delete computer.rows.find(({ id }) => id === ID)!.pull
    computer.changed()
    await settle()
    expect(pull(page).attributes('aria-label')).toBe('PR erstellen, 2 geänderte Dateien')
  })

  it('führt aus dem Pull Request in den Chat zurück, aus dem man ihn öffnete, und umgekehrt', async () => {
    computer.pullSessions.set('p', { sessions: [ID], worktree: true })
    const page = await chat({ pull: known(7) })
    const heading = () => page.get('.view h1').text()
    const from = heading()
    await openMenu(page, 'Pull Request #7')
    expect(heading()).toContain('Export-PR')
    await page.get('.view [data-slot=row]').trigger('click')
    await settle()
    expect(heading()).toBe(from)
    await page.get('.view .back').trigger('click')
    await settle()
    expect(heading()).toContain('Export-PR')
    await page.get('.view .back').trigger('click')
    await settle()
    expect(heading()).toBe(from)
  })
})

it('steht erst da, wenn feststeht, dass es noch keinen gibt', async () => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path.startsWith(remoteItems.work)) await held
    return computer.fetch(path, init)
  })
  const page = await chat()
  expect(pull(page).exists()).toBe(false)
  release()
  await settle()
  expect(pull(page).attributes('aria-disabled')).toBe('false')
})
