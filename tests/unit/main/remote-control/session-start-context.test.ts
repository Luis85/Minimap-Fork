/** Eine beschädigte Datei der Arbeitsstände darf einen reinen Textstart vom Handy nicht verschlucken. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import { workContextClient } from '@src/main/ports/work-context-store'
import { chainGates, createWorkContexts } from '@src/main/work-contexts'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import { said } from '@tests/fakes/session-history'
import { profileFolder } from '@tests/support/profile-folder'
import { computer, inTerminal, root, shared, startable } from './computer'
import { running } from './waiting-chat'

async function brokenContexts() {
  const name = 'work-contexts.sqlite'
  const broken = 'Das ist keine SQLite-Datenbank.'
  const profile = profileFolder({ [name]: broken })
  const execute = workContextDatabase(profile.file(name))
  const store = workContextClient(async (request) => execute(structuredClone(request)))
  onTestFinished(async () => {
    await store.close()
  })
  const contexts = createWorkContexts(store, {
    kind: async () => undefined,
    readText: async () => undefined,
    realPath: async (path) => path,
    directoryId: async (path) => 'id:' + path
  })
  expect(await contexts.projectId(root)).toStrictEqual({ reason: 'corrupt' })
  const context = chainGates([contexts.gate, contexts.sourceGate])
  return { context, store, unchanged: () => expect(profile.text(name)).toBe(broken) }
}

it('behält den am Handy mit reinem Text begonnenen Chat trotz beschädigter Arbeitsstände', async () => {
  const { context, store, unchanged } = await brokenContexts()
  const { chat, provider, sessions } = await shared({ mode: 'complete', context })
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const uses = vi.spyOn(store, 'commandUses')
  const project = (await chat.starts.projects())[0]!.id
  const order = {
    request: crypto.randomUUID(),
    project,
    provider: 'fake',
    model: 'm',
    effort: null,
    profile: 'read-only',
    folder: 'main',
    prompt: 'Prüfe den Export'
  } as const

  expect(await chat.starts.start({ ...order, request: crypto.randomUUID() }, () => false)).toEqual({ reason: 'right' })
  expect(start).not.toHaveBeenCalled()
  expect(uses).not.toHaveBeenCalled()

  const started = await chat.starts.start(order, () => true)
  expect(uses).toHaveBeenCalledWith(expect.any(String), order.request)
  unchanged()
  expect(started).toMatchObject({ row: { kind: 'native', title: order.prompt } })
  if ('reason' in started) throw new Error(started.reason)
  expect((await chat.list()).map(({ id }) => id)).toEqual([started.row.id])
  expect(sessions.overview.list(root).sessions).toHaveLength(1)
  expect(start).toHaveBeenCalledOnce()
  const entries = sessions.relations(root)
  if ('reason' in entries) throw new Error(entries.reason)
  expect(entries.value[0]?.conversation.history[0]).toMatchObject({
    commandId: order.request,
    prompt: order.prompt,
    contextOmitted: true
  })
  const view = await chat.read(started.row.id)
  expect(view?.history?.entries[0]).toMatchObject({
    kind: 'message',
    role: 'user',
    text: order.prompt,
    contextOmitted: true
  })
  expect(start.mock.calls[0]![0]).toMatchObject({
    prompt: order.prompt + '\n\n' + catalogueTexts('de')('main.frame'),
    references: []
  })
  expect(start.mock.calls[0]![0].contents).toBeUndefined()
})

it('kennzeichnet auch im freien Handychat nur den Auftrag, der ohne Arbeitsstände hinausging', async () => {
  const { context, unchanged } = await brokenContexts()
  const { open, chat, provider } = await shared({ mode: 'complete', context })
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  await (await open('Am Rechner')).start()
  const { id } = (await chat.list())[0]!
  const before = await chat.read(id)
  expect(before?.history?.entries[0]).toMatchObject({ role: 'user', text: 'Am Rechner' })
  expect(before?.history?.entries[0]).not.toHaveProperty('contextOmitted')
  expect(await chat.send(id, 'Am Handy', before!.sequence)).toEqual({ value: true })
  expect(start).toHaveBeenCalledTimes(2)
  expect(start.mock.calls[1]![0]).toMatchObject({ prompt: 'Am Handy', references: [] })
  expect(start.mock.calls[1]![0].contents).toBeUndefined()
  const entries = (await chat.read(id))!.history!.entries
  expect(entries.filter((row) => row.kind === 'message' && row.contextOmitted)).toMatchObject([
    { role: 'user', text: 'Am Handy' }
  ])
  unchanged()
})

it('zeigt den Hinweis erst nach dem Warten und schickt den Auftrag des abgemeldeten Geräts nicht', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const { context, store, unchanged } = await brokenContexts()
  const { send, read, report, prompts, settle, start, another, stock } = await running({}, { context })
  const other = await another()
  const uses = vi.spyOn(store, 'commandUses')
  expect(await send('Entzogen', undefined, undefined, other)).toEqual({ value: true })
  expect(await send('Warten')).toEqual({ value: true })
  const before = await read()
  expect(before.waiting?.messages).toMatchObject([{ text: 'Entzogen' }, { text: 'Warten' }])
  expect(JSON.stringify(before)).not.toContain('contextOmitted')
  expect(uses).not.toHaveBeenCalled()
  await stock.devices.revoke(stock.devices.list().at(-1)!.id)
  report({ kind: 'completed' })
  await settle()
  expect(prompts().slice(1)).toEqual(['Warten'])
  expect(start.mock.calls[1]![0].references).toEqual([])
  expect(start.mock.calls[1]![0].contents).toBeUndefined()
  expect(uses).toHaveBeenCalledTimes(2)
  const entries = (await read()).history!.entries
  expect(entries.filter((row) => row.kind === 'message' && row.contextOmitted)).toMatchObject([
    { role: 'user', text: 'Warten' }
  ])
  unchanged()
})

it('behält beim Fortsetzen die ausdrücklich gewählten Auszüge trotz unlesbarer Arbeitsstände', async () => {
  const { context, unchanged } = await brokenContexts()
  const { chat, provider, rows, transcripts } = await computer({ context })
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  rows.push(inTerminal('a', { location: 'terminal', status: 'running' }))
  transcripts.set('a', [
    { kind: 'message', role: 'user', text: 'Zeig die Tabelle an' },
    { kind: 'tool', name: 'Edit', subagent: false, target: '/other/src/tabelle.ts' },
    ...said('Der Filter fehlt noch')
  ])
  const { id } = (await chat.list()).find((row) => row.kind === 'terminal')!
  const source = await chat.read(id)
  const order = {
    request: crypto.randomUUID(),
    project: source!.continueIn!,
    provider: 'fake',
    model: 'm',
    effort: null,
    profile: 'ask-first',
    folder: 'main',
    prompt: 'Bau den Filter',
    source: { session: id, parts: { ask: true, latest: true, files: false } }
  } as const
  const started = await chat.starts.start(order, () => true)
  if ('reason' in started) throw new Error(started.reason)
  expect(start).toHaveBeenCalledOnce()
  const message = start.mock.calls[0]![0]
  expect(message.prompt).toMatch(/^Bau den Filter\n[^]*> Zeig die Tabelle an\n[^]*> Der Filter fehlt noch/)
  expect(message.prompt).not.toContain('tabelle.ts')
  expect(message.references).toEqual([])
  expect(message.contents).toBeUndefined()
  const view = await chat.read(started.row.id)
  expect(view?.history?.entries[0]).toMatchObject({ role: 'user', text: order.prompt, contextOmitted: true })
  expect(JSON.stringify([started, view])).not.toMatch(/Zeig die Tabelle|Filter fehlt|tabelle\.ts/)
  unchanged()
})
