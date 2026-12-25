/** Der Hauptchat eines Projekts vom Handy (remote-control/29): einer je Projekt, geht weiter, anderes zweigt aus ihm ab. */
import { expect, it, vi } from 'vitest'
import { ideaTask } from '@src/shared/prompts/idea'
import { catalogueTexts } from '@src/shared/prompts/text-of'
import type { RemoteStart } from '@src/shared/remote'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { openMainChat } from '@src/main/sessions'
import { root, shared, startable } from './computer'

async function share() {
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const parts = await shared({ provider })
  const { starts } = parts.chat
  const project = starts.projects()[0]!.id
  const order: RemoteStart = {
    request: crypto.randomUUID(),
    project,
    provider: 'fake',
    model: 'm',
    effort: null,
    profile: 'ask-first',
    folder: 'chat',
    prompt: 'Was ist offen?'
  }
  const begin = async (part: Partial<RemoteStart> = {}) => {
    const started = await starts.start({ ...order, request: crypto.randomUUID(), ...part }, () => true)
    if ('reason' in started) throw new Error(started.reason)
    return started.row
  }
  const sessionId = () => {
    const list = parts.sessions.list(root)
    return 'value' in list ? list.value[0]!.sessionId : undefined!
  }
  /** Der Agent antwortet, und der Lauf endet. */
  const answered = (text: string) => {
    const { runId } = start.mock.calls.at(-1)![0]
    provider.report(sessionId(), { kind: 'text-delta', runId, text })
    provider.report(sessionId(), { kind: 'completed', runId })
  }
  return { ...parts, provider, start, starts, project, order, begin, answered, sessionId }
}

it('beginnt im Arbeitsordner, heißt nach dem Agenten und zeigt nur die Worte des Nutzers', async () => {
  const { begin, chat, project, start } = await share()
  const row = await begin()
  expect(row).toMatchObject({ title: 'Minimap', main: project, status: 'running' })
  expect(start.mock.calls[0]![0].config.cwd).toBe(root)
  expect(start.mock.calls[0]![0].prompt).toMatch(/^Was ist offen\?\n\nSo ist dieses Gespräch gemeint/)
  expect((await chat.read(row.id))?.history?.entries[0]).toMatchObject({ text: 'Was ist offen?' })
})

it('gibt es je Projekt einmal; derselbe Aufruf führt zum begonnenen', async () => {
  const { begin, order, starts } = await share()
  const first = await starts.start(order, () => true)
  expect(await starts.start(order, () => true)).toEqual(first)
  await expect(begin()).rejects.toThrow('changed')
})

it('bleibt nach seinem Ende stehen und geht mit der nächsten Nachricht weiter', async () => {
  const { answered, begin, chat, project, provider, sessionId, start } = await share()
  const { id } = await begin()
  answered('Nichts.')
  await provider.close(sessionId())
  expect((await chat.list()).find((row) => row.id === id)).toMatchObject({ main: project, status: 'free' })
  const view = await chat.read(id)
  expect(view).toMatchObject({ writable: true, restarts: true })
  expect(await chat.send(id, 'Weiter', view!.sequence)).toEqual({ value: true })
  expect(start.mock.lastCall![0].prompt).toBe('Weiter')
})

it.each([
  ['der Hauptchat', {}],
  ['ein gewöhnlicher Chat', { folder: 'main' as const }]
])('geht nach einem Abriss mit der nächsten Nachricht weiter: %s', async (_name, part) => {
  const { begin, chat, provider, sessionId, start } = await share()
  const { id } = await begin(part)
  provider.report(sessionId(), { kind: 'connection-lost' })
  const view = await chat.read(id)
  expect(view).toMatchObject({ writable: true, restarts: true, ending: { kind: 'unknown' } })
  expect((await chat.list()).find((row) => row.id === id)).toMatchObject({ status: 'free' })
  await vi.waitFor(async () => expect(await chat.send(id, 'Weiter', view!.sequence)).toEqual({ value: true }))
  expect(start.mock.lastCall![0].prompt).toBe('Weiter')
})

