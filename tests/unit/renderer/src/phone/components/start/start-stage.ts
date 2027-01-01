/**
 * Ein Rechner, der auf jeden Start wartet, bis der Test ihn antworten lässt, und Handgriffe an den Startformularen
 * (remote-control/296, 449).
 */
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, vi } from 'vitest'
import type { RemoteOffer, RemoteRow } from '@src/shared/remote'
import { fakeComputer } from '../../fake-computer'
import { click, pairedPage, settle } from '../../phone-page'

export const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
export const offer: RemoteOffer = {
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
export const row: RemoteRow = {
  id: 'neu',
  title: 'Baue den Export',
  project: 'minimap',
  provider: 'claude',
  status: 'running',
  kind: 'native'
}

type Answer = ReturnType<typeof fakeComputer>['starts'][number]
/** Je Test neu; `calls`: was an `/start` und `/outcome` ging, `knows`: Der Rechner kennt laufende Starts an ihrer Kennung. */
export const stage = {
  computer: fakeComputer(),
  calls: [] as { path: string; request: string; cancel?: true }[],
  knows: false
}
let waiting: (() => void) | undefined
/** Lässt den Rechner auf den nächsten Aufruf antworten. */
export async function next(answer: Answer): Promise<void> {
  stage.computer.starts.push(answer)
  waiting?.()
  await settle()
}
export function setStage(): void {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
    const computer = fakeComputer()
    Object.assign(stage, { computer, calls: [], knows: false })
    waiting = undefined
    Object.assign(computer.state, { start: true, pulls: true })
    computer.projects.push({ id: PROJECT, name: 'minimap' })
    computer.offers.set(PROJECT, offer)
    computer.views.set('neu', { sequence: 1, status: 'running', writable: false })
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path !== '/start' && path !== '/outcome') return computer.fetch(path, init)
      stage.calls.push({ path, ...JSON.parse(String(init?.body)) })
      if (path === '/outcome' && stage.calls.at(-1)?.cancel) return new Response('', { status: 202 })
      if (path === '/outcome' && !stage.knows) return computer.fetch(path, init)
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
}

export async function send(page: VueWrapper, text = 'Baue den Export', where = ''): Promise<void> {
  await page.get(`${where} textarea`).setValue(text)
  await page.get(`${where} form`).trigger('submit')
  await settle()
}
/** Ein neuer Chat im Worktree; eine Idee beginnt im Backlog. */
export async function begin(folder: string): Promise<VueWrapper> {
  if (folder === 'worktree') localStorage.setItem('minimap-start-defaults', JSON.stringify({ folder }))
  const page = await pairedPage()
  if (folder !== 'idea') return page
  await click(page, 'Backlog')
  await click(page, 'Neue Idee')
  return page
}

export async function pasteNote(page: VueWrapper): Promise<void> {
  const files = [new File(['Notiz'], 'notiz.md', { type: 'text/markdown' })]
  const paste = new Event('paste', { bubbles: true, cancelable: true })
  page.get('textarea').element.dispatchEvent(Object.assign(paste, { clipboardData: { files, getData: () => '' } }))
  await settle()
}
export const begun = () => stage.calls.filter(({ path }) => path === '/start')
