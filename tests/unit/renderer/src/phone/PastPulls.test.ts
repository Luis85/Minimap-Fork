// Der Filter „Erledigt“ im Backlog (remote-control/321): eigene Seiten, sonst nirgends etwas davon, nur zum Lesen.
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { remoteItems, remotePaths } from '@src/shared/remote'
import type { RemotePull } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { click, narrow, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
let page: VueWrapper
/** Meldet das Ende der Liste als sichtbar. */
let ends: Set<() => void>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  localStorage.clear()
  sessionStorage.clear()
  narrow()
  ends = new Set()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      readonly report: () => void
      constructor(report: IntersectionObserverCallback) {
        this.report = () => report([{ isIntersecting: true } as IntersectionObserverEntry], this as never)
      }
      observe(): void {
        ends.add(this.report)
      }
      disconnect(): void {
        ends.delete(this.report)
      }
    }
  )
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, start: true, control: true })
  vi.stubGlobal('fetch', computer.fetch)
  computer.addPull({ id: 'offen', title: 'Offen', number: 9, handover: 'question' })
  for (const [at, title] of ['Neu', 'Verworfen', 'Älter', 'Alt', 'Uralt'].entries()) past(title, at)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function past(title: string, at: number): void {
  const [open] = computer.pulls.rows
  const { handover: _, ...rest } = open!
  const done = title === 'Verworfen' ? 'closed' : 'merged'
  const url = `https://github.com/kim/shop/pull/${at}`
  computer.pastPulls.push({
    ...rest,
    id: title,
    title,
    number: at,
    url,
    stage: 'in-review',
    draft: false,
    done,
    quietMs: at
  })
}
const titles = () => page.findAll('.master [data-slot=row-title]').map((item) => item.text())
const asked = () => computer.reads.filter((path) => path.startsWith(remoteItems.pastPulls))
const stage = (value: string) => page.get('select[aria-label="Stufe"]').setValue(value)
async function backlog(): Promise<void> {
  page = await pairedPage()
  await openTab(page, 'Backlog')
}
async function reachEnd(): Promise<void> {
  for (const report of [...ends]) report()
  await settle()
}

it('zeigt ohne den Filter nichts davon und fragt auch nicht danach', async () => {
  await backlog()
  expect(titles()).toEqual(['Offen'])
  expect(asked()).toEqual([])
})

it('nennt übernommene und geschlossene mit Zeichen und Wort und lädt den Rest beim Rollen', async () => {
  await backlog()
  await stage('done')
  await settle()
  expect(titles()).toEqual(['Neu', 'Verworfen'])
  const rows = page.findAll('.master [data-slot=row]')
  expect(rows[0]!.find('[data-slot=pull-status]').attributes('aria-label')).toBe('Übernommen')
  expect(rows[0]!.text()).toContain('Übernommen')
  expect(rows[1]!.text()).toContain('Geschlossen')
  expect(asked()).toEqual([remoteItems.pastPulls + 0])
  await reachEnd()
  expect(titles()).toEqual(['Neu', 'Verworfen', 'Älter', 'Alt'])
  await reachEnd()
  expect(titles()).toHaveLength(5)
  // Am Ende gibt es nichts mehr zu holen.
  expect(ends.size).toBe(0)
  await stage('')
  await settle()
  expect(titles()).toEqual(['Offen'])
})

it('hat weder Baum noch Ziehen noch „Braucht dich“; die Zahl am Reiter bleibt die der offenen', async () => {
  await backlog()
  const waiting = () => page.findAll('.master button').some((item) => item.text().startsWith('Braucht dich'))
  const tab = () => page.get('nav.tabs [aria-current]').text()
  expect(waiting()).toBe(true)
  const before = tab()
  await stage('done')
  await settle()
  expect(waiting()).toBe(false)
  expect(tab()).toBe(before)
  expect(page.find('.master [data-slot=fold]').exists()).toBe(false)
  const trigger = page.get('button[aria-label="Aktionen: Neu"]')
  await trigger.trigger('pointerdown', { button: 0, pointerType: 'mouse' })
  await trigger.trigger('click')
  await settle()
  const items = [...document.querySelectorAll('[role=menuitem]')].map(({ textContent }) => textContent?.trim())
  expect(items).toEqual(['Auf GitHub ansehen'])
})

it('öffnet ihn nur zum Lesen: kein Eingabefeld, keine Übergabe, keine Lösung für alte Prüfungen', async () => {
  const project = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
  computer.projects.push({ id: project, name: 'minimap' })
  computer.offers.set(project, { worktree: true, providers: [] })
  const row: RemotePull = computer.pastPulls[0]!
  computer.pullSessions.set(row.id, { sessions: [], startIn: project })
  computer.pullViews.set(row.id, {
    row,
    view: {
      ...{ description: 'Exportiert Listen.', author: 'kim', assignees: [], branch: 'csv', base: 'main' },
      tickets: { items: [], total: 0 },
      checks: [{ name: 'Linux', state: 'failed' }]
    }
  })
  await backlog()
  await stage('done')
  await settle()
  await page.get('.master [data-slot=row]').trigger('click')
  await settle()
  expect(page.get('.view [data-slot=pull-state]').text()).toContain('Übernommen')
  expect(page.get('.view [data-slot=pull-state]').text()).not.toContain('fehlgeschlagen')
  expect(page.get('.view').text()).toContain('Exportiert Listen.')
  expect(page.find('.view textarea').exists()).toBe(false)
  expect(page.get('.view').text()).not.toMatch(/Autopilot|vorschlagen/)
  await page.get('.back').trigger('click')
  await settle()
  expect(titles().slice(0, 2)).toEqual(['Neu', 'Verworfen'])
})

it('bietet nach einem Fehlschlag denselben Schritt noch einmal an', async () => {
  await backlog()
  const { fetch } = computer
  let broken = true
  vi.stubGlobal('fetch', (async (input, init) => {
    if (broken && String(input).includes(remoteItems.pastPulls)) return new Response('', { status: 500 })
    return fetch(String(input), init)
  }) as typeof globalThis.fetch)
  await stage('done')
  await settle()
  expect(titles()).toEqual([])
  broken = false
  await click(page, 'Erneut versuchen')
  await settle()
  expect(titles()).toEqual(['Neu', 'Verworfen'])
  expect(computer.reads).toContain(remotePaths.pulls)
})
