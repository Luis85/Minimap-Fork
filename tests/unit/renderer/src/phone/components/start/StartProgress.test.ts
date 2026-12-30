// Was das Handy zeigt, während der Rechner eine Session beginnt (remote-control/296).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemoteOffer, RemoteRow } from '@src/shared/remote'
import type { StartProgress } from '@src/shared/remote/start-steps'
import { textDigest } from '@src/shared/util/text-digest'
import { fakeComputer } from '../../fake-computer'
import { click, open, openTab, pairedPage, settle } from '../../phone-page'

const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const PULL = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
const offer: RemoteOffer = {
  worktree: true,
  providers: [
    {
      id: 'claude',
      state: 'ready',
      models: [{ id: 'opus', efforts: ['high'], defaultEffort: 'high' }],
      profiles: ['ask-first']
    }
  ]
}
const row: RemoteRow = {
  id: 'neu',
  title: 'Baue den Export',
  project: 'minimap',
  provider: 'claude',
  status: 'running',
  kind: 'native'
}
const at = (running: StartProgress['running'], ...steps: StartProgress['steps']): StartProgress => ({ steps, running })

let computer: ReturnType<typeof fakeComputer>
/** Lässt den Rechner auf den nächsten Aufruf antworten. */
let next: (answer: (typeof computer.starts)[number]) => Promise<void>
/** Was an `/start` und `/outcome` ging; `knows`: Der Rechner kennt laufende Starts an ihrer Kennung. */
let calls: { path: string; request: string; cancel?: true }[]
let knows: boolean
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  computer.state.start = true
  computer.state.pulls = true
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  computer.offers.set(PROJECT, offer)
  computer.views.set('neu', { sequence: 1, status: 'running', writable: false })
  calls = []
  knows = false
  let waiting: (() => void) | undefined
  next = async (answer) => {
    computer.starts.push(answer)
    waiting?.()
    await settle()
  }
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path !== '/start' && path !== '/outcome') return computer.fetch(path, init)
    calls.push({ path, ...JSON.parse(String(init?.body)) })
    if (path === '/outcome' && calls.at(-1)?.cancel) return new Response('', { status: 202 })
    if (path === '/outcome' && !knows) return computer.fetch(path, init)
    await new Promise<void>((resolve) => (waiting = resolve))
    return computer.fetch('/start', init)
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

const shown = (page: VueWrapper) => page.findAll('.start li').map((step) => step.text())
/** Der Branch des Pull Requests liegt noch in keinem Worktree. */
function addPull(): void {
  const pull = computer.addPull({ id: PULL, number: 12, title: 'CSV-Export', handover: 'question' })
  const tickets = { items: [], total: 0 }
  const view = { description: 'Export', author: 'kim', assignees: [], branch: 'csv', base: 'main', tickets }
  computer.pullViews.set(PULL, { row: pull, view })
  computer.pullSessions.set(PULL, { sessions: [], worktree: false, startIn: PROJECT })
}
async function send(page: VueWrapper, text = 'Baue den Export', where = ''): Promise<void> {
  await page.get(`${where} textarea`).setValue(text)
  await page.get(`${where} form`).trigger('submit')
  await settle()
}
/** Ein neuer Chat im Worktree; eine Idee beginnt im Backlog. */
async function begin(folder: string): Promise<VueWrapper> {
  if (folder === 'worktree') localStorage.setItem('minimap-start-defaults', JSON.stringify({ folder }))
  const page = await pairedPage()
  if (folder !== 'idea') return page
  await click(page, 'Backlog')
  await click(page, 'Neue Idee')
  return page
}

it.each(['worktree', 'idea'])(
  'zeigt bei „%s“ sofort Nachricht und Schritte, dann jeden Fortschritt',
  async (folder) => {
    const page = await begin(folder)
    await send(page)
    // Der Rechner hat noch nicht geantwortet.
    expect(page.get('.message.own').text()).toContain('Baue den Export')
    expect(page.get('textarea').element.value).toBe('')
    expect(shown(page)).toEqual([
      'Auftrag wird geprüftläuft',
      'Arbeitsordner wird angelegtwartet',
      'Agent startetwartet'
    ])
    await next(at('preparing', 'checking', 'folder', 'preparing', 'agent'))
    expect(shown(page)).toEqual([
      '✓Auftrag wird geprüftfertig',
      '✓Arbeitsordner wird angelegtfertig',
      'Arbeitsordner wird vorbereitetläuft',
      'Agent startetwartet'
    ])
    expect(page.get('[aria-current="step"]').text()).toContain('vorbereitet')
    await next({ row })
    expect(page.get('.view h1').text()).toBe('Baue den Export')
    expect(page.find('.start').exists()).toBe(false)
  }
)

