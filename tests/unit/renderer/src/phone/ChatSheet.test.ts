/** „Mehr zum Chat“ hinter dem Kontextknopf (remote-control/221): was dort steht, wie es sich öffnet und schließt. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteAbout } from '@src/shared/remote/about'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, pairedPage, settle } from './phone-page'

const context = { used: 45_000, limit: 200_000, fraction: 0.225, level: 0, current: true } as const
const now = new Date('2026-12-26T20:00:00').getTime()
const window = (used: number, minutes: number, age = 0) => ({
  ...{ used, minutes, group: undefined },
  ...{ resetsAt: now + 3_600_000, reportedAt: now - age }
})
const known: RemoteAbout = { quota: [window(40, 300, 12 * 60_000), window(85, 10080, 12 * 60_000)], project: 'minimap' }
const fresh: RemoteAbout = {
  ...{
    quota: [window(42, 300), window(86, 10080)],
    project: 'minimap',
    branch: 'feature/csv',
    folder: 'worktree',
    worktree: 'csv-export'
  },
  ...{ model: 'claude-opus-5-6', effort: 'high', profile: 'workspace' },
  usage: { runs: 3, inputTokens: 12_345, outputTokens: 678, costUSD: 0.42, ms: 65_000 }
}
let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'], now })
  narrow()
  computer = fakeComputer()
  computer.state.start = true
  computer.state.control = true
  computer.state.pulls = true
  computer.add(
    { id: 'chat', title: 'Export', kind: 'native', provider: 'claude', project: 'minimap', nth: 1 },
    { writable: true, context }
  )
  computer.histories.set('chat', [{ kind: 'message', role: 'assistant', text: 'Der Export fehlt.' }])
  computer.abouts.set('chat', { known, fresh })
  vi.stubGlobal('fetch', computer.fetch)
  history.replaceState(null, '')
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})
const sheet = (page: VueWrapper) => page.find('dialog')
async function opened(): Promise<VueWrapper> {
  const page = await pairedPage()
  await open(page)
  await page.get('.meter').trigger('click')
  await settle()
  return page
}
/** Hält das frische Lesen an. */
function slow(): { answer(failed?: boolean): Promise<void> } {
  let release = (_failed?: boolean) => {}
  const waiting = new Promise<boolean | undefined>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path.startsWith('/about/') && (await waiting)) throw new TypeError('Failed to fetch')
    return computer.fetch(path, init)
  })
  return {
    answer: async (failed) => {
      release(failed)
      await settle()
    }
  }
}

it('nennt Kontingent und Kontext zuerst, dann Verbrauch, womit und wo', async () => {
  const text = (await opened()).get('dialog').text()
  const order = [
    'Kontingent',
    '42',
    '86',
    'Kontext jetzt',
    '45.000 von 200.000 Token',
    'Verbrauch aller Aufträge',
    '12.345 ein · 678 aus'
  ]
  const places = [...order, 'claude-opus-5-6', 'feature/csv', 'csv-export'].map((word) => text.indexOf(word))
  expect(places).not.toContain(-1)
  expect(places).toEqual(places.toSorted((a, b) => a - b))
})

it('rundet große Zahlen und nennt den Zwischenspeicher und Unvollständiges klein darunter', async () => {
  const usage = { runs: 2, inputTokens: 82_414_029, cachedTokens: 79_557_465, partial: true as const }
  computer.abouts.set('chat', { known, fresh: { ...fresh, usage: { ...usage, outputTokens: 373_155 } } })
  const text = (await opened()).get('dialog').text()
  expect(text).toMatch(/82,4\sMio\. ein · 373\.155 aus/)
  expect(text).toMatch(/davon 79,6\sMio\. aus dem Zwischenspeicher · Ältere Aufträge unvollständig/)
})

it('öffnet sofort mit dem letzten Stand und seinem Alter; der neue kommt nach', async () => {
  const quota = slow()
  const page = await opened()
  expect(sheet(page).text()).toContain('40')
  expect(sheet(page).text()).toContain('12')
  expect(sheet(page).text()).not.toContain('86')
  await quota.answer()
  expect(sheet(page).text()).toContain('86')
})

