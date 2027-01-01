// Die Tickets eines Pull Requests am Handy: Fortschritt, Liste, lesen (remote-control/532), verknüpfen und lösen (530).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemotePull, RemotePullView } from '@src/shared/remote/pulls'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, openPage, openTab, pairedPage, settle } from './phone-page'

const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
const PULL = '0f1a7f0e-6a55-4a0b-8b8e-3c1f4d2a9b10'
const at = (name: string): string => `.scratch/export/issues/${name}.md`
type Items = RemotePullView['view']['tickets']['items']
const three: Items = [
  { name: 'export/01 Datei schreiben', state: 'Fertig', path: at('01-datei'), built: true },
  { name: 'export/02 Trennzeichen', state: 'Bauen', path: at('02-trenner') },
  { name: 'export/03-weg', path: at('03-weg'), missing: true }
]
/** Ein Treffer der Suche. */
const hit = (name: string, id: string) => ({
  ...{ kind: 'ticket' as const, id, parts: [{ text: name, match: false }], context: 'Offen' }
})

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  Object.assign(computer.state, { pulls: true, start: true, control: true })
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

/** GitHub antwortet nicht: Alles hier kommt vom Rechner. */
async function openPull(items: Items = three, total = items.length, part: Partial<RemotePull> = {}, local = true) {
  const progress = { built: items.filter(({ built }) => built).length, total }
  const row = computer.addPull({ id: PULL, title: 'CSV-Export', ...(total && { progress }), ...part })
  const view = {
    description: 'Listen',
    author: 'kim',
    assignees: [],
    branch: 'csv',
    base: 'main',
    tickets: { items, total },
    ...(local && { ticketsOpen: true as const })
  }
  computer.pullsAtOnce.set(PULL, { row, view, projectId: PROJECT, pending: true })
  computer.pullViews.set(PULL, 'pending')
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  return page
}
const part = (page: VueWrapper) => page.get('.view [data-slot=progress]')
const names = (page: VueWrapper) =>
  part(page)
    .findAll('li')
    .map((item) => item.text())
const sheet = (page: VueWrapper) => page.get('dialog')
const chosen = (page: VueWrapper, name: string) => {
  const found = sheet(page)
    .findAll('button[aria-pressed]')
    .find((item) => item.text().includes(name))
  if (!found) throw new Error(`Kein Treffer „${name}“: ${sheet(page).text()}`)
  return found
}
const orders = () => computer.sent.filter(({ path }) => path === '/pull-tickets').map(({ body }) => body)

describe('Fortschritt', () => {
  it('zeigt schon vor der ersten Antwort des Rechners, was die Liste weiß', async () => {
    const page = await openPull()
    await click(page, 'Zurück')
    computer.pullsAtOnce.clear()
    await open(page)
    expect(page.get('[data-slot=part-state]').text()).toBe('Angaben kommen vom Rechner')
    expect(page.get('[data-slot=details] dl').text()).toContain('minimap')
    expect(part(page).text()).toContain('1 von 3 gebaut')
  })

  it('steht zugeklappt mit Zahl und Balken da und zeigt aufgeklappt die offenen Tickets zuerst', async () => {
    const page = await openPull()
    const fold = part(page).get('button')
    expect(fold.text()).toBe('Fortschritt1 von 3 gebaut')
    expect(fold.attributes('aria-expanded')).toBe('false')
    expect(part(page).get('progress').attributes()).toMatchObject({ value: '1', max: '3' })
    expect(names(page)).toEqual([])
    await fold.trigger('click')
    expect(fold.attributes('aria-expanded')).toBe('true')
    expect(names(page)).toEqual([
      'export/02 TrennzeichenBauen',
      'export/03-wegAuf dem Rechner nicht gefunden, zählt als offen',
      'export/01 Datei schreibenFertig'
    ])
  })

  it('sagt, wenn der Rechner nicht alle Tickets nennt', async () => {
    const page = await openPull(three, 240)
    await part(page).get('button').trigger('click')
    expect(part(page).text()).toContain('Die ersten 3 von 240')
  })

  it('zeigt ohne Tickets keinen leeren Balken, sondern den Weg, welche zu verknüpfen', async () => {
    const page = await openPull([])
    expect(part(page).find('progress').exists()).toBe(false)
    expect(part(page).text()).toBe('FortschrittNoch keine Tickets verknüpftTickets verknüpfen')
  })

  it('öffnet ein Ticket zum Lesen und kehrt zu seiner Zeile in der offenen Liste zurück', async () => {
    computer.tickets.texts.set(at('02-trenner'), { title: 'Trennzeichen', text: 'Semikolon oder Komma.' })
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await part(page).get('[data-slot=row]').trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toBe('Trennzeichen')
    expect(page.get('.view').text()).toContain('Semikolon oder Komma.')
    await click(page, 'Zurück')
    expect(names(page)).toHaveLength(3)
    expect(document.activeElement?.textContent).toContain('export/02 Trennzeichen')
  })

  it('zeigt das offene Ticket nach dem Neuladen der Seite wieder', async () => {
    computer.tickets.texts.set(at('02-trenner'), { title: 'Trennzeichen', text: 'Semikolon oder Komma.' })
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await part(page).get('[data-slot=row]').trigger('click')
    await settle()
    page.unmount()
    const again = await openPage()
    expect(again.get('.view').text()).toContain('Semikolon oder Komma.')
  })

  it('führt zurück und sagt es, wenn das Ticket nicht mehr verknüpft ist', async () => {
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await part(page).get('[data-slot=row]').trigger('click')
    await settle(10_000)
    expect(page.text()).toContain('Dieses Ticket ist nicht mehr verknüpft.')
    expect(page.get('.view h1').text()).toBe('CSV-Export')
  })
})

