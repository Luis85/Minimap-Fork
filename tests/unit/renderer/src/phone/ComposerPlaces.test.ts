/**
 * Jeder Ort des Eingabefelds (remote-control/288): was dort steht, was zur Wahl steht, unter welchem Schlüssel der Text
 * liegt und wohin er geht. Eine Nachricht darf nie ein anderes Ziel bekommen.
 */
import { enableAutoUnmount, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { storedPlace } from '@src/renderer/src/phone/place-store'
import type { RemoteView } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, narrow, open, openTab, pairedPage, settle, stubResize } from './phone-page'

const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'
const CHAT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const TALK = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b12'
const ASKED = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b13'
const terminal = { lines: ['$ '], row: 0, column: 2, interactive: true }

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  Object.assign(computer.state, { control: true, start: true, inbox: true, pulls: true })
  computer.projects.push({ id: PROJECT, name: 'minimap' })
  const models = [{ id: 'opus', efforts: [], defaultEffort: null, images: true as const }]
  computer.offers.set(PROJECT, {
    worktree: true,
    providers: [{ id: 'claude', state: 'ready', models, profiles: ['read-only', 'ask-first'] }]
  })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

async function chat(view: Partial<RemoteView> = {}, kind: 'native' | 'terminal' = 'native'): Promise<VueWrapper> {
  computer.add({ id: CHAT, title: 'Export', projectId: PROJECT, nth: 1, kind, status: view.status ?? 'free' }, view)
  computer.histories.set(CHAT, [
    { kind: 'message', role: 'user', text: 'Eins' },
    { kind: 'message', role: 'assistant', text: 'Zwei' }
  ])
  computer.marks.set(CHAT, { turns: [{ at: 2, turn: 't1' }] })
  const page = await pairedPage()
  await open(page)
  return page
}
async function pull(question?: string): Promise<VueWrapper> {
  const row = computer.addPull({
    id: 'p',
    number: 12,
    title: 'CSV',
    ...(question && { handover: 'question', question })
  })
  const tickets = { items: [], total: 0 }
  computer.pullViews.set('p', {
    row,
    view: { description: '', assignees: [], branch: 'csv', base: 'main', tickets }
  } as never)
  computer.pullSessions.set('p', { sessions: [], worktree: true, startIn: PROJECT })
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  await open(page)
  return page
}
async function talk(asks?: { decision: boolean; options: string[] }): Promise<VueWrapper> {
  if (!computer.inbox.list.projects.length) computer.inbox.addProject(PROJECT, 'minimap')
  const messages = asks && [{ id: ASKED, from: 'Reviewer', agoMs: 1_000, body: 'Soll ich?', asks }]
  computer.inbox.add(TALK, { row: { title: 'Doku', ...(asks && { asks: 'question' }) }, ...(messages && { messages }) })
  const page = await pairedPage()
  await openTab(page, 'Inbox')
  await open(page)
  return page
}

/** Was am Feld zu sehen ist: sein Name, was im leeren steht, der Knopf, Auswahlen; dann der Schlüssel des Textes und der Auftrag. */
interface Expected {
  words: [name: string, empty: string, send: string | undefined]
  choices?: string[]
  files?: true
  rests?: true
  draft: readonly [store: 'drafts' | 'orders', key: string]
  sent: Record<string, unknown>
}
const LINK = 'An laufende Session schreiben'
const START = ['Berechtigungen', 'Modell']
const start = {
  ...{ path: '/start', project: PROJECT, prompt: 'Weiter' },
  ...{ provider: 'claude', model: 'opus', effort: null, profile: 'ask-first' }
}
const prompt = { path: '/prompt', id: CHAT, sequence: 1, prompt: 'Weiter' }
const inChat = { files: true, rests: true, draft: ['drafts', CHAT] } as const