it.each([
  ['danach', false],
  ['mitten in einem Lesen', true]
])('liest nach, wenn sein Projekt am Rechner aufgeht, %s', async (_when, reading) => {
  Object.assign(computer.rows[0]!, { closed: true })
  let answer = () => {}
  const waiting = new Promise<void>((resolve) => (answer = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const response = await computer.fetch(path, init)
    // Was vorher zu lesen begann, kennt die Verknüpfung noch nicht.
    if (reading && path.startsWith('/about/')) await waiting
    return response
  })
  const page = await opened()
  expect(sheet(page).text()).not.toContain('Vom Agenten')
  const links = [{ kind: 'ticket' as const, id: 'export/7', title: 'Export bauen', by: 'agent' as const }]
  computer.abouts.set('chat', { known: { ...known, links }, fresh: { ...fresh, links } })
  Object.assign(computer.rows[0]!, { closed: undefined })
  computer.changed()
  await settle()
  answer()
  await settle()
  expect(sheet(page).text()).toContain('Vom Agenten')
})

// Nach einem Neustart des Rechners: Das Handy zeigt den Chat noch offen und bekommt nie mit, dass er es kurz nicht war.
it('liest nach, wenn der Rechner das Projekt noch für zu hielt', async () => {
  computer.abouts.set('chat', { known: { ...known, closed: true }, fresh: { ...fresh, closed: true } })
  const page = await opened()
  expect(sheet(page).text()).not.toContain('Vom Agenten')
  const links = [{ kind: 'ticket' as const, id: 'export/7', title: 'Export bauen', by: 'agent' as const }]
  computer.abouts.set('chat', { known: { ...known, links }, fresh: { ...fresh, links } })
  await settle(2_500)
  await settle()
  expect(sheet(page).text()).toContain('Vom Agenten')
})

it('behält den letzten Stand, wenn das Lesen scheitert, und sagt es', async () => {
  const quota = slow()
  const page = await opened()
  await quota.answer(true)
  expect(sheet(page).text()).toContain('40')
  expect(sheet(page).text()).toContain('Nicht aktualisiert')
})

it('sagt ohne Kontingent einen kurzen Satz und bei Unbekanntem „unbekannt“, nie 0', async () => {
  const bare: RemoteAbout = { quota: [], project: 'minimap', usage: { runs: 1 } }
  computer.abouts.set('chat', { known: bare, fresh: bare })
  const page = await opened()
  expect(sheet(page).text()).toContain('Für dieses Konto ist kein Kontingent bekannt.')
  const rows = Object.fromEntries(
    sheet(page)
      .findAll('dl > div')
      .map((row) => [row.get('dt').text(), row.get('dd').text()])
  )
  expect(rows).toMatchObject({ Token: 'unbekannt', Kosten: 'unbekannt', Laufzeit: 'unbekannt', Modell: 'unbekannt' })
  expect(Object.values(rows)).not.toContain('0')
})

it('nennt das Limit mit seinem Ende', async () => {
  const limited = { ...fresh, limit: { until: now + 3_600_000 } }
  computer.abouts.set('chat', { known: limited, fresh: limited })
  expect((await opened()).get('dialog').text()).toMatch(/Limit erreicht bis .*21:00/)
})

it('öffnet auch im Lauf und ohne gemessenen Kontext', async () => {
  Object.assign(computer.views.get('chat')!, { status: 'running', context: undefined })
  const page = await opened()
  expect(sheet(page).text()).toContain('unbekannt')
})

it('bleibt offen, wenn ein Tipp im Blatt beginnt und daneben endet, weil es über die Tastatur rückt', async () => {
  const page = await opened()
  await sheet(page).get('h2').trigger('pointerdown')
  await sheet(page).trigger('click')
  expect(sheet(page).exists()).toBe(true)
})

it('beginnt mit dem Fokus auf dem Titel, nicht auf dem Kreuz (remote-control/230)', async () => {
  const page = await opened()
  expect(document.activeElement).toBe(sheet(page).get('h2').element)
})

