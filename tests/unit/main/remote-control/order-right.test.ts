/**
 * Ein Auftrag löst nie mehr aus, als sein Absender selbst freigeben dürfte (remote-control/368): In einem Chat, der etwas
 * ohne Rückfrage tut, beauftragt ein Gerät ohne das Recht für Freigaben nichts, auf keinem Weg.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonChatWakes } from '@src/main/adapters/app-data/chat-wakes'
import { QUIET_MS } from '@src/main/device-sessions/wakes'
import type { RemoteSources } from '@src/main/device-sessions/sources'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { root } from './computer'
import { running, texts } from './waiting-chat'

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }))
afterEach(() => void vi.useRealTimers())

const again = 15_000

/** Ein laufender Auftrag, zwei Geräte und die Rechte des ersten. */
async function chat(sources: Partial<RemoteSources> = {}) {
  const run = await running(sources, { profile: 'approval' })
  const [first] = run.stock.devices.list()
  const control = async (on: boolean) => {
    expect(await run.stock.devices.setRights(first!.id, { control: on })).not.toHaveProperty('reason')
  }
  const finish = async () => {
    run.report({ kind: 'completed' })
    await run.settle()
  }
  return { ...run, control, finish }
}

describe('ohne das Recht für Freigaben', () => {
  it('nimmt ein Chat mit „Alles erlauben“ keinen Folgeauftrag an und sagt es', async () => {
    const { item, control, finish, send, read, prompts } = await chat()
    await finish()
    item.allowAll(true)
    await control(false)
    expect(await send('Weiter')).toEqual({ reason: 'forbidden' })
    expect(await read()).toMatchObject({ writable: false, unasked: true })
    expect(prompts()).toHaveLength(1)
  })

  it('geht auch keine Nachricht in den laufenden Auftrag', async () => {
    const { item, provider, control, send, read } = await chat()
    provider.steer = vi.fn(async () => ({ value: true as const }))
    item.allowAll(true)
    await control(false)
    expect(await send('Weiter')).toEqual({ reason: 'forbidden' })
    expect((await read()).queues).toBeUndefined()
    expect(provider.steer).not.toHaveBeenCalled()
  })

  it('gilt dasselbe für eine einzelne gemerkte Erlaubnis, nach dem Zurücknehmen geht es wieder', async () => {
    const { chat: phone, id, item, report, control, finish, send, read, prompts } = await chat()
    const request = { requestId: 'r', actionId: 'r', kind: 'tool', tool: 'suche', subject: 'Suche' }
    report({ kind: 'requested', request })
    const { sequence, runId } = await read()
    const answer = { id, sequence, runId: runId!, requestId: 'r', actionId: 'r', decision: 'approve-session' as const }
    expect(await phone.act(answer, () => true)).toEqual({ value: true })
    report({ kind: 'resolved', requestId: 'r', actionId: 'r', decision: 'approve' })
    await finish()
    await control(false)
    expect(item.grants()).toHaveLength(1)
    expect(await send('Weiter')).toEqual({ reason: 'forbidden' })
    item.allowAll(false)
    expect(await send('Weiter')).toEqual({ value: true })
    expect(prompts().slice(1)).toEqual(['Weiter'])
  })

  it('bleibt ein Chat, der jede Aktion einzeln fragt, beschreibbar', async () => {
    const { control, finish, send } = await chat()
    await finish()
    await control(false)
    expect(await send('Weiter')).toEqual({ value: true })
  })
})

