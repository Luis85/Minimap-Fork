// Was das Handy zeigt, während der Rechner eine Session beginnt (remote-control/296).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import type { StartProgress } from '@src/shared/remote/start-steps'
import { textDigest } from '@src/shared/util/text-digest'
import { click, open, openTab, pairedPage, settle } from '../../phone-page'
import { begin, begun, next, pasteNote, PROJECT, row, send, setStage, stage } from './start-stage'

const PULL = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
const at = (running: StartProgress['running'], ...steps: StartProgress['steps']): StartProgress => ({ steps, running })
enableAutoUnmount(afterEach)
setStage()

const shown = (page: VueWrapper) => page.findAll('.start li').map((step) => step.text())
/** Der Branch des Pull Requests liegt noch in keinem Worktree. */
function addPull(): void {
  const pull = stage.computer.addPull({ id: PULL, number: 12, title: 'CSV-Export', handover: 'question' })
  const tickets = { items: [], total: 0 }
  const view = { description: 'Export', author: 'kim', assignees: [], branch: 'csv', base: 'main', tickets }
  stage.computer.pullViews.set(PULL, { row: pull, view })
  stage.computer.pullSessions.set(PULL, { sessions: [], worktree: false, startIn: PROJECT })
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
  stage.computer.add({ id: 'a', title: 'Alter Chat', project: 'minimap', projectId: PROJECT }, { writable: true })
  addPull()
  stage.computer.state.control = true
  const page = await begin('worktree')
  await send(page)
  await open(page)
  await send(page, 'Weiter', '.view')
  expect(stage.computer.sent.map(({ path }) => path)).toContain('/prompt')
  await page.get('.back').trigger('click')
  await openTab(page, 'Backlog')
  await open(page)
  await send(page, 'Als CSV', '.view')
  expect(page.get('.view [role="alert"]').text()).toBe('Ein anderer Chat beginnt gerade. Sende danach noch einmal.')
  expect(page.get('.view textarea').element).toHaveProperty('value', 'Als CSV')
})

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
  stage.knows = true
  const before = await begin('worktree')
  await send(before)
  await next(at('preparing', 'checking', 'folder', 'preparing', 'agent'))
  before.unmount()
  // iOS hat die App beendet: Vom Tab blieb nichts.
  sessionStorage.clear()
  const page = await pairedPage()
  await settle()
  const [{ request } = { request: '' }] = begun()
  expect(stage.calls.at(-1)).toMatchObject({ path: '/outcome', request })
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
  await pasteNote(page)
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
  stage.computer.rows.push({ ...row, id: 'erster', title: 'Der erste' })
  stage.computer.views.set('erster', { sequence: 1, status: 'running', writable: false })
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
  stage.knows = true
  const page = await begin('worktree')
  await send(page)
  await next(at('preparing', 'checking', 'folder', 'preparing', 'agent'))
  await click(page, 'Abbrechen')
  await settle()
  const [{ request } = { request: '' }] = begun()
  expect(stage.calls).toContainEqual({ path: '/outcome', request, cancel: true })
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
