/** Einen Chat wecken, sobald sich eine Datei ändert (remote-control/124): einmal, nach dem Lauf, nie durch sich selbst. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { QUIET_MS } from '@src/main/device-sessions/wakes'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { deviceToken, directDevice } from '../adapters/remote-control/paired-device'
import { route, root, shared, startable } from './computer'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const file = 'plan/reihenfolge.md'
const text = 'Lies den Plan.'

/** Ein Chat, dessen erster Auftrag läuft und der bei Änderungen an `file` geweckt wird. */
async function woken() {
  const disk = { content: 'eins', reads: true }
  const watcher = fakeFileWatcher()
  const wakes = jsonChatWakes(memoryAppData().appData)
  const provider = fakeNativeProvider('wait')
  provider.capabilities = async () => ({ value: startable })
  const start = vi.spyOn(provider, 'start')
  const files = {
    list: async () => ({ reason: 'missing' as const }),
    readText: async (_root: unknown, entry: string) =>
      entry.replaceAll('\\', '/') === file ? { text: disk.content } : { reason: 'missing' as const }
  }
  const parts = await shared({ provider, sources: { watcher, wakes, files: files as never } })
  const opened = await parts.open()
  await opened.start()
  const { sessions, shares, host, stock } = parts
  const token = await deviceToken(stock)
  const found = sessions.find(root, opened.sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  const chat = () => host.mock.lastCall![0].withToken(token)
  const id = (await chat().list())[0]!.id
  const settle = (ms = QUIET_MS + 1_000) => vi.advanceTimersByTimeAsync(ms)
  const set = (on?: { file: string; text: string }) =>
    chat().act({ id, sequence: 0, decision: 'wake', ...(on && { on }) }, () => true)
  const report = (fields: object) => {
    const state = item.snapshot
    if (state.phase !== 'active') throw Error('kein Lauf')
    provider.report(state.sessionId, { runId: state.runId, ...fields })
  }
  const tool = (part: object) =>
    report({ kind: 'tool', tool: { actionId: 't', action: 'file', target: file, provenance: 'provider', ...part } })
  const write = (content: string) => {
    disk.content = content
    watcher.at(root + '/plan')?.touch('reihenfolge.md')
  }
  const finish = async () => {
    report({ kind: 'completed' })
    await settle()
  }
  const send = async (prompt: string) => chat().send(id, prompt, (await chat().read(id))!.sequence, () => true)
  const prompts = () => start.mock.calls.slice(1).map(([{ prompt }]) => prompt)
  expect(await set({ file, text })).toEqual({ value: true })
  return {
    ...parts,
    disk,
    wakes,
    start,
    item,
    chat,
    id,
    settle,
    set,
    report,
    tool,
    write,
    finish,
    send,
    prompts,
    shares
  }
}

it('schickt nach mehreren Änderungen kurz nacheinander einmal den festen Text, nie den Inhalt', async () => {
  const { finish, write, settle, prompts, start } = await woken()
  await finish()
  expect(prompts()).toEqual([])
  write('zwei')
  await settle(500)
  write('GEHEIM')
  await settle()
  expect(prompts()).toEqual([text])
  expect(JSON.stringify(start.mock.calls)).not.toContain('GEHEIM')
  await finish()
  expect(prompts()).toEqual([text])
})

it('wartet auf das Ende des laufenden Auftrags', async () => {
  const { write, settle, finish, prompts } = await woken()
  write('zwei')
  await settle()
  expect(prompts()).toEqual([])
  await finish()
  expect(prompts()).toEqual([text])
})

it('weckt nicht wegen einer eigenen Änderung, wohl aber wegen einer fremden im selben Lauf', async () => {
  const { write, tool, settle, finish, prompts } = await woken()
  tool({ status: 'running' })
  write('selbst')
  tool({ status: 'completed' })
  await settle()
  tool({ actionId: 'b', action: 'command', target: `echo x >> ${file}`, status: 'running' })
  write('selbst per Befehl')
  await settle()
  tool({ actionId: 'b', action: 'command', target: `echo x >> ${file}`, status: 'completed' })
  await finish()
  expect(prompts()).toEqual([])
  const again = await woken()
  again.tool({ actionId: 'c', action: 'command', target: 'npm test', status: 'running' })
  again.write('fremd')
  await again.settle()
  await again.finish()
  expect(again.prompts()).toEqual([text])
})

it('hält nach fünf Weckungen an, sagt es und beginnt nach einer Nachricht des Menschen neu', async () => {
  const { write, settle, finish, prompts, chat, id, send } = await woken()
  await finish()
  for (let n = 0; n < 7; n++) {
    write(`Stand ${n}`)
    await settle()
    if (prompts().length === n + 1) await finish()
  }
  expect(prompts()).toHaveLength(5)
  expect((await chat().read(id))?.wake).toEqual({ file, text, halted: 'limit' })
  expect(await send('Weiter')).toEqual({ value: true })
  expect((await chat().read(id))?.wake).toEqual({ file, text })
  await finish()
  expect(prompts().slice(5)).toEqual(['Weiter', text])
})

it('weckt nach einem Abbruch erst wieder, wenn ein Auftrag fertig wurde', async () => {
  const { write, settle, report, prompts, chat, id } = await woken()
  report({ kind: 'interrupted' })
  write('zwei')
  await settle()
  expect(prompts()).toEqual([])
  expect((await chat().read(id))?.wake).toMatchObject({ halted: 'run' })
})

it('behält Rechte und Modell des Chats', async () => {
  const { finish, write, settle, start } = await woken()
  await finish()
  write('zwei')
  await settle()
  const [first, wake] = start.mock.calls.map(([{ config }]) => config)
  expect(first).toMatchObject({ model: 'm', profile: 'read-only' })
  expect(wake).toEqual(first)
})

it('holt nach, was sich ohne Freigabe änderte, und schickt nichts doppelt', async () => {
  const { finish, write, settle, prompts, shares, disk } = await woken()
  await finish()
  await shares.change({ enabled: false })
  write('ungesehen')
  disk.content = 'während des Neustarts'
  await settle()
  expect(prompts()).toEqual([])
  await shares.change({ enabled: true })
  await settle()
  expect(prompts()).toEqual([text])
  await finish()
  await shares.change({ enabled: false })
  await shares.change({ enabled: true })
  await settle()
  expect(prompts()).toEqual([text])
})

it('erkennt nach einem Absturz am Verlauf, ob die letzte Weckung ankam', async () => {
  const { finish, settle, prompts, shares, wakes, item, disk } = await woken()
  await finish()
  const session = item.snapshot.sessionId
  const now = wakes.of(session)!
  const arrived = item.entry.conversation.history[0]!.commandId
  await shares.change({ enabled: false })
  disk.content = 'neu'
  wakes.save(session, { file: { ...now.file!, sent: { id: arrived, content: now.file!.seen } } })
  await shares.change({ enabled: true })
  expect(wakes.of(session)).toEqual(now)
  await settle()
  expect(prompts()).toEqual([text])
})

it('nimmt nur eine Textdatei des Projekts und lässt sich ausschalten', async () => {
  const { set, finish, write, settle, prompts, chat, id } = await woken()
  for (const wrong of ['fehlt.md', '../plan/reihenfolge.md', '/etc/passwd'])
    expect(await set({ file: wrong, text })).toEqual({ reason: 'no-file' })
  expect((await chat().read(id))?.wake).toEqual({ file, text })
  expect(await set()).toEqual({ value: true })
  await finish()
  write('zwei')
  await settle()
  expect(prompts()).toEqual([])
  expect((await chat().read(id))?.wake).toBeUndefined()
})

it('verlangt am Rechner das Recht für Freigaben', async () => {
  vi.useRealTimers()
  const { host, stock, id } = await woken()
  const phone = await route(await directDevice(host.mock.lastCall![0], stock))
  const order = { id, sequence: 0, decision: 'wake', on: { file, text } }
  expect(await phone.post('/action', order)).toBe(204)
  expect(await phone.post('/action', { ...order, on: { file, text, inhalt: 'x' } })).toBe(400)
})
