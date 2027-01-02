/** Verweise im Chat (remote-control/275): antippbar und lesbar ist nur, was der Chat nennt und es im Projekt gibt. */
import { expect, it, vi } from 'vitest'
import { chatReferences } from '@src/main/device-sessions/chat-references'
import { projectReferences } from '@src/main/device-sessions/references'
import { absolutePath } from '@src/shared/brands'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { ChatLink } from '@src/shared/sessions/chat-links'
import { fakeClock } from '@tests/fakes/clock'
import { shared } from './computer'

const root = absolutePath('/shop')
const tree = absolutePath('/shop-tree')
const project = { path: root, name: 'shop' }
const repository = 'https://github.com/kim/shop'

function computer(said: string, answer = '') {
  const clock = fakeClock(1_000)
  const pull = { id: 'p12', number: 12, project: 'shop' }
  /** Je Ordner und Bereich die Tickets. */
  const tickets = new Map([
    [`${root} shop`, ['07-kasse.md', '08-lager.md']],
    [`${tree} shop`, ['07-kasse.md']],
    [`${absolutePath('/fremd')} fremd`, ['01-geheim.md']]
  ])
  const files = {
    list: vi.fn(async (folder: string, entry: string) => {
      const names = tickets.get(`${folder} ${entry.split('/')[1]}`)
      return names ? names.map((name) => ({ name, kind: 'file' })) : { reason: 'missing' }
    }),
    readText: vi.fn(async (folder: string) => ({ text: `# 07: Kasse\n\nInhalt aus ${folder}`, version: 'v' }))
  }
  const state = {
    links: [] as ChatLink[],
    read: async (): Promise<ChatLink[] | undefined> => state.links,
    origin: repository as string | undefined,
    pulls: async (): Promise<Map<string, object>> => new Map([['p12', pull]])
  }
  const repositoryOf = vi.fn(async () => state.origin)
  const parts = {
    ...{ files, now: clock.now },
    pullsIn: () => state.pulls(),
    repositoryOf
  } as unknown as Parameters<typeof projectReferences>[0]
  const turn = { commandId: 'a', prompt: said, events: [{ kind: 'text-delta', sequence: 1, text: answer }] }
  const item = {
    snapshot: { sessionId: 's0' },
    entry: { environment: root, cwd: tree, conversation: { history: [turn] } }
  } as unknown as Parameters<ReturnType<typeof chatReferences>['ticket']>[0]
  const chat = chatReferences({
    references: projectReferences(parts),
    links: { of: () => state.read() },
    sessions: { find: () => ({ reason: 'missing' }) },
    sources: {
      files,
      promptText: catalogueTexts('de'),
      links: { places: { ticketSessions: async (_root: string, id: string) => (id === 'shop/07' ? ['s1'] : []) } }
    }
  } as unknown as Parameters<typeof chatReferences>[0])
  const entries = [
    { kind: 'message' as const, role: 'user' as const, text: said },
    { kind: 'message' as const, role: 'assistant' as const, text: answer }
  ]
  /** Wie das Handy: Es liest noch einmal, sobald der Bereich bekannt ist. */
  const linksNow = async () => {
    const open = async () => (await chat.linked({ from: 0, entries }, item, project)).links
    await open()
    await new Promise((settled) => setImmediate(settled))
    return open()
  }
  const read = (id: string) => chat.ticket(item, project, { kind: 'ticket', id })
  return { chat, item, entries, linksNow, read, state, files, tickets, clock, pull, repositoryOf }
}
const feature = (id: string): ChatLink => ({ kind: 'feature', id, by: 'human' })
const kasse = { kind: 'ticket', ticket: 'shop/07' }