const places: Record<string, [enter: () => Promise<VueWrapper>, expected: Expected]> = {
  'Liste der Chats': [
    () => pairedPage(),
    {
      words: ['Auftrag', 'Neuer Chat', 'Senden'],
      choices: [LINK, ...START],
      ...{ files: true, rests: true, draft: ['orders', ''] },
      sent: { ...start, folder: 'main' }
    }
  ],
  'Pull Request': [
    () => pull(),
    {
      words: ['Auftrag', 'Neue Session', 'Senden'],
      choices: [LINK, ...START],
      ...{ files: true, rests: true, draft: ['orders', 'p'] },
      sent: { ...start, folder: { pull: 'p' } }
    }
  ],
  'Frage des Autopiloten': [
    () => pull('Welches Format?'),
    {
      words: ['Eigene Antwort', 'Eigene Antwort', 'Antworten'],
      choices: [LINK, ...START],
      ...{ files: true, rests: true, draft: ['orders', 'p'] },
      sent: { ...start, folder: { pull: 'p', question: 'Welches Format?' } }
    }
  ],
  'in neuem Chat fortsetzen': [
    async () => {
      const page = await chat({ continueIn: PROJECT }, 'terminal')
      await click(page, 'In neuem Chat fortsetzen')
      return page
    },
    {
      words: ['Auftrag', 'Nachricht', 'Senden'],
      choices: START,
      ...{ files: true, draft: ['orders', CHAT] },
      sent: { ...start, folder: 'main', source: { session: CHAT, parts: { ask: true, latest: true, files: false } } }
    }
  ],
  'Liste der Inbox': [
    async () => {
      if (!computer.inbox.list.projects.length) computer.inbox.addProject(PROJECT, 'minimap')
      const page = await pairedPage()
      await openTab(page, 'Inbox')
      return page
    },
    {
      words: ['Auftrag', 'Neue Unterhaltung', 'Senden'],
      choices: [LINK],
      ...{ rests: true, draft: ['drafts', 'inbox'] },
      sent: { path: '/inbox', project: PROJECT, move: { kind: 'begin', to: 'agent:reviewer', body: 'Weiter' } }
    }
  ],
  Unterhaltung: [
    () => talk(),
    {
      words: ['Nachricht', 'Nachricht', 'Senden'],
      choices: [LINK],
      ...{ rests: true, draft: ['drafts', TALK] },
      sent: { path: '/inbox', move: { kind: 'send', chat: TALK, to: 'agent:reviewer', body: 'Weiter' } }
    }
  ],
  'Frage in der Inbox': [
    () => talk({ decision: false, options: [] }),
    {
      words: ['Antworten', 'Antworten', 'Senden'],
      choices: [LINK],
      ...{ rests: true, draft: ['drafts', `${ASKED} answer`] },
      sent: { path: '/inbox', move: { kind: 'answer', chat: TALK, message: ASKED, note: 'Weiter' } }
    }
  ],
  Chat: [() => chat({ writable: true }), { ...inChat, words: ['Nachricht', 'Nachricht', 'Senden'], sent: prompt }],
  'Chat im Lauf': [
    () => chat({ status: 'running', runId: 'r', queues: true, writable: true }),
    { ...inChat, words: ['Nachricht', 'Nachricht nachreichen', 'Senden'], sent: prompt }
  ],
  'ab einer Antwort': [
    async () => {
      const page = await chat({ writable: true })
      await page.get('.message button[aria-label="Ab dieser Antwort abzweigen"]').trigger('click')
      return page
    },
    {
      ...inChat,
      words: ['Nachricht', 'Gedanke', 'Abzweigen'],
      choices: ['Am Ende weiter'],
      sent: { ...start, folder: 'branch', branches: [{ session: CHAT, turn: 't1' }] }
    }
  ],
  'Frage im Chat': [
    () => {
      const request = { requestId: 'q', actionId: 'a', runId: 'r', kind: 'question', subject: 'Wie?' }
      return chat({ status: 'needs-you', requests: [{ ...request, canApprove: false } as never] })
    },
    {
      words: ['Eigene Antwort', 'Eigene Antwort', 'Antworten'],
      choices: ['Ablehnen'],
      draft: ['drafts', `${CHAT} answer`],
      sent: {
        ...{ path: '/action', id: CHAT, sequence: 1, decision: 'reply', text: 'Weiter' },
        ...{ requestId: 'q', actionId: 'a', runId: 'r' }
      }
    }
  ],
  'freies Terminal': [
    () => chat({ terminal, writable: true }, 'terminal'),
    {
      words: ['Nachricht', 'Nachricht', 'Senden'],
      choices: ['Text einfügen'],
      draft: ['drafts', CHAT],
      sent: prompt
    }
  ],
  'beschäftigtes Terminal': [
    () => chat({ terminal }, 'terminal'),
    {
      words: ['Text einfügen', 'Text einfügen', undefined],
      choices: ['Text einfügen'],
      draft: ['drafts', CHAT],
      sent: { path: '/action', id: CHAT, sequence: 1, decision: 'type', text: 'Weiter' }
    }
  ],
  Mindmap: [
    async () => {
      computer.add({ id: 'a', title: 'A', projectId: PROJECT, nth: 1 }, { writable: true })
      computer.add({ id: 'b', title: 'B', projectId: PROJECT, nth: 2, origins: [{ session: 'a' }] }, { writable: true })
      const page = await pairedPage()
      await page.get('.master [aria-label^="Mindmap, "]').trigger('click')
      await settle()
      return page
    },
    {
      words: ['Nachricht', 'Nachricht', 'Senden'],
      choices: ['Abzweigen'],
      ...{ files: true, rests: true, draft: ['drafts', 'a'] },
      sent: { ...prompt, id: 'a' }
    }
  ],
  'verknüpfte Session': [
    async () => {
      computer.add({ id: CHAT, title: 'Feedback' }, { writable: true })
      const page = await pairedPage()
      await openTab(page, 'Einstellungen')
      await page.get('[data-slot=target-choice]').trigger('click')
      await settle()
      await page.get('dialog [data-slot=row]').trigger('click')
      await settle()
      return page
    },
    // Wer eben wählte, schreibt gleich: Das Feld hat den Fokus.
    { words: ['Nachricht', 'Nachricht', 'Senden'], files: true, draft: ['drafts', CHAT], sent: prompt }
  ]
}

