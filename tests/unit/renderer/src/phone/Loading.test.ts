/** Laden, das etwas sagt (remote-control/374): Jede Ansicht nennt, worauf sie wartet, und was dasteht, bleibt an seinem Platz. */
import { enableAutoUnmount } from '@vue/test-utils'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { LATE_MS } from '@src/renderer/src/phone/composables/use-late'
import type { RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage, settle } from './phone-page'

type View = RemotePullView['view']
const git: View = {
  description: 'Listen exportieren.',
  author: 'kim',
  assignees: [],
  branch: 'csv',
  base: 'main',
  tickets: { items: [], total: 0 },
  files: { items: [], total: 0, added: 0, removed: 0 }
}
const checks: NonNullable<View['checks']> = [{ name: 'Lint', state: 'passed' }]

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] })
  computer = fakeComputer()
  computer.state.pulls = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

/** Hält jede Anfrage an diesen Pfad an, bis `release` kommt. */
function hold(path: string): () => void {
  let release = (): void => undefined
  const gate = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (...args: Parameters<typeof computer.fetch>) => {
    if (String(args[0]).startsWith(path)) await gate
    return computer.fetch(...args)
  })
  return release
}

it('sagt bei den Chats, worauf sie warten, und nach drei Sekunden, dass es länger dauert', async () => {
  computer.add({ id: 'a', title: 'Suchindex' })
  const release = hold('/sessions')
  const page = await pairedPage()
  const status = () => page.get('.scroll [role=status]').text()
  expect(status()).toBe('Chats kommen vom Rechner')
  expect(page.get('.shape').attributes('aria-hidden')).toBe('true')
  // Alles andere bleibt bedienbar.
  expect(page.find('nav button:disabled').exists()).toBe(false)
  await settle(LATE_MS)
  expect(status()).toBe('Der Rechner braucht länger.')
  release()
  await settle()
  expect(page.text()).toContain('Suchindex')
  expect(page.find('.shape').exists()).toBe(false)
})

async function openChecks(agoMs?: number) {
  const row = computer.addPull({ id: 'a', number: 12, title: 'CSV-Export' })
  const known = agoMs === undefined ? git : { ...git, checks }
  computer.pullsAtOnce.set('a', { row, view: known, pending: true, ...(agoMs !== undefined && { agoMs }) })
  computer.pullViews.set('a', 'pending')
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  await click(page, 'Prüfungen')
  return { page, row, line: () => page.get('[data-slot=part-state]').text().replace(/\s+/g, ' ') }
}

it('nennt GitHub als Quelle der Prüfungen und behält die Zeile, wenn sie da sind', async () => {
  const { page, row, line } = await openChecks()
  expect(line()).toBe('Prüfungen kommen von GitHub')
  await settle(LATE_MS)
  expect(line()).toBe('GitHub braucht länger. Alles andere geht schon.')
  computer.pullViews.set('a', { row, view: { ...git, checks } })
  await settle(3_000)
  expect(line()).toBe('Aktualisiert')
  expect(page.text()).toContain('Lint')
  // Nach einer Weile stimmte das Wort nicht mehr; die Zeile bleibt.
  await settle(61_000)
  expect(line()).toBe('')
})

it('zeigt gemerkte Prüfungen mit ihrem Alter, während Neues unterwegs ist oder ausfällt', async () => {
  const { page, row, line } = await openChecks(180_000)
  expect(line()).toBe('Stand: vor 3 Min.Neues kommt von GitHub')
  expect(page.text()).toContain('Lint')
  computer.pullViews.set('a', { row, view: { ...git, checks, problem: 'offline' }, agoMs: 180_000 })
  await settle(3_000)
  expect(line()).toBe('Stand: vor 3 Min.Plattform nicht erreichbarErneut')
  expect(page.text()).toContain('Lint')
})

it('zeigt das gemerkte Backlog sofort mit seinem Alter und der Zeile, worauf es wartet', async () => {
  computer.addPull({ id: 'a', number: 12, title: 'CSV-Export' })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  const line = () => page.get('[data-slot=sync]').text().replace(/\s+/g, ' ')
  expect(line()).toBe('Abgeglichen vor 5 Min.')
  await openTab(page, 'Chats')
  const release = hold('/pulls')
  await settle(120_000)
  await openTab(page, 'Backlog')
  expect(page.text()).toContain('CSV-Export')
  expect(line()).toBe('Stand: vor 7 Min.Neues kommt vom Rechner')
  release()
  await settle()
  expect(line()).toBe('Abgeglichen vor 5 Min.')
})

it('nennt an jeder Verwendung einen Satz aus dem Katalog', () => {
  const folder = 'src/renderer/src/phone/components'
  const uses = readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.vue'))
    .flatMap((file) => readFileSync(join(folder, file), 'utf8').match(/<LoadingState[^>]*>/g) ?? [])
  expect(uses.length).toBeGreaterThan(15)
  expect(uses.filter((use) => !/:text="t\.waits\.\w+"/.test(use))).toEqual([])
})