describe('eine wartende Nachricht', () => {
  it('wartet sichtbar weiter, wenn das Recht inzwischen fehlt, und geht, sobald es wieder da ist', async () => {
    const { item, control, finish, send, read, prompts, act } = await chat()
    item.allowAll(true)
    expect(await send('Eins')).toEqual({ value: true })
    await control(false)
    await finish()
    const { waiting } = await read()
    expect(waiting).toMatchObject({ paused: true, why: 'right' })
    expect(texts({ waiting })).toEqual(['Eins'])
    expect(await act('go-on')).toEqual({ reason: 'forbidden' })
    await vi.advanceTimersByTimeAsync(3 * again)
    expect(prompts()).toHaveLength(1)
    expect(texts(await read())).toEqual(['Eins'])

    await control(true)
    await vi.advanceTimersByTimeAsync(2 * again)
    expect(prompts().slice(1)).toEqual(['Eins'])
    expect((await read()).waiting).toBeUndefined()
  })

  it('behält unter mehreren desselben Geräts die Reihenfolge', async () => {
    const { item, control, finish, send, read, prompts } = await chat()
    item.allowAll(true)
    await send('Eins')
    await send('Zwei')
    await control(false)
    await finish()
    expect(texts(await read())).toEqual(['Eins', 'Zwei'])
    await vi.advanceTimersByTimeAsync(3 * again)
    await control(true)
    await vi.advanceTimersByTimeAsync(2 * again)
    await finish()
    expect(prompts().slice(1)).toEqual(['Eins', 'Zwei'])
  })

  it('entsteht nicht aus einem Auftrag, bei dem offen ist, ob er ankam', async () => {
    const { item, provider, control, finish, send } = await chat()
    await finish()
    item.allowAll(true)
    vi.spyOn(provider, 'start').mockImplementation(async () => {
      await control(false)
      return { reason: 'connection-lost' }
    })
    // Eingereiht hieße: angenommen.
    expect(await send('Weiter')).toHaveProperty('reason')
  })

  it('hält die eines anderen Geräts nicht auf', async () => {
    const { item, control, finish, send, read, prompts, another } = await chat()
    item.allowAll(true)
    const other = await another()
    await send('Entzogen')
    await send('Erlaubt', undefined, undefined, other)
    await control(false)
    await finish()
    expect(prompts().slice(1)).toEqual(['Erlaubt'])
    expect(texts(await read())).toEqual(['Entzogen'])
    await finish()
    expect(prompts()).toHaveLength(2)
    expect((await read()).waiting).toMatchObject({ why: 'right' })
  })
})

describe('eine Weckung', () => {
  const file = 'plan.md'
  async function woken() {
    const disk = { content: 'eins' }
    const watcher = fakeFileWatcher()
    const wakes = jsonChatWakes(memoryAppData().appData)
    const files = {
      list: async () => ({ reason: 'missing' as const }),
      readText: async (_root: unknown, entry: string) =>
        entry === file ? { text: disk.content } : { reason: 'missing' as const }
    }
    const run = await chat({ watcher, wakes, files: files as never })
    const set = { id: run.id, sequence: 0, decision: 'wake' as const, on: { file, text: 'Lies.' } }
    expect(await run.chat.act(set, () => true)).toEqual({ value: true })
    await run.finish()
    const write = async (content: string) => {
      disk.content = content
      watcher.at(root)?.touch(file)
      await vi.advanceTimersByTimeAsync(QUIET_MS + 1_000)
    }
    return { ...run, wakes, write }
  }

  it('merkt sich das Gerät und hält sichtbar an, wenn ihm das Recht fehlt', async () => {
    const { item, wakes, control, write, read, prompts, stock } = await woken()
    expect(wakes.of(item.snapshot.sessionId)?.file?.by).toBe(stock.devices.list()[0]!.id)
    item.allowAll(true)
    await control(false)
    await write('zwei')
    expect(prompts()).toHaveLength(1)
    expect((await read()).wake).toMatchObject({ halted: 'right' })
    item.allowAll(false)
    await vi.advanceTimersByTimeAsync(QUIET_MS + 1_000)
    expect(prompts().slice(1)).toEqual(['Lies.'])
  })

  it('geht von selbst ab, sobald das Recht wieder da ist', async () => {
    const { item, control, write, prompts } = await woken()
    item.allowAll(true)
    await control(false)
    await write('zwei')
    expect(prompts()).toHaveLength(1)
    await control(true)
    await vi.advanceTimersByTimeAsync(QUIET_MS + 1_000)
    expect(prompts().slice(1)).toEqual(['Lies.'])
  })

  it('gilt weiter, wenn sie am Rechner entstand', async () => {
    const { item, wakes, control, write, prompts } = await woken()
    const { sessionId } = item.snapshot
    const kept = wakes.of(sessionId)!
    wakes.save(sessionId, { ...kept, file: { ...kept.file!, by: undefined } })
    item.allowAll(true)
    await control(false)
    await write('zwei')
    expect(prompts().slice(1)).toEqual(['Lies.'])
  })
})