it('beginnt neu, sobald der alte archiviert ist', async () => {
  const { begin, sessions, sessionId } = await share()
  const first = await begin()
  const found = sessions.find(root, sessionId())
  if ('reason' in found) throw new Error(found.reason)
  found.value.entry.archived = true
  expect((await begin()).id).not.toBe(first.id)
})

it('gibt einer abgezweigten Session seine letzte Antwort mit und läuft selbst weiter', async () => {
  const { answered, begin, chat, project, start } = await share()
  const main = await begin()
  answered('Der Export fehlt.')
  const source = { session: main.id, parts: { ask: true, latest: true, files: false } }
  const row = await begin({ folder: 'main', prompt: 'Bau ihn', source })
  expect(row).toMatchObject({ from: project })
  expect(row.main).toBeUndefined()
  const { prompt } = start.mock.lastCall![0]
  expect(prompt).toMatch(/^Bau ihn/)
  expect(prompt).toMatch(/^> .*Der Export fehlt\.$/m)
  expect(prompt).toContain('> Was ist offen?')
  expect(prompt).not.toContain('So ist dieses Gespräch gemeint')
  expect((await chat.read(main.id))?.writable).toBe(true)
})

it('ist am Rechner derselbe: Wer dort beginnt, schreibt am Handy weiter', async () => {
  const { begin, chat, project, sessions, start } = await share()
  const opened = await openMainChat(sessions, root, 'fake' as never)
  expect(opened).toEqual(await openMainChat(sessions, root, 'fake' as never))
  await expect(begin()).rejects.toThrow('changed')
  const [row] = await chat.list()
  expect(row).toMatchObject({ main: project, title: 'Minimap', status: 'free' })
  const view = await chat.read(row!.id)
  expect(await chat.send(row!.id, 'Hallo', view!.sequence)).toEqual({ value: true })
  expect(start.mock.lastCall![0].prompt).toMatch(/^Hallo\n\nSo ist dieses Gespräch gemeint/)
  const kept = sessions.relations(root)
  expect('value' in kept && kept.value[0]!.conversation.history[0]!.prompt).toBe('Hallo')
})

// remote-control/60
it('beginnt nach dem Leeren neu; das alte Gespräch bleibt als gewöhnliche Session', async () => {
  const { answered, begin, chat, project, sessions, sessionId } = await share()
  const first = await begin()
  const clear = async () => chat.act({ id: first.id, sequence: 0, decision: 'clear' }, () => true)
  expect(await clear()).toEqual({ reason: 'busy' })
  answered('Nichts.')
  const old = sessionId()
  expect(await clear()).toEqual({ value: true })
  expect((await chat.list()).filter((row) => row.main !== undefined)).toEqual([])
  const kept = sessions.overview.list(root).sessions.find(({ id }) => id === old)
  expect(kept).toMatchObject({ title: 'Was ist offen?', status: 'ended' })
  expect(kept?.main).toBeUndefined()
  const second = await begin()
  expect(second).toMatchObject({ main: project })
  expect(second.id).not.toBe(first.id)
  const said = JSON.stringify((await chat.read(second.id))?.history?.entries)
  expect(said).not.toContain('Nichts.')
})

it('leert nur den Hauptchat', async () => {
  const { answered, begin, chat } = await share()
  const row = await begin({ folder: 'main' })
  answered('Fertig.')
  expect(await chat.act({ id: row.id, sequence: 0, decision: 'clear' }, () => true)).not.toEqual({ value: true })
})

it('entsteht auch bei gleichzeitigem Start an Rechner und Handy nur einmal', async () => {
  const { chat, order, sessions, starts } = await share()
  const open = () => openMainChat(sessions, root, 'fake' as never)
  const [first, second] = await Promise.all([open(), open(), starts.start(order, () => true)])
  expect(first).toEqual(second)
  expect((await chat.list()).filter((row) => row.main !== undefined)).toHaveLength(1)
  const entries = sessions.relations(root)
  expect('value' in entries && entries.value).toHaveLength(1)
})

it('trennt die Worte des Nutzers in beiden Sprachen vom Rahmen', () => {
  for (const language of ['de', 'en'] as const) {
    const texts = catalogueTexts(language)
    expect(ideaTask(`Hallo\n\n${texts('main.frame')}`, texts)).toBe('Hallo')
  }
})
