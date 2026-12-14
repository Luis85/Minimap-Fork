import { it, expect, vi } from 'vitest'
import { parse } from 'valibot'
import { nativeStart } from '@src/shared/sessions/native-provider'
import { threadId } from '@src/shared/sessions/native-values'
import { open, config, bound, setup } from './test-server'
import { createNativeSessions } from '@src/main/sessions'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { fakeNativeFolders } from '@tests/fakes/native-folders'
import { claimThread } from '@src/main/adapters/codex/thread-owner'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const request = parse(nativeStart, { sessionId: open.sessionId, runId: 'one', prompt: 'Test', references: [], config })
const resume = { ...open, threadId: parse(threadId, 'thread'), sequence: 2, lastRun: null }
function pendingExit() {
  let resolve!: () => void
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { resolve, promise }
}
it('hält bei Kanalverlust bis zum bestätigten Prozessende und ignoriert alte Ereignisse', async () => {
  const { provider, connect, runtime, latest, events, emit } = setup()
  const exit = pendingExit()
  runtime.exited = exit.promise
  await provider.open(open, emit)
  await provider.start(request)
  const old = latest()
  old.end()
  const closing = provider.close(open.sessionId)
  expect(await provider.resume(resume, emit)).toEqual({ reason: 'busy' })
  expect(connect).toHaveBeenCalledOnce()
  expect(old.pipe.close).toHaveBeenCalledOnce()
  exit.resolve()
  expect(await closing).toEqual({ value: true })
  expect(await provider.resume(resume, emit)).toHaveProperty('value.phase', 'free')
  old.send('turn/completed', { ...bound, turn: { id: 'turn', status: 'completed' } })
  expect(events.map((e) => e.kind)).toEqual(['started', 'connection-lost'])
  expect(latest().sent.some((m) => m['method'] === 'turn/start')).toBe(false)
  provider.dispose()
})

it('gibt auch nach Ablauf der Wartezeit keinen zweiten Prozess frei', async () => {
  vi.useFakeTimers()
  const { provider, connect, runtime, emit, rotate } = setup()
  const exit = pendingExit()
  runtime.exited = exit.promise
  try {
    await provider.open(open, emit)
    rotate()
    const start = provider.start(request)
    await vi.advanceTimersByTimeAsync(2100)
    expect(await start).toEqual({ reason: 'connection-lost' })
    const closed = provider.close(open.sessionId)
    expect(await provider.resume(resume, emit)).toEqual({ reason: 'busy' })
    expect(connect).toHaveBeenCalledOnce()
    exit.resolve()
    expect(await closed).toEqual({ value: true })
  } finally {
    exit.resolve()
    provider.dispose()
    vi.useRealTimers()
  }
})

it('behält beim Fensterwechsel den Lauf und nach Neustart den Verlauf bis zur bestätigten Freigabe', async () => {
  const data = nativeAppData()
  const first = setup(true)
  const original = createNativeSessions(data, first.provider, fakeNativeFolders())
  const opened = await original.open(open.cwd)
  if ('reason' in opened) throw Error(opened.reason)
  const { sessionId } = opened.value.snapshot
  const found = original.find(open.cwd, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const one = vi.fn()
  const two = vi.fn()
  const handle = found.value.subscribe(one)
  await found.value.start({
    commandId: 'eins',
    sessionId,
    prompt: 'Auftrag',
    references: [],
    options: { model: config.model, profile: 'approval', effort: 'low' }
  })
  handle.dispose()
  found.value.subscribe(two)
  first.latest().send('item/agentMessage/delta', { ...bound, delta: 'Text' })
  expect(one).toHaveBeenCalledOnce()
  expect(two).toHaveBeenCalledWith(expect.objectContaining({ kind: 'text-delta', text: 'Text' }))
  expect(first.connect).toHaveBeenCalledOnce()
  original.dispose()
  const second = setup(true)
  second.runtime.claim = async () => false
  const restarted = createNativeSessions(data, second.provider, fakeNativeFolders())
  const read = restarted.find(open.cwd, sessionId)
  if ('reason' in read) throw Error(read.reason)
  expect(read.value.snapshot.phase).toBe('ended')
  expect(read.value.entry.conversation.history[0]?.prompt).toBe('Auftrag')
  expect(await read.value.resume()).toEqual({ reason: 'busy' })
  expect(second.latest().sent.some((item) => item['method'] === 'thread/resume')).toBe(false)
  first.provider.dispose()
  second.runtime.claim = async () => true
  second.runtime.thread = { status: { type: 'active' } }
  expect(await read.value.resume()).toEqual({ reason: 'unclear' })
  second.runtime.thread = { status: { type: 'idle' }, turns: [{ status: 'interrupted' }] }
  expect(await read.value.resume()).toHaveProperty('value.snapshot.phase', 'free')
  expect(second.latest().sent.some((item) => item['method'] === 'turn/start')).toBe(false)
  restarted.dispose()
  second.provider.dispose()
})

it('prüft im isolierten Profil die alte PID auch nach einem Absturz, getrennt je Thread', async () => {
  const home = await mkdtemp(join(tmpdir(), 'minimap-codex-owner-'))
  const child = spawn(process.execPath, ['-e', 'process.stdin.resume()'], { cwd: home, env: {}, windowsHide: true })
  const exited = once(child, 'close')
  const never = new Promise<void>(() => {})
  try {
    await once(child, 'spawn')
    expect(await claimThread(home, 'A', child.pid, never)).toBe(true)
    expect(await claimThread(home, 'B', process.pid, never)).toBe(true)
    const denied = pendingExit()
    expect(await claimThread(home, 'A', process.pid, denied.promise)).toBe(false)
    denied.resolve()
    child.stdin.end()
    await exited
    await vi.waitFor(async () => expect(await claimThread(home, 'A', process.pid, Promise.resolve())).toBe(true))
  } finally {
    child.stdin.end()
    await exited
    await rm(home, { recursive: true, force: true, maxRetries: 3 })
  }
})

it('wartet auch beim Zugangswechsel auf das alte Prozessende', async () => {
  const { provider, connect, runtime, latest, emit, rotate } = setup()
  const exit = pendingExit()
  runtime.exited = exit.promise
  await provider.open(open, emit)
  const old = latest()
  rotate()
  const start = provider.start(request)
  await vi.waitFor(() => expect(old.pipe.close).toHaveBeenCalledOnce())
  expect(connect).toHaveBeenCalledOnce()
  exit.resolve()
  expect(await start).toEqual({ value: true })
  expect(connect).toHaveBeenCalledTimes(2)
  provider.dispose()
})

it.each([
  { status: { type: 'active' } },
  { status: { type: 'notLoaded' } },
  { status: undefined },
  { turns: [{ status: 'inProgress' }] },
  { turns: [{ status: 'unbekannt' }] }
])('blockiert bei ungesichertem Zustand des Anbieters (%j)', async (thread) => {
  const { provider, runtime, latest, emit } = setup()
  runtime.thread = thread
  expect(await provider.resume(resume, emit)).toEqual({ reason: 'unclear' })
  expect(latest().sent.some((m) => m['method'] === 'turn/start')).toBe(false)
  provider.dispose()
})
