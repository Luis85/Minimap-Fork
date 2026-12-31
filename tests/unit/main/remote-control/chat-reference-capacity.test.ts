/** Verweise nach der letzten Ergänzung beim Chatstart und bei Nachrichten vom Handy (native-agent-sessions/127). */
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import * as v from 'valibot'
import { settledAs, type ContextGate, type Settle } from '@src/main/work-contexts/sessions'
import { remoteRefused, remoteStarted, type RemoteStart } from '@src/shared/remote'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { pairedDevice } from '../adapters/remote-control/paired-device'
import { root, shared, startable } from './computer'
import { running } from './waiting-chat'

const prompt = 'Prüfe die Notizen'
const capabilities = async () => ({
  value: { ...startable, features: { ...startable.features, attachments: 'confirmed' as const } }
})

/** Das Handy selbst wählt höchstens zehn Einträge. Erst das Gate ergänzt die lange Liste für den gemeinsamen Startweg. */
function withReferences(count: 50 | 51) {
  const files = Array.from({ length: count - 2 }, (_, index) => {
    const path = `Notiz-${index}.md`
    return { kind: 'minimap-item', item: 'file', project: root, id: path, title: path, path } as const
  })
  const base = { name: BASE_ATTACHMENT, text: 'Grundkontext' }
  const references = [
    ...files,
    { kind: 'quote' as const, text: 'Hallo' },
    { kind: 'attachment' as const, name: base.name }
  ]
  const settle = vi.fn<Settle>(async () => undefined)
  const context: ContextGate = {
    async prepare(_item, input) {
      const draft = {
        ...input,
        references: [...input.references, ...references],
        attachments: [...(input.attachments ?? []), base]
      }
      return { draft, addedBase: true, allowed: async () => true, settle }
    }
  }
  function sent(input: NativeStart) {
    expect(input.references).toHaveLength(50)
    expect(input.references).toEqual(references)
    expect(input.contents).toEqual([{ index: 49, text: base.text }])
    expect(settle).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: expect.anything() }), true)
    expect(settledAs(...settle.mock.calls[0]!)).toBe('sent')
  }
  function refused() {
    expect(settle).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ reason: 'invalid' }), false)
    expect(settledAs(...settle.mock.calls[0]!)).toBe('refused')
  }
  return { context, settle, sent, refused }
}

async function ready(count: 50 | 51) {
  const gate = withReferences(count)
  const parts = await shared({ mode: 'complete', context: gate.context })
  parts.provider.capabilities = capabilities
  const start = vi.spyOn(parts.provider, 'start')
  const { chat } = parts
  const order: RemoteStart = {
    request: crypto.randomUUID(),
    project: (await chat.starts.projects())[0]!.id,
    provider: 'fake',
    model: 'm',
    effort: null,
    profile: 'read-only',
    folder: 'main',
    prompt
  }
  async function existing() {
    await (await parts.open('Begrüße mich')).start()
    const { id } = (await chat.list())[0]!
    const before = (await chat.read(id))!
    return { id, before }
  }
  return { ...parts, start, order, existing, gate }
}

describe('Neuer Chat vom Handy', () => {
  it('übergibt alle 50 Verweise einmal und vermerkt die Verwendung', async () => {
    const { chat, start, order, gate } = await ready(50)
    expect(await chat.starts.start(order, () => true)).toHaveProperty('row')
    expect(start).toHaveBeenCalledOnce()
    gate.sent(start.mock.calls[0]![0])
  })

  it('gibt bei 51 Verweisen die Vormerkung frei und hinterlässt keinen leeren Chat', async () => {
    const { chat, start, order, gate, sessions } = await ready(51)
    const result = await chat.starts.start(order, () => true)
    expect(start).not.toHaveBeenCalled()
    gate.refused()
    expect(await chat.list()).toEqual([])
    expect(sessions.overview.list(root).sessions).toEqual([])
    expect(result).toEqual({ reason: 'failed', referenceCount: 51 })
  })
})

describe('Folgeauftrag im freien Chat', () => {
  it('sendet alle 50 Verweise genau einmal', async () => {
    const { chat, existing, start, gate } = await ready(50)
    const { id, before } = await existing()
    expect(await chat.send(id, prompt, before.sequence)).toEqual({ value: true })
    expect(start).toHaveBeenCalledTimes(2)
    gate.sent(start.mock.calls[1]![0])
    expect((await chat.read(id))?.waiting).toBeUndefined()
  })

  it('lehnt 51 Verweise sofort ab und reiht den Auftrag nicht ein', async () => {
    const { chat, existing, start, gate } = await ready(51)
    const { id, before } = await existing()
    const result = await chat.send(id, prompt, before.sequence)
    expect(start).toHaveBeenCalledOnce()
    gate.refused()
    const after = await chat.read(id)
    expect(after?.history).toEqual(before.history)
    expect(after?.waiting).toBeUndefined()
    expect(result).toEqual({ reason: 'unsuited', referenceCount: 51 })
  })
})

async function queued(count: 50 | 51, profile: 'read-only' | 'approval' = 'read-only') {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const gate = withReferences(count)
  const run = await running({}, { context: gate.context, profile })
  run.provider.capabilities = capabilities
  return { ...run, gate }
}

