/** „Mehr zum Chat“ hinter dem Kontextknopf (remote-control/221): was dort steht, wie es sich öffnet und schließt. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteAbout } from '@src/shared/remote/about'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openPart, pairedPage, settle } from './phone-page'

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
const tabs = (page: VueWrapper) =>
  sheet(page)
    .findAll('[role="tab"]')
    .map((tab) => tab.text())
const rowsIn = (page: VueWrapper) =>
  Object.fromEntries(
    sheet(page)
      .findAll('dl > div')
      .map((row) => [row.get('dt').text(), row.get('dd').text()])
  )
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

it('beginnt mit Kontext und Kontingent; Verbrauch, womit und wo stehen je einen Tipp entfernt', async () => {
  const page = await opened()
  expect(tabs(page)).toEqual(['Stand', 'Verlauf', 'Umgebung'])
  const text = sheet(page).text()
  const places = ['Export', 'Kontext jetzt', '45.000 von 200.000 Token', 'Kontingent, ', '42', '86'].map((word) =>
    text.indexOf(word)
  )
  expect(places).not.toContain(-1)
  expect(places).toEqual(places.toSorted((a, b) => a - b))
  expect(text).not.toContain('Kosten')
  await openPart(page, 'Verlauf')
  expect(rowsIn(page)).toMatchObject({ 'Token ein': '12.345', 'Token aus': '678', Aufträge: '3' })
  await openPart(page, 'Umgebung')
  expect(rowsIn(page)).toMatchObject({ Modell: 'claude-opus-5-6', Branch: 'feature/csv', Ordner: 'csv-export' })
})

it('wechselt die Reiter auch mit den Pfeiltasten und beginnt beim nächsten Öffnen wieder mit dem Stand', async () => {
  const page = await opened()
  await sheet(page).get('[role="tablist"]').trigger('keydown', { key: 'ArrowRight' })
  expect(sheet(page).get('[aria-selected="true"]').text()).toBe('Verlauf')
  await click(page, 'Schließen')
  await page.get('.meter').trigger('click')
  await settle()
  expect(sheet(page).get('[aria-selected="true"]').text()).toBe('Stand')
})

it('lässt bei einer fremden Session weg, was der Rechner nicht weiß, auch den leeren Reiter', async () => {
  Object.assign(computer.rows[0]!, { kind: 'terminal' })
  const bare: RemoteAbout = { quota: [], project: 'minimap', branch: 'main' }
  computer.abouts.set('chat', { known: bare, fresh: bare })
  const page = await opened()
  expect(tabs(page)).toEqual(['Stand', 'Umgebung'])
  await openPart(page, 'Umgebung')
  expect(Object.keys(rowsIn(page))).toEqual(['Anbieter', 'Projekt', 'Branch'])
})

it('rundet große Zahlen, nennt den Zwischenspeicher für sich und Unvollständiges klein darunter', async () => {
  const usage = { runs: 2, inputTokens: 82_414_029, cachedTokens: 79_557_465, partial: true as const }
  computer.abouts.set('chat', { known, fresh: { ...fresh, usage: { ...usage, outputTokens: 373_155 } } })
  const page = await opened()
  await openPart(page, 'Verlauf')
  const rows = rowsIn(page)
  expect(rows['Token ein']).toMatch(/82,4\sMio\.\s*Ältere Aufträge unvollständig/)
  expect(rows['davon Zwischenspeicher']).toMatch(/^79,6\sMio\.$/)
  expect(rows['Token aus']).toBe('373.155')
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
  await openPart(page, 'Verlauf')
  const used = rowsIn(page)
  expect(used).toMatchObject({ 'Token ein': 'unbekannt', Kosten: 'unbekannt', Laufzeit: 'unbekannt' })
  await openPart(page, 'Umgebung')
  const rows = { ...used, ...rowsIn(page) }
  expect(rows).toMatchObject({ Modell: 'unbekannt' })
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
  it('nennt die Zahlen und Unteragenten als unbekannt', async () => {
    computer.abouts.set('chat', { known: { ...fresh, activity }, fresh: { ...fresh, activity } })
    const page = await opened()
    await openPart(page, 'Verlauf')
    const text = sheet(page).text()
    expect(text).toMatch(/Werkzeugaufrufe\s*9\s*Befehl\s5 · Datei\s3 · Werkzeug\s1/)
    expect(text).toMatch(/Unteragenten\s*unbekannt/)
    expect(text).toMatch(/Gescheitert oder abgelehnt\s*2/)
    expect(text).toMatch(/Aktive Abos\s*0/)
  })
  async function lead(page: VueWrapper, name: string): Promise<void> {
    await sheet(page).get(`button[aria-label="${name}"]`).trigger('click')
    await settle()
  }
  it('führt zu den abgezweigten Chats und zu den Abos; was dieses Gerät nicht sieht, steht dort nicht', async () => {
    const more = { ...fresh, activity: { ...activity, begun: 2 } }
    computer.abouts.set('chat', { known: more, fresh: more })
    const projectId = '7d1f0c52-6f0b-4a55-8a2e-1b2f3c4d5e6f'
    Object.assign(computer.rows[0]!, { projectId })
    computer.add({ id: 'zweig', title: 'Sichtbar', projectId, nth: 2, origins: [{ session: 'chat' }] })
    const item = { id: 'e', links: 'all', once: false, until: now + 3_600_000 }
    Object.assign(computer.views.get('chat')!, { events: { allowed: true, items: [item] } })
    const page = await opened()
    await openPart(page, 'Verlauf')
    await lead(page, 'Aktive Abos: 1')
    expect(sheet(page).get('h2').text()).toBe('Wecken durch den Agenten')
    history.back()
    await settle()
    await settle()
    if (!sheet(page).exists()) await page.get('.meter').trigger('click')
    await settle()
    await openPart(page, 'Verlauf')
    await lead(page, 'Abgezweigte Chats: 2')
    expect(sheet(page).exists()).toBe(false)
    expect(page.get('.view').text()).toContain('Sichtbar')
    // Zwei hat er begonnen, einen davon sieht dieses Gerät: Vom anderen steht hier auch kein Platzhalter.
    expect(page.findAll('.view .node').length).toBe(2)
  })

  it('führt nirgends hin, wo es nichts zu sehen gibt', async () => {
    const more = { ...fresh, activity: { ...activity, begun: 2 } }
    computer.abouts.set('chat', { known: more, fresh: more })
    const page = await opened()
    await openPart(page, 'Verlauf')
    expect(sheet(page).text()).toMatch(/Abgezweigte Chats\s*2/)
    expect(sheet(page).find('button[aria-label^="Abgezweigte Chats"]').exists()).toBe(false)
  })
})