it('fragt das eigene Repository nicht bei jedem Öffnen, ohne Antwort aber gleich wieder', async () => {
  const { linksNow, repositoryOf, state, clock } = computer('siehe #12')
  state.origin = undefined
  await linksNow()
  const unanswered = repositoryOf.mock.calls.length
  state.origin = 'acme/shop'
  await linksNow()
  expect(repositoryOf.mock.calls.length).toBeGreaterThan(unanswered)
  const asked = repositoryOf.mock.calls.length
  for (let open = 0; open < 5; open++) {
    clock.advance(60_000)
    await linksNow()
  }
  expect(repositoryOf).toHaveBeenCalledTimes(asked)
  clock.advance(6 * 60_000)
  await linksNow()
  expect(repositoryOf).toHaveBeenCalledTimes(asked + 1)
})

it('macht in eigenen Nachrichten und Antworten antippbar, was es im Projekt gibt', async () => {
  const { linksNow, pull } = computer(
    'Was ist mit shop/7 und #99?',
    `Siehe #12 und ${repository}/pull/12, nicht shop/9.`
  )
  const row = { kind: 'pull', pull }
  expect(await linksNow()).toEqual({ 'shop/7': kasse, '#12': row, [`${repository}/pull/12`]: row })
})

it('lässt Nummern und Adressen fremder Projekte Text', async () => {
  const other = 'https://github.com/kim/anderes/pull/12'
  const { linksNow, state } = computer(`fremd/1, ${other} und ${repository}/pull/12`)
  state.origin = undefined
  expect(await linksNow()).toBeUndefined()
  state.origin = repository.replace('kim', 'Kim')
  expect(Object.keys((await linksNow()) ?? {})).toEqual([`${repository}/pull/12`])
})

it('nimmt „Ticket 7“ nur, wenn der Bereich des Chats eindeutig ist', async () => {
  const { linksNow, read, state } = computer('Ticket 7 bitte')
  expect(await linksNow()).toBeUndefined()
  expect(await read('shop/07')).toBeUndefined()
  state.links = [feature('shop'), feature('lager')]
  expect(await linksNow()).toBeUndefined()
  state.links = [feature('shop'), { kind: 'ticket', id: 'shop/08', by: 'agent' }]
  expect(await linksNow()).toEqual({ 'Ticket 7': kasse })
  expect(await read('shop/07')).toMatchObject({ read: { title: '07: Kasse' } })
})

it('liest ein genanntes Ticket, zuerst aus dem Ordner des Chats, mit seinen Sessions', async () => {
  const { read, tickets } = computer('shop/7')
  expect(await read('shop/07')).toEqual({
    read: { title: '07: Kasse', text: `Inhalt aus ${tree}` },
    sessions: ['s1']
  })
  tickets.delete(`${tree} shop`)
  expect(await read('shop/07')).toMatchObject({ read: { text: `Inhalt aus ${root}` } })
})

it('liest nichts, was der Chat nicht nennt, und keinen Pfad', async () => {
  const { read, files } = computer('shop/7, siehe #12')
  for (const id of ['shop/08', 'fremd/1', '../shop/7', 'shop/7/x', '#12', '7', ''])
    expect(await read(id)).toBeUndefined()
  expect(files.readText).not.toHaveBeenCalled()
})

it('fragt den Ordner nicht bei jedem Zeichen einer wachsenden Antwort, findet Neues aber bald', async () => {
  const { linksNow, files, tickets, clock } = computer('shop/7 und shop/9')
  await linksNow()
  const asked = files.list.mock.calls.length
  await linksNow()
  expect(files.list).toHaveBeenCalledTimes(asked)
  tickets.set(`${root} shop`, ['07-kasse.md', '09-neu.md'])
  clock.advance(5_000)
  expect(Object.keys((await linksNow()) ?? {})).toEqual(['shop/7', 'shop/9'])
})

it('sucht nichts, wenn der Verlauf keinen Verweis enthält', async () => {
  const { linksNow, files } = computer('Guten Morgen', 'Hallo')
  expect(await linksNow()).toBeUndefined()
  expect(files.list).not.toHaveBeenCalled()
})

