/** Einträge aus Minimap an einer Nachricht vom Handy (remote-control/246): suchen, wählen, behalten, senden, zeigen. */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteOffer } from '@src/shared/remote'
import type { RemoteFound, RemoteHit } from '@src/shared/remote/mentions'
import { fakeComputer } from './fake-computer'
import { button, click, open, openPage, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const OTHER = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b13'
const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b12'
const hit = (kind: RemoteHit['kind'], id: string, title: string, more: Partial<RemoteHit> = {}): RemoteHit => ({
  ...{ kind, id, parts: [{ text: title, match: false }] },
  ...more
})
const alpha = hit('ticket', '.scratch/alpha/issues/01-a.md', 'Suche', {
  number: { text: '#01', match: false },
  context: 'Alpha'
})
const beta = hit('ticket', '.scratch/beta/issues/01-b.md', 'Suche', {
  number: { text: '#01', match: false },
  context: 'Beta'
})
const file = hit('file', 'src/index.ts', 'index.ts', { context: 'src' })
const found = (fields: Partial<RemoteFound> = {}): RemoteFound => ({
  ...{ sessions: [], tickets: [], files: [], more: [] },
  ...fields
})
const refOf = ({ kind, id }: RemoteHit) => ({ kind, id })

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  computer.state.start = true
  computer.finds.set('', found({ tickets: [alpha, beta], files: [file], recent: found({ files: [file] }) }))
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

async function chat(view: object = {}): Promise<VueWrapper> {
  computer.add({ id: ID, title: 'Chat' }, { writable: true, images: true, ...view })
  const page = await pairedPage()
  await open(page)
  return page
}
async function search(page: VueWrapper): Promise<void> {
  await click(page, 'Hinzufügen')
  await click(page, 'Aus Minimap')
}
const hits = (page: VueWrapper) => page.findAll('dialog .hit')
const titled = (page: VueWrapper, text: string) => hits(page).find((row) => row.text().includes(text))!
async function choose(page: VueWrapper, ...texts: string[]): Promise<void> {
  await search(page)
  for (const text of texts) await titled(page, text).trigger('click')
  await click(page, 'Schließen')
}
const chosen = (page: VueWrapper) => page.findAll('.mentions li .truncate').map((item) => item.text())
async function type(page: VueWrapper, text: string): Promise<void> {
  await page.get('dialog input[type=search]').setValue(text)
  await settle(100)
}
async function submit(page: VueWrapper, text = 'Was ist das?'): Promise<void> {
  await page.get('textarea').setValue(text)
  await page.get('form').trigger('submit')
  await settle()
}

it('sucht im Projekt des Chats, zuerst das zuletzt Verwendete, dann je Reiter', async () => {
  const page = await chat()
  await search(page)
  expect(page.findAll('dialog h3').map((item) => item.text())).toEqual(['Zuletzt verwendet', 'Tickets'])
  expect(hits(page).map((row) => row.text())).toEqual(['index.tssrc', '#01 SucheAlpha', '#01 SucheBeta'])
  computer.finds.set('ind', found({ files: [file], more: ['files'] }))
  await type(page, 'ind')
  expect(computer.reads.at(-1)).toBe(`/find/session/${ID}/ind`)
  expect(page.findAll('dialog h3').map((item) => item.text())).toEqual(['Dateien'])
  await click(page, 'Dateien')
  expect(page.get('dialog').text()).toContain('Die ersten 1 Treffer')
  await click(page, 'Tickets')
  await type(page, 'nichts')
  expect(page.get('dialog [role=status]').text()).toBe('Nichts passt zu „nichts“.')
})

it('zeigt unter „Alle“ je Art fünf und führt zu den übrigen', async () => {
  const files = Array.from({ length: 7 }, (_, at) => hit('file', `${at}.ts`, `${at}.ts`))
  computer.finds.set('', found({ files }))
  const page = await chat()
  await search(page)
  expect(hits(page)).toHaveLength(5)
  await click(page, 'Alle Dateien')
  expect(hits(page)).toHaveLength(7)
})

it('fragt nach, solange der Rechner noch Dateien liest', async () => {
  computer.finds.set('', found({ pending: true }))
  const page = await chat()
  await search(page)
  expect(page.get('dialog [role=status]').text()).toBe('Dateien werden gelesen …')
  computer.finds.set('', found({ files: [file] }))
  await settle(600)
  expect(hits(page).map((row) => row.text())).toEqual(['index.tssrc'])
  expect(page.get('dialog [role=status]').text()).toBe('')
})

it('nimmt mehrere, auch gleich benannte, lässt sie einzeln entfernen und schickt nur Kennungen', async () => {
  const page = await chat()
  await choose(page, 'Alpha', 'Beta', 'index.ts')
  expect(chosen(page)).toEqual(['Suche', 'Suche', 'index.ts'])
  await click(page, 'index.ts entfernen')
  expect(chosen(page)).toEqual(['Suche', 'Suche'])
  await search(page)
  expect(titled(page, 'Beta').attributes('aria-pressed')).toBe('true')
  await titled(page, 'Beta').trigger('click')
  await click(page, 'Schließen')
  await submit(page)
  expect(computer.sent.at(-1)?.body).toMatchObject({ prompt: 'Was ist das?', mentions: [refOf(alpha)] })
  expect(chosen(page)).toEqual([])
})

it('entfernt einen Eintrag, ohne die Tastatur zu schließen (remote-control/383)', async () => {
  const page = await chat()
  await choose(page, 'Alpha', 'index.ts')
  page.get<HTMLElement>('textarea').element.focus()
  const press = new MouseEvent('mousedown', { cancelable: true, bubbles: true })
  button(page, 'index.ts entfernen').element.dispatchEvent(press)
  expect(press.defaultPrevented).toBe(true)
  await click(page, 'index.ts entfernen')
  expect(chosen(page)).toEqual(['Suche'])
  expect(document.activeElement?.tagName).toBe('TEXTAREA')
})

it('nimmt höchstens zehn', async () => {
  computer.finds.set(
    'viele',
    found({ files: Array.from({ length: 11 }, (_, at) => hit('file', `${at}.ts`, `${at}.ts`)) })
  )
  const page = await chat()
  await search(page)
  await type(page, 'viele')
  await click(page, 'Dateien')
  for (const row of hits(page).slice(0, 10)) await row.trigger('click')
  expect(titled(page, '10.ts').attributes('disabled')).toBeDefined()
  expect(titled(page, '9.ts').attributes('disabled')).toBeUndefined()
  expect(page.get('dialog [role=status]').text()).toBe('10 von 10 Einträgen')
})

it('behält sie beim Wechsel der Ansicht und beim Neuladen, aber nicht ohne Zugang', async () => {
  const page = await chat()
  await choose(page, 'Alpha')
  await click(page, 'Zurück')
  await open(page)
  expect(chosen(page)).toEqual(['Suche'])
  page.unmount()
  const again = await openPage()
  expect(chosen(again)).toEqual(['Suche'])
  await submit(again)
  expect(computer.sent.at(-1)?.body).toMatchObject({ mentions: [refOf(alpha)] })
  await choose(again, 'Beta')
  again.unmount()
  localStorage.clear()
  ;(await openPage()).unmount()
  expect(sessionStorage.getItem('minimap-place') ?? '').not.toContain('Suche')
})

it('sagt, welcher fehlt, und schickt nichts, bis er entfernt ist', async () => {
  const page = await chat()
  await choose(page, 'Alpha', 'Beta')
  computer.state.refuse = 'no-item'
  computer.state.missing = [refOf(beta)]
  await submit(page)
  expect(page.get('textarea').element.value).toBe('Was ist das?')
  expect(page.findAll('.mentions li').map((item) => item.find('.gone').exists())).toEqual([false, true])
  expect(page.text()).toContain('Ein Eintrag ist nicht mehr da.')
  expect(button(page, 'Senden').attributes('disabled')).toBeDefined()
  computer.state.refuse = undefined
  await page.findAll('.mentions li button')[1]!.trigger('click')
  await submit(page)
  expect(computer.sent.at(-1)?.body).toMatchObject({ mentions: [refOf(alpha)] })
})

it('stellt eine zurückgenommene Nachricht mit ihren Einträgen wieder her', async () => {
  const mentions = [
    { ...refOf(alpha), title: 'Suche' },
    { ...refOf(file), title: 'index.ts', gone: true as const }
  ]
  const page = await chat({
    waiting: { messages: [{ id: 'm', text: 'Später', mentions }], paused: true, why: 'missing' }
  })
  expect(page.text()).toContain('Angehalten, weil ein Eintrag nicht mehr da ist.')
  await click(page, 'Zurücknehmen')
  expect(page.get('textarea').element.value).toBe('Später')
  expect(chosen(page)).toEqual(['Suche', 'index.ts'])
  expect(page.findAll('.mentions .gone')).toHaveLength(1)
})

it('zeigt sie an der eigenen Nachricht; ein Tipp öffnet, wofür es eine Ansicht gibt', async () => {
  const mentions = [
    { kind: 'epic' as const, id: 'handy', title: 'Handy' },
    { kind: 'file' as const, id: 'a.ts', title: 'a.ts' },
    { kind: 'session' as const, title: 'Weg' },
    { kind: 'session' as const, id: OTHER, title: 'Anderer' }
  ]
  const entry = { kind: 'message' as const, role: 'user' as const, text: 'Und?', mentions }
  computer.histories.set(ID, [entry])
  const page = await chat()
  computer.add({ id: OTHER, title: 'Anderer' }, { writable: true })
  await settle(5_000)
  const shown = () => page.findAll('.message .mention')
  expect(shown().map((item) => item.element.tagName.toLowerCase())).toEqual(['button', 'span', 'span', 'button'])
  await shown()[0]!.trigger('click')
  await settle()
  expect(computer.reads.some((path) => path.startsWith(`/linked/${ID}/epic/`))).toBe(true)
})

it('gibt sie einer neuen Session mit und nennt, was beim Start fehlt', async () => {
  const offer: RemoteOffer = {
    worktree: true,
    providers: [
      {
        ...{ id: 'claude', state: 'ready', profiles: ['read-only', 'ask-first'] },
        models: [{ id: 'opus', efforts: [], defaultEffort: null }]
      }
    ]
  }
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.offers.set(PROJECT, offer)
  const page = await pairedPage()
  await page.get('textarea').trigger('focusin')
  await choose(page, 'Alpha')
  expect(computer.reads).toContain(`/find/project/${PROJECT}/`)
  computer.starts.push({ reason: 'no-item', missing: [refOf(alpha)] })
  await submit(page, 'Los')
  expect(computer.sent.at(-1)?.body).toMatchObject({ prompt: 'Los', mentions: [refOf(alpha)] })
  expect(page.findAll('.mentions .gone')).toHaveLength(1)
})

const kinds: [string, Partial<Pick<RemoteFound, 'sessions' | 'tickets' | 'files'>>][] = [
  ['session', { sessions: [hit('session', OTHER, 'Etikett')] }],
  ['ticket', { tickets: [hit('ticket', '.scratch/a/issues/01-a.md', 'Etikett')] }],
  ['feature', { tickets: [hit('feature', '.scratch/a', 'Etikett')] }],
  ['epic', { tickets: [hit('epic', 'bau', 'Etikett')] }],
  ['file', { files: [hit('file', 'src/etikett.ts', 'Etikett')] }]
]
it.each(kinds)('nimmt die Art „%s“, zeigt sie mit Zeichen und Titel und schickt ihre Kennung', async (kind, some) => {
  computer.finds.set('', found(some))
  const page = await chat()
  await choose(page, 'Etikett')
  const line = page.get('.mentions li')
  expect(chosen(page)).toEqual(['Etikett'])
  expect(line.find('svg').exists()).toBe(true)
  const { id } = Object.values(some).flat()[0]!
  await submit(page)
  expect(computer.sent.at(-1)?.body).toMatchObject({ mentions: [{ kind, id }] })
  await choose(page, 'Etikett')
  await click(page, 'Etikett entfernen')
  expect(chosen(page)).toEqual([])
})