it.each(Object.entries(places))('%s: zeigt und behält das Seine und schickt nur an sein Ziel', async (_name, place) => {
  const [enter, { words, choices = [], files = false, rests = false, draft, sent }] = place
  const page = await enter()
  const box = () => page.findAll('.phone-composer').at(-1)!
  const field = () => box().get('textarea')
  /** Der Weg zu einer laufenden Session nennt dahinter noch, wohin es jetzt geht. */
  const nameOf = (item: DOMWrapper<Element>) => {
    const name = item.attributes('aria-label') ?? item.text()
    return name.startsWith(LINK) ? LINK : name
  }
  if (_name === 'Liste der Inbox') expect(box().get('[data-slot=agent-recipient]').text()).toContain('Reviewer')
  expect(!box().classes('open')).toBe(rests)
  // Im Lauf steht „Senden“ erst da, wenn jemand schreibt.
  await field().trigger('focusin')
  const before = computer.sent.length
  await field().setValue('Weiter')
  await settle(GUARD_MS)
  const go = box().find('.send')
  expect([
    field().attributes('aria-label'),
    field().attributes('placeholder'),
    go.exists() ? nameOf(go) : undefined
  ]).toEqual(words)
  expect(
    box()
      .findAll('.place :is(select, button), .options :is(select, button)')
      .map((item) => nameOf(item))
  ).toEqual(choices)
  expect(box().find('input[type=file]').exists()).toBe(files)
  const [store, key] = draft
  expect(storedPlace()).toMatchObject({ drafts: [], orders: [], [store]: [[key, 'Weiter']] })
  if (go.exists()) await box().trigger('submit')
  else await box().get('.options .type').trigger('click')
  await settle()
  const orders = computer.sent.slice(before).map(({ path, body }) => {
    const { request: _, ...order } = body as Record<string, unknown>
    return { path, ...order }
  })
  expect(orders).toEqual([sent])
})

it.each(Object.entries(places))(
  '%s: kann an einen Projektagenten schreiben, ohne die Aktion der Seite auszuführen',
  async (name, place) => {
    localStorage.setItem('minimap-chat-view', 'sessions')
    computer.inbox.addProject(PROJECT, 'minimap')
    const team = computer.inbox.list.projects[0]!
    team.agentChats = true
    team.contacts!.push({ address: 'agent:mia', name: 'Mia' })
    const page = await place[0]()
    const box = () => page.findAll('.phone-composer').at(-1)!
    await box().get('[data-slot=agent-recipient]').trigger('click', { button: 0 })
    await settle()
    const items = [...document.querySelectorAll<HTMLElement>('[role=menuitemcheckbox]')]
    items.find((item) => item.textContent.includes('Mia'))!.click()
    await settle()
    const before = computer.sent.length
    await box().get('textarea').setValue('Bitte prüfen')
    await box().trigger('submit')
    await settle()
    const orders = computer.sent.slice(before)
    expect(orders).toHaveLength(1)
    expect(orders[0]).toMatchObject({
      path: '/inbox',
      body: { project: PROJECT, move: { kind: 'begin', to: 'agent:mia', body: 'Bitte prüfen' } }
    })
    expect(computer.inbox.act.mock.calls[0]?.[0].move).toMatchObject(
      name === 'Liste der Inbox' ? { kind: 'begin' } : { primary: true }
    )
  }
)