describe('Vom Handy bereits eingereihte Nachricht', () => {
  it('sendet 50 Verweise erst nach dem vorigen Lauf und rechnet sie einmal ab', async () => {
    const { send, read, report, start, settle, gate } = await queued(50)
    expect(await send(prompt)).toEqual({ value: true })
    expect((await read()).waiting?.messages).toMatchObject([{ text: prompt }])
    expect(gate.settle).not.toHaveBeenCalled()
    report({ kind: 'completed' })
    await settle()
    expect(start).toHaveBeenCalledTimes(2)
    gate.sent(start.mock.calls[1]![0])
    expect((await read()).waiting).toBeUndefined()
  })

  it('hält bei 51 Verweisen auch über einen weiteren Lauf an und lässt die Nachricht zurücknehmen', async () => {
    const { send, read, report, start, settle, gate, act, startHere, prompts } = await queued(51)
    const request = crypto.randomUUID()
    expect(await send(prompt, undefined, request)).toEqual({ value: true })
    expect((await read()).waiting?.messages).toMatchObject([{ id: request, text: prompt }])
    expect(gate.settle).not.toHaveBeenCalled()
    report({ kind: 'completed' })
    await settle()
    expect(start).toHaveBeenCalledOnce()
    gate.refused()
    const paused = { paused: true, referenceCount: 51, messages: [{ id: request, text: prompt }] }
    expect((await read()).waiting).toMatchObject(paused)
    await vi.advanceTimersByTimeAsync(3_600_000)
    expect(await startHere('Am Rechner')).toHaveProperty('value')
    report({ kind: 'completed' })
    await settle()
    gate.refused()
    expect(prompts().slice(1)).toEqual(['Am Rechner'])
    expect((await read()).waiting).toMatchObject(paused)
    expect(await act('withdraw', request)).toEqual({ value: true })
    expect((await read()).waiting).toBeUndefined()
  })

  it('sendet auch mit 50 Verweisen nach Entzug des Gerätezugangs nichts', async () => {
    const { send, another, stock, report, settle, gate, start } = await queued(50)
    const other = await another()
    expect(await send(prompt, undefined, undefined, other)).toEqual({ value: true })
    await stock.devices.revoke(stock.devices.list().at(-1)!.id)
    report({ kind: 'completed' })
    await settle()
    expect(start).toHaveBeenCalledOnce()
    expect(gate.settle).not.toHaveBeenCalled()
  })

  it('wartet nach der Verweisablehnung auch nach „Wieder fragen“ auf „Fortsetzen“', async () => {
    const { id, send, another, stock, item, read, report, settle, gate, start, act } = await queued(51, 'approval')
    const other = await another()
    expect(await stock.devices.setRights(stock.devices.list().at(-1)!.id, { control: false })).toEqual({ ok: true })
    const prepare = vi.spyOn(gate.context, 'prepare')
    const request = crypto.randomUUID()
    expect(await send(prompt, undefined, request, other)).toEqual({ value: true })
    gate.settle.mockImplementationOnce(async () => {
      expect(item.allowAll(true)).toEqual({ value: true })
    })
    report({ kind: 'completed' })
    await settle()
    expect(gate.settle).toHaveBeenCalledExactlyOnceWith({ reason: 'invalid', referenceCount: 51 }, false)
    // Nur das sendende Gerät ohne Freigaberecht erhält den Hinweis auf „Alles erlauben“.
    expect(await other.read(id)).toMatchObject({ unasked: true, writable: false })
    expect(await act('go-on', '', other)).toEqual({ reason: 'forbidden' })
    expect(start).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(15_000)
    expect(prepare).toHaveBeenCalledOnce()
    expect(start).toHaveBeenCalledOnce()

    expect(item.allowAll(false)).toEqual({ value: true })
    const reduced = withReferences(50)
    prepare.mockImplementation(reduced.context.prepare)
    await vi.advanceTimersByTimeAsync(15_000)
    expect(start).toHaveBeenCalledOnce()
    expect(prepare).toHaveBeenCalledOnce()
    expect((await read()).waiting).toMatchObject({ paused: true, referenceCount: 51, messages: [{ text: prompt }] })

    expect(await act('go-on', '', other)).toEqual({ value: true })
    await settle()
    expect(start).toHaveBeenCalledTimes(2)
    reduced.sent(start.mock.calls[1]![0])
    expect((await read()).waiting).toBeUndefined()
  })
})

it('liefert dem gekoppelten Handy die Anzahl über HTTPS auch mit einer weiteren Datei', async () => {
  const { chat, order, existing, start, shares } = await ready(51)
  const cleanups: (() => unknown)[] = [() => shares.dispose()]
  try {
    const { call } = await pairedDevice(chat, cleanups, { control: true, start: true })
    const first = await call('/start', order)
    const end = first.status === 202 ? await call('/outcome', { request: order.request }) : first
    expect(end.status).toBe(200)
    expect(v.parse(remoteStarted, JSON.parse(end.data))).toMatchObject({ reason: 'failed', referenceCount: 51 })
    expect(start).not.toHaveBeenCalled()
    const { id, before } = await existing()
    const files = [{ name: 'Zusatz.md', text: 'Eine weitere Notiz' }]
    const reply = await call('/prompt', { id, prompt, sequence: before.sequence, files })
    expect(reply.status).toBe(409)
    expect(v.parse(remoteRefused, JSON.parse(reply.data))).toEqual({ reason: 'unsuited', referenceCount: 52 })
    expect(start).toHaveBeenCalledOnce()
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup()
  }
})