describe('Tickets verknüpfen und lösen', () => {
  it('verknüpft einen Treffer der Suche mit einem Tipp, ohne auf GitHub zu warten', async () => {
    computer.finds.set('druck', {
      ...{ sessions: [], files: [], more: [], tickets: [hit('druck/07 Ränder', '.scratch/druck/issues/07-raender.md')] }
    })
    const page = await openPull([])
    await click(page, 'Tickets verknüpfen')
    await sheet(page).get('input').setValue('druck')
    await settle(200)
    await chosen(page, 'Ränder').trigger('click')
    await settle()
    expect(orders()).toEqual([{ pull: PULL, link: ['.scratch/druck/issues/07-raender.md'], unlink: [] }])
    expect(chosen(page, 'Ränder').attributes('aria-pressed')).toBe('true')
    expect(part(page).get('button').text()).toBe('Fortschritt0 von 1 gebaut')
  })

  it('löst ein verknüpftes; es bleibt im Blatt stehen, bis es zugeht, und ein zweiter Tipp holt es zurück', async () => {
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await click(page, 'Tickets ändern')
    await chosen(page, 'Trennzeichen').trigger('click')
    await settle()
    expect(part(page).get('button').text()).toBe('Fortschritt1 von 2 gebaut')
    expect(chosen(page, 'Trennzeichen').attributes('aria-pressed')).toBe('false')
    await chosen(page, 'Trennzeichen').trigger('click')
    await settle()
    expect(orders()).toEqual([
      { pull: PULL, link: [], unlink: [at('02-trenner')] },
      { pull: PULL, link: [at('02-trenner')], unlink: [] }
    ])
    expect(part(page).get('button').text()).toBe('Fortschritt1 von 3 gebaut')
  })

  it.each([
    ['no-record', 'Diese Arbeit steht nur bei der Plattform.'],
    ['in-use', 'Am Rechner ändert sie gerade jemand.']
  ] as const)('nennt bei „%s“ den Grund und lässt die Auswahl, wie sie war', async (reason, words) => {
    computer.tickets.refusals.push(reason)
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await click(page, 'Tickets ändern')
    await chosen(page, 'Trennzeichen').trigger('click')
    await settle()
    expect(sheet(page).get('[role=alert]').text()).toContain(words)
    expect(chosen(page, 'Trennzeichen').attributes('aria-pressed')).toBe('true')
  })

  it('ein Treffer behält nach dem Tipp Platz und Fokus; erst die nächste Suche sortiert ihn ein', async () => {
    const path = '.scratch/druck/issues/07-raender.md'
    computer.finds.set('druck', { sessions: [], files: [], more: [], tickets: [hit('druck/07 Ränder', path)] })
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await click(page, 'Tickets ändern')
    await sheet(page).get('input').setValue('druck')
    await settle(200)
    const row = chosen(page, 'Ränder').element as HTMLElement
    row.focus()
    row.click()
    await settle()
    expect(row.isConnected).toBe(true)
    expect(document.activeElement).toBe(row)
    expect(sheet(page).get('section').attributes('aria-label')).toBe('Weitere')
    await sheet(page).get('input').setValue('')
    await settle(200)
    expect(sheet(page).get('section').attributes('aria-label')).toBe('Verknüpft')
    expect(chosen(page, 'raender').attributes('aria-pressed')).toBe('true')
  })

  it.each(['ohne das Recht', 'an einer ohne Akte auf dem Rechner', 'ohne Tickets und ohne Suche'])(
    'bietet es %s nicht an',
    async (why) => {
      if (why === 'ohne das Recht') computer.state.control = false
      if (why === 'ohne Tickets und ohne Suche') computer.state.start = false
      const page = await openPull([], 0, {}, why !== 'an einer ohne Akte auf dem Rechner')
      expect(part(page).text()).toBe('FortschrittNoch keine Tickets verknüpft')
    }
  )

  it('lässt ein Gerät, das nicht suchen darf, nur lösen', async () => {
    computer.state.start = false
    const page = await openPull()
    await part(page).get('button').trigger('click')
    await button(page, 'Tickets ändern').trigger('click')
    await settle()
    expect(sheet(page).find('input').exists()).toBe(false)
    expect(sheet(page).text()).toContain('kann Tickets nur lösen')
    expect(chosen(page, 'Trennzeichen').attributes('disabled')).toBeUndefined()
  })
})