it('zeigt sie auch am Pull Request, dessen Branch noch fehlt', async () => {
  addPull()
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  await send(page, 'Als CSV', '.view')
  expect(page.get('.start .message.own').text()).toContain('Als CSV')
  await next(at('fetching', 'checking', 'fetching', 'agent'))
  expect(shown(page)).toEqual(['✓Auftrag wird geprüftfertig', 'Branch wird geholtläuft', 'Agent startetwartet'])
  await next({ reason: 'slow', step: 'fetching' })
  expect(page.get('[data-state="failed"]').text()).toBe('!Branch wird geholtgescheitert')
  expect(page.get('.start [role="alert"]').text()).toBe('Ein Schritt antwortete nicht rechtzeitig.')
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Als CSV')
})

it('sagt nach einer halben Minute im selben Schritt, dass man die Ansicht verlassen kann', async () => {
  const page = await begin('worktree')
  await send(page)
  await settle(29_000)
  expect(page.find('.start .slow').exists()).toBe(false)
  await next(at('folder', 'checking', 'folder', 'agent'))
  await settle(29_000)
  expect(page.find('.start .slow').exists()).toBe(false)
  await settle(1_000)
  expect(page.get('.start .slow').text()).toBe('Das dauert länger als üblich. Du kannst die Ansicht verlassen.')
})

it('nennt den Grund am Schritt und beginnt mit „Erneut versuchen“ neu', async () => {
  const page = await begin('worktree')
  await send(page)
  await next({ reason: 'worktree', step: 'folder' })
  expect(page.get('[data-state="failed"]').attributes('data-step')).toBe('folder')
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  await click(page, 'Erneut versuchen')
  await settle()
  expect(page.get('[data-state="running"]').attributes('data-step')).toBe('checking')
  await next({ row })
  expect(page.get('.view h1').text()).toBe('Baue den Export')
})

it('lässt andere Chats bedienen und sagt bei einem zweiten Start, dass der erste noch läuft', async () => {
  computer.add({ id: 'a', title: 'Alter Chat', project: 'minimap', projectId: PROJECT }, { writable: true })
  addPull()
  computer.state.control = true
  const page = await begin('worktree')
  await send(page)
  await open(page)
  await send(page, 'Weiter', '.view')
  expect(computer.sent.map(({ path }) => path)).toContain('/prompt')
  await page.get('.back').trigger('click')
  await openTab(page, 'Backlog')
  await open(page)
  await send(page, 'Als CSV', '.view')
  expect(page.get('.view [role="alert"]').text()).toBe('Ein anderer Chat beginnt gerade. Sende danach noch einmal.')
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Als CSV')
})

const begun = () => calls.filter(({ path }) => path === '/start')
const starting = (page: VueWrapper) => page.find('[data-starting]')

it('zeigt einen Start, dessen Ansicht man verließ, in der Liste der Chats', async () => {
  addPull()
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  await send(page, 'Als CSV', '.view')
  expect(starting(page).exists()).toBe(false)
  await page.get('.back').trigger('click')
  await openTab(page, 'Chats')
  await next(at('fetching', 'checking', 'fetching', 'agent'))
  expect(starting(page).text()).toContain('Als CSV')
  expect(starting(page).get('[role="status"]').text()).toBe('Branch wird geholt')
  await next({ row })
  expect(starting(page).exists()).toBe(false)
})

it('findet ihn nach dem Neuladen wieder, ohne ihn ein zweites Mal zu beginnen', async () => {
  knows = true
  const before = await begin('worktree')
  await send(before)
  await next(at('preparing', 'checking', 'folder', 'preparing', 'agent'))
  before.unmount()
  // iOS hat die App beendet: Vom Tab blieb nichts.
  sessionStorage.clear()
  const page = await pairedPage()
  await settle()
  const [{ request } = { request: '' }] = begun()
  expect(calls.at(-1)).toMatchObject({ path: '/outcome', request })
  await next(at('agent', 'checking', 'folder', 'preparing', 'agent'))
  expect(page.get('.start .message.own').text()).toContain('Baue den Export')
  expect(page.get('[aria-current="step"]').text()).toContain('Agent startet')
  await next({ row })
  expect(page.find('.start').exists()).toBe(false)
  expect(begun()).toHaveLength(1)
  expect(localStorage.getItem('minimap-start')).toBeNull()
})