it.each([
  ['mit dem Knopf', (page: VueWrapper) => click(page, 'Schließen')],
  [
    'mit einem Tipp daneben',
    async (page: VueWrapper) => {
      await sheet(page).trigger('pointerdown')
      await sheet(page).trigger('click')
    }
  ],
  ['mit Esc', (page: VueWrapper) => sheet(page).trigger('cancel')],
  ['mit „Zurück“', async () => history.back()]
])('schließt %s; Text und Chat bleiben, der Fokus liegt wieder auf dem Knopf', async (_, close) => {
  const page = await pairedPage()
  await open(page)
  await page.get('textarea').setValue('Halb fertig')
  const view = page.get('.view').element
  await page.get('.meter').trigger('click')
  await settle()
  await close(page)
  await vi.waitFor(async () => {
    await settle()
    expect(sheet(page).exists()).toBe(false)
  })
  expect(page.get('.view').element).toBe(view)
  expect(page.get<HTMLTextAreaElement>('textarea').element.value).toBe('Halb fertig')
  expect(document.activeElement).toBe(page.get('.meter').element)
})

describe('Arbeitsstand (remote-control/237)', () => {
  const pull = { ...{ id: 'p', number: 12, title: 'CSV-Export', project: 'minimap', stage: null }, blockers: [] }
  const row = { ...pull, draft: false, review: false, blocked: false }
  const view = {
    description: 'Listen',
    author: 'kim',
    assignees: [],
    branch: 'csv',
    base: 'main',
    tickets: { items: [], total: 0 }
  }
  const shows = (work: RemoteAbout['work']) => {
    if (work?.pull) computer.pullViews.set(work.pull.id, { row: work.pull, view })
    const about = { ...fresh, work }
    computer.abouts.set('chat', { known: about, fresh: about })
  }

  it('nennt auch einen gemergten und öffnet ihn; „Zurück“ führt in denselben Chat', async () => {
    shows({ pull: row, state: 'merged' })
    const page = await opened()
    expect(sheet(page).get('.target').text()).toMatch(/#12 · Gemergt\s*CSV-Export/)
    await sheet(page).get('.target').trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toContain('CSV-Export')
    await page.get('.view header button').trigger('click')
    await settle()
    expect(sheet(page).exists()).toBe(true)
    expect(page.text()).toContain('Der Export fehlt.')
  })

  it('öffnet nach einem Wechsel des Branches den neuen, nicht den, der noch dastand', async () => {
    shows({ pull: row })
    const page = await opened()
    shows({ pull: { ...row, id: 'q', number: 13, title: 'Umlaute' } })
    await sheet(page).get('.target').trigger('click')
    await settle()
    expect(page.get('.view h1').text()).toContain('Umlaute')
  })

  it('sagt, wenn es keinen gibt, und führt nur dann zu „PR erstellen“, wenn einer entstehen kann', async () => {
    shows({})
    computer.works.set('chat', { title: 'Export', files: ['a.ts'], total: 1, version: 'a'.repeat(64) })
    const page = await opened()
    expect(sheet(page).text()).toContain('Keiner')
    await sheet(page).get('.none button').trigger('click')
    await settle()
    expect(sheet(page).exists()).toBe(false)
    computer.state.start = false
    const other = await opened()
    expect(sheet(other).text()).toContain('Keiner')
    expect(sheet(other).text()).not.toContain('PR erstellen')
  })
})

describe('Aktivität (remote-control/242)', () => {
  const activity = {
    ...{ tools: { command: 5, file: 3, read: 0, other: 1 }, failed: 2, begun: 0 },
    ...{ approvals: 4, compactions: 1, wakes: 0 }
  }
  it('nennt die Zahlen unter Kontingent und Kontext und Unteragenten als unbekannt', async () => {
    computer.abouts.set('chat', { known: { ...fresh, activity }, fresh: { ...fresh, activity } })
    const text = sheet(await opened()).text()
    expect(text.indexOf('Kontext')).toBeLessThan(text.indexOf('Aktivität'))
    expect(text).toMatch(/Werkzeugaufrufe\s*9\s*Befehl\s5 · Datei\s3 · Werkzeug\s1/)
    expect(text).toMatch(/Unteragenten\s*unbekannt/)
    expect(text).toMatch(/Gescheitert oder abgelehnt\s*2/)
    expect(text).toMatch(/Aktive Abos\s*0/)
  })
})