it('geht den ganzen Weg zum Handy, nur solange das Projekt offen ist', async () => {
  const files = {
    list: async (_root: string, entry: string) =>
      entry === '.scratch/shop/issues' ? [{ name: '07-kasse.md', kind: 'file' }] : { reason: 'missing' },
    readText: async () => ({ text: '# 07: Kasse\n\nInhalt', version: 'v' })
  }
  const { chat, open, windows } = await shared({ mode: 'complete', sources: { files: files as never } })
  await (await open('Was ist mit shop/7 und shop/9?')).start()
  const [row] = await chat.list()
  const id = row!.id
  expect((await chat.read(id))?.history?.links).toEqual({ 'shop/7': kasse })
  const ask = () => chat.abouts.linked(id, { kind: 'ticket', id: 'shop/07' })
  expect(await ask()).toEqual({ title: '07: Kasse', text: 'Inhalt', sessions: [id] })
  expect(await chat.abouts.linked(id, { kind: 'ticket', id: 'shop/09' })).toBeUndefined()
  windows.splice(0)
  await chat.list()
  expect(await ask()).toBeUndefined()
  expect((await chat.read(id))?.history?.links).toBeUndefined()
})

it('öffnet den Verlauf, während das Board noch liest, und meldet sich danach', async () => {
  const { chat, item, entries, state } = computer('Ticket 7 bitte')
  let answer: (links: ChatLink[] | undefined) => void = () => {}
  state.read = () => new Promise((resolve) => (answer = resolve))
  const changed = vi.fn()
  const listening = chat.onChanged(changed)
  const history = { from: 0, entries }
  expect((await chat.linked(history, item, project)).links).toBeUndefined()
  answer([feature('shop')])
  await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce())
  expect((await chat.linked(history, item, project)).links).toEqual({ 'Ticket 7': kasse })
  // Dieselbe Antwort meldet nichts, eine gescheiterte vergisst nichts.
  answer(undefined)
  await new Promise((settled) => setImmediate(settled))
  expect((await chat.linked(history, item, project)).links).toEqual({ 'Ticket 7': kasse })
  expect(changed).toHaveBeenCalledOnce()
  listening.dispose()
})

it('öffnet den Verlauf, während die Liste der Pull Requests noch liest, und meldet sich danach', async () => {
  const { chat, item, entries, state, pull } = computer('Siehe #12 und shop/7')
  const answers: ((rows: Map<string, object>) => void)[] = []
  state.pulls = () => new Promise((resolve) => answers.push(resolve))
  const changed = vi.fn()
  chat.onChanged(changed)
  const open = async () => (await chat.linked({ from: 0, entries }, item, project)).links
  expect(await open()).toEqual({ 'shop/7': kasse })
  // Wer währenddessen öffnet, fragt nicht noch einmal.
  await open()
  expect(answers).toHaveLength(1)
  answers[0]!(new Map([['p12', { ...pull, quietMs: 1 }]]))
  await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce())
  expect(await open()).toMatchObject({ '#12': { kind: 'pull', pull } })
  // Nur älter geworden: Das liest niemand noch einmal.
  answers[1]!(new Map([['p12', { ...pull, quietMs: 2 }]]))
  await new Promise((settled) => setImmediate(settled))
  expect(changed).toHaveBeenCalledOnce()
  await open()
  answers[2]!(new Map([['p12', { ...pull, title: 'Neu', quietMs: 3 }]]))
  await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(2))
})

it('öffnet den Verlauf auch, wenn die Pull Requests nicht zu lesen sind', async () => {
  const { chat, item, entries, state } = computer('Siehe #12 und shop/7')
  state.pulls = () => Promise.reject(Error('weg'))
  const { links } = await chat.linked({ from: 0, entries }, item, project)
  expect(links).toEqual({ 'shop/7': kasse })
  await new Promise((settled) => setImmediate(settled))
})