/** Der Start ging hinaus, sein Ausgang blieb offen, und die Seite lud neu; `PULL` ist seine Kennung. */
async function reloaded(): Promise<VueWrapper> {
  const order = { provider: 'claude', model: 'opus', effort: 'high', profile: 'ask-first', folder: 'main' }
  const print = textDigest(JSON.stringify({ ...order, project: PROJECT, prompt: 'Baue den Export' }))
  localStorage.setItem('minimap-start', JSON.stringify({ request: PULL, form: '', prompt: 'Baue den Export', print }))
  const page = await pairedPage()
  await openTab(page, 'Chats')
  await settle()
  return page
}

it('fragt mit derselben Kennung, wenn der Rechner den Start nach dem Neuladen nicht mehr kennt', async () => {
  const page = await reloaded()
  expect(begun()).toHaveLength(0)
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toMatchObject([{ request: PULL }])
})

it('beginnt neu, wenn nach dem Neuladen bei gleichem Text eine Datei dazukam, und schickt sie mit', async () => {
  const page = await reloaded()
  const files = [new File(['Notiz'], 'notiz.md', { type: 'text/markdown' })]
  const paste = new Event('paste', { bubbles: true, cancelable: true })
  page.get('textarea').element.dispatchEvent(Object.assign(paste, { clipboardData: { files, getData: () => '' } }))
  await settle()
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toMatchObject([{ prompt: 'Baue den Export', files: [{ name: 'notiz.md' }] }])
  expect(begun()[0]!.request).not.toBe(PULL)
})

it('beginnt neu, wenn nach dem Neuladen bei gleichem Text eine andere Auswahl gilt', async () => {
  localStorage.setItem('minimap-start-defaults', JSON.stringify({ folder: 'worktree' }))
  const page = await reloaded()
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toMatchObject([{ folder: 'worktree' }])
  expect(begun()[0]!.request).not.toBe(PULL)
})

it('führt zum schon begonnenen Chat, wenn der Rechner die Kennung für etwas anderes kennt; der Text bleibt', async () => {
  computer.rows.push({ ...row, id: 'erster', title: 'Der erste' })
  computer.views.set('erster', { sequence: 1, status: 'running', writable: false })
  const page = await begin('worktree')
  await send(page)
  await next({ reason: 'begun', chat: 'erster', step: 'checking' })
  expect(page.get('.start [role="alert"]').text()).toContain('hat schon einen Chat begonnen')
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  await click(page, 'Chat öffnen')
  await settle()
  expect(page.get('.view h1').text()).toBe('Der erste')
})

it('beginnt nach dieser Meldung mit „Erneut versuchen“ einen eigenen Chat', async () => {
  const page = await begin('worktree')
  await send(page)
  await next({ reason: 'begun', chat: 'erster', step: 'checking' })
  await click(page, 'Erneut versuchen')
  await settle()
  expect(begun()).toHaveLength(2)
  expect(begun()[1]!.request).not.toBe(begun()[0]!.request)
})

it('bricht ihn ab; der Text steht wieder im Eingabefeld', async () => {
  knows = true
  const page = await begin('worktree')
  await send(page)
  await next(at('preparing', 'checking', 'folder', 'preparing', 'agent'))
  await click(page, 'Abbrechen')
  await settle()
  const [{ request } = { request: '' }] = begun()
  expect(calls).toContainEqual({ path: '/outcome', request, cancel: true })
  expect(page.get('.start').text()).toContain('Wird abgebrochen')
  await next({ reason: 'cancelled', step: 'preparing' })
  expect(page.find('.start').exists()).toBe(false)
  expect(page.find('[role="alert"]').exists()).toBe(false)
  expect(page.get('textarea').element.value).toBe('Baue den Export')
  await page.get('form').trigger('submit')
  await settle()
  expect(begun()).toHaveLength(2)
  expect(begun()[1]!.request).not.toBe(request)
})
