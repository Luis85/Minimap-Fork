/** Die Verweisgrenze gilt auch für den Grundkontext, den der Hauptprozess beim Senden ergänzt. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { is, pipe, string, uuid, type InferInput } from 'valibot'
import { createWorkContexts } from '@src/main/work-contexts'
import { native } from '@src/shared/contract/native'
import type { savedDraft } from '@src/shared/sessions/native-draft'
import { editedId } from '@src/shared/sessions/native-queue-ids'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { BASE_ATTACHMENT } from '@src/shared/work-contexts/base-context'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { savedChats } from '@tests/fakes/native-history'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { deferred } from '@tests/support/deferred'
import { env, files, valueOf } from '../../work-contexts/mcp-seed'
import { page } from './native-harness'
import {
  prepareReferenceChat,
  referenceApp,
  referenceGoal as targetGoal,
  referenceGreeting as greeting,
  referenceOptions as options
} from './native-reference-app'

type Draft = InferInput<typeof savedDraft>
type App = Awaited<ReturnType<typeof referenceApp>>
const base = { kind: 'attachment', name: BASE_ATTACHMENT }

async function setup(count: 48 | 49, greetingId = firstTurn.commandId) {
  const store = memoryWorkContextStore()
  const contexts = createWorkContexts(store, files)
  onTestFinished(() => contexts.dispose())
  const data = nativeAppData()
  // Auch ein unbeabsichtigter Start beim Wiederöffnen zählt.
  const starts: NativeStart[] = []
  let current = await referenceApp(data, contexts, starts)
  onTestFinished(() => current.sessions.dispose())
  const {
    draft,
    sessionId,
    target: { workContext, ...target }
  } = await prepareReferenceChat(current, contexts, count, greetingId)

  async function save(next: Draft, previous: string | null) {
    const input = { sessionId, previous, draft: next }
    expect(await current.call(native.saveDraft, input, current.window)).toEqual({ value: true })
  }
  await save(draft, null)
  function request(input: Draft, commandId: string) {
    return {
      sessionId,
      commandId,
      options,
      prompt: input.text,
      workContext,
      references: [...input.references, { kind: 'quote' as const, text: input.quote }]
    }
  }
  const send = (input: ReturnType<typeof request>) => current.call(native.start, input, current.window)
  const read = (window = current.window) => current.call(native.snapshot, sessionId, window)
  async function reopen(window?: App['window']) {
    current.sessions.dispose()
    current = await referenceApp(data, contexts, starts)
    const result = await read(window)
    expect.soft(current.history.fateOf(sessionId)).toBeUndefined()
    expect.soft(current.history.notices()).toEqual([])
    return result
  }
  return {
    data,
    store,
    get current() {
      return current
    },
    draft,
    starts,
    ...target,
    save,
    request,
    send,
    sendFromOtherWindow: (input: ReturnType<typeof request>) => current.call(native.start, input, page(2)),
    read,
    reopen,
    detach: () => contexts.detachSession(env, sessionId),
    uses: (commandId: string) => store.commandUses(sessionId, commandId)
  }
}

type Chat = Awaited<ReturnType<typeof setup>>
type Request = ReturnType<Chat['request']>

function events(text: string) {
  return [{ kind: 'started' }, { kind: 'text-delta', text }, { kind: 'completed' }]
}

const firstTurn = { commandId: 'frage', prompt: greeting, events: events('Hallo') }

async function expectNoDelivery(chat: Chat, commandId: string) {
  expect.soft(chat.starts.map((input) => input.prompt)).toEqual([greeting])
  expect.soft(await chat.uses(commandId)).toEqual({ value: [] })
  expect.soft(await chat.links()).toStrictEqual(chat.selection)
  expect.soft(await chat.grants()).toStrictEqual(chat.initialGrants)
  expect.soft(savedChats(chat.data)).not.toContain(BASE_ATTACHMENT)
}

async function expectUnsent(chat: Chat, commandId: string) {
  await expectNoDelivery(chat, commandId)
  expect.soft(await chat.read()).toMatchObject({ value: { draft: chat.draft, history: [firstTurn] } })
}

async function expectRejected(chat: Chat, commandId: string) {
  const input = chat.request(chat.draft, commandId)
  expect(input.references).toHaveLength(50)
  // Bei einem Vertragsfehler trotzdem prüfen, ob der Anbieter den Auftrag schon bekam.
  const reply = await chat.send(input).catch((error: unknown) => error)
  expect.soft(reply).toStrictEqual({ reason: 'invalid', referenceCount: 51 })
  await expectUnsent(chat, commandId)
}

async function expectSentOnce(chat: Chat, input: Request) {
  const { commandId, prompt, references, workContext, sessionId } = structuredClone(input)
  const all = [...references, base]
  expect(all).toHaveLength(50)
  const history = [firstTurn, { commandId, prompt, references: all, events: events('Geprüft') }]
  const accepted = structuredClone(await chat.send(input))
  expect(accepted).toMatchObject({ value: { history } })
  expect(chat.starts).toHaveLength(2)
  const sent = chat.starts[1]
  expect(sent).toMatchObject({ sessionId, prompt })
  expect(sent?.references).toEqual(all)
  expect(sent?.contents).toEqual([
    ...references.flatMap((ref, index) => (ref.kind === 'file' ? [{ index, text: 'Text ' + ref.entry }] : [])),
    { index: 49, text: expect.stringContaining(`\n${targetGoal.text}\n`) }
  ])
  const use = {
    session: sessionId,
    contextId: workContext.id,
    revision: workContext.revision,
    commandId,
    outcome: 'sent'
  }
  const links = structuredClone(await chat.links())
  expect(links).toMatchObject({ value: { uses: [use] } })
  const target = valueOf(links).links.find(
    (link) => link.session === sessionId && link.contextId === workContext.id && link.role === 'target'
  )
  expect(target).toBeDefined()
  expect(target).not.toHaveProperty('attached')

  expect(await chat.send(input)).toEqual(accepted)
  expect(chat.starts).toHaveLength(2)
  expect(await chat.links()).toStrictEqual(links)
  expect(await chat.reopen()).toMatchObject({ value: { history } })
  expect(await chat.links()).toStrictEqual(links)
  expect(chat.starts).toHaveLength(2)
}

it('sendet alle 50 Verweise einmal und liest beide Runden', async () => {
  const chat = await setup(48)
  await expectSentOnce(chat, chat.request(chat.draft, 'notizen'))
})

it('sendet nach Abwahl einer Datei genau einmal', async () => {
  const chat = await setup(49)
  await expectRejected(chat, 'notizen')
  const restored = valueOf(await chat.reopen())
  await expectUnsent(chat, 'notizen')
  if (!restored.draft) throw Error('Gesicherter Entwurf fehlt')
  const { draft } = restored
  const reduced = { ...draft, revision: 'r2', references: draft.references.slice(1) }
  await chat.save(reduced, draft.revision)
  expect(await chat.read()).toMatchObject({ value: { draft: reduced, history: [firstTurn] } })
  expect(chat.starts).toHaveLength(1)
  await expectSentOnce(chat, chat.request(reduced, 'auswahl-geändert'))
})

it('weist 51 Verweise auch mit neuer Kennung ab', async () => {
  const chat = await setup(49)
  await expectRejected(chat, 'notizen')
  await expectRejected(chat, 'notizen')
  await expectRejected(chat, 'neuer-versuch')
  await chat.reopen()
  await expectUnsent(chat, 'neuer-versuch')
})

it('wiederholt bei 51 Verweisen die kurz belegte Rücknahme des Grundkontexts genau einmal', async () => {
  const chat = await setup(49)
  const { sessionId, commandId, workContext } = chat.request(chat.draft, 'notizen')
  const settle = vi.spyOn(chat.store, 'settleContext').mockResolvedValueOnce({ reason: 'busy' })
  await expectRejected(chat, commandId)
  const release = [chat.projectId, workContext.id, sessionId, commandId, 'refused']
  expect(settle.mock.calls).toStrictEqual([release, release])
  await chat.reopen()
  await expectUnsent(chat, commandId)
})

type Row = Draft['items'][number]
type Change = (row: Row) => Row | undefined

async function queued(greetingId?: string) {
  const chat = await setup(49, greetingId)
  const { text, quote, references } = chat.draft
  const original = { id: 'ursprung', text, quote, references, options }
  const other = { id: 'danach', text: 'Weitere Frage', quote: '', references: [], options }
  const first = { revision: 'r2', text: '', quote: '', references: [], items: [original, other] }
  await chat.save(first, chat.draft.revision)
  const input = chat.request(chat.draft, original.id)
  return { chat, original, other, first, input }
}

function expectRecoveryId(id: string | undefined, previous: string) {
  const token = id?.split(':')[1]
  expect.soft(is(pipe(string(), uuid()), token)).toBe(true)
  expect.soft(id).toBe(`recover:${token}:${previous}`)
}

it('sichert die Pause nach einem Schreibfehler auch ohne das sendende Fenster', async () => {
  const { chat, original, other, first, input } = await queued()
  const { sessions } = chat.current
  expect(sessions.outstanding(env)).toBe(false)
  const update = vi.spyOn(chat.data, 'update').mockReturnValueOnce({ ok: false, reason: 'io' })
  const reply = await chat.sendFromOtherWindow(input)
  expect.soft(update.mock.calls[0]?.[0]).toMatch(/^native-chats\/.+\.jsonl$/)
  expect.soft(reply).toStrictEqual({ reason: 'invalid', referenceCount: 51 })

  // Spätestens beim Beenden wiederholt der Kern die gescheiterte Sicherung.
  expect.soft(sessions.outstanding(env)).toBe(true)
  const { draft, history } = valueOf(await chat.reopen())
  expect.soft(sessions.outstanding(env)).toBe(false)
  await expectNoDelivery(chat, original.id)
  expect.soft(history).toMatchObject([firstTurn])
  if (!draft) throw Error('Gesicherte Warteschlange fehlt')
  const id = draft.items[0]?.id
  expectRecoveryId(id, original.id)
  expect.soft(draft.revision).not.toBe(first.revision)
  expect(draft).toStrictEqual({ ...first, revision: draft.revision, items: [{ ...original, id }, other] })
})

it('lässt die durch eine abgeschlossene Sendung ersetzte Zeile bei 51 Verweisen unverändert', async () => {
  const commandId = `send:${crypto.randomUUID()}:ursprung`
  const { chat, original, first, input } = await queued(commandId)
  const sent = { ...firstTurn, commandId }
  expect(valueOf(await chat.read()).history).toMatchObject([sent])
  const reply = await chat.sendFromOtherWindow(input)
  expect.soft(reply).toStrictEqual({ reason: 'invalid', referenceCount: 51 })
  expect.soft(valueOf(await chat.read()).draft).toStrictEqual(first)
  const restored = valueOf(await chat.reopen())
  await expectNoDelivery(chat, original.id)
  expect.soft(restored.history).toMatchObject([sent])
  expect(restored.draft).toStrictEqual(first)
})

// Nur die Antwort wartet. Die Abfrage oder Vormerkung in SQLite ist schon abgeschlossen.
function heldReply<Args extends unknown[], T>(read: (...args: Args) => Promise<T>) {
  const entered = deferred<void>()
  const release = deferred<void>()
  async function wait(...args: Args) {
    const reply = await read(...args)
    entered.resolve()
    await release.promise
    return reply
  }
  return { entered, release, wait }
}

it('sperrt die alte Kennung auch dann, wenn die Pause während der Startprüfung in B eintritt', async () => {
  const { chat, original, other, first, input } = await queued()
  const { call, send, window: a } = chat.current
  const b = page(2)
  const { sessionId, workContext, ...message } = input
  expect(valueOf(await chat.read(b)).draft).toStrictEqual(first)
  expect(valueOf(await chat.read(a)).draft).toStrictEqual(first)

  // A sichert zwei Änderungen. B kennt weiter den ursprünglichen Auftrag mit demselben Text.
  const changed = { ...original, id: editedId(original.id), text: 'Andere Frage' }
  await chat.save({ ...first, revision: 'r3', items: [changed, other] }, first.revision)
  const commandId = editedId(changed.id)
  const saved = { ...first, revision: 'r4', items: [{ ...original, id: commandId }, other] }
  await chat.save(saved, 'r3')
  expect(valueOf(await chat.read(a)).draft).toStrictEqual(saved)
  expect(commandId).toMatch(/^edit:[^:]+:ursprung$/)

  const reservation = heldReply(chat.store.reserveContext.bind(chat.store))
  const uses = heldReply(chat.store.commandUses.bind(chat.store))
  vi.spyOn(chat.store, 'reserveContext').mockImplementationOnce(reservation.wait)
  const pendingA = chat.send({ ...input, commandId })
  try {
    await Promise.race([reservation.entered.promise, pendingA])
    expect(await chat.uses(commandId)).toMatchObject({ value: [{ contextId: workContext.id, outcome: 'pending' }] })
    send(native.unsubscribe, sessionId, a)
    expect(await chat.detach()).toStrictEqual({ value: true })
    expect(message.references).toHaveLength(50)
    vi.spyOn(chat.store, 'commandUses').mockImplementationOnce(uses.wait)
    const pendingB = call(native.start, { sessionId, ...message }, b)
    // Eine frühere Sperre kann B bereits vor der Abfrage abweisen.
    await Promise.race([uses.entered.promise, pendingB])
    reservation.release.resolve()
    expect(await pendingA).toMatchObject({ reason: 'invalid', referenceCount: 51 })
    expectRecoveryId(valueOf(await chat.read(b)).draft?.items[0]?.id, original.id)
    uses.release.resolve()
    const reply = await pendingB
    expect.soft(reply).toHaveProperty('reason', 'busy')
  } finally {
    reservation.release.resolve()
    uses.release.resolve()
  }

  const { draft, history } = valueOf(await chat.reopen(b))
  const id = draft?.items[0]?.id
  if (!id) throw Error('Gesicherte Zeile fehlt')
  expectRecoveryId(id, original.id)
  expect(draft?.items).toStrictEqual([{ ...original, id }, other])
  expect.soft(history.map((turn) => turn.commandId)).toEqual([firstTurn.commandId])
  expect.soft(chat.starts.map((start) => start.prompt)).toEqual([greeting])
  const accepted = await chat.current.call(native.start, { sessionId, ...message, commandId: id }, b)
  expect(accepted).toHaveProperty('value')
  for (const start of chat.starts.slice(1)) expect(start.references).toEqual(message.references)
  expect(chat.starts.map((start) => start.prompt)).toEqual([greeting, original.text])
})

async function refuseAfterSwitch(reorder: boolean) {
  const { chat, original, other, first, input } = await queued()
  const { call, send, window: a } = chat.current
  const { sessionId } = input
  const b = page(2)
  expect(input.references).toHaveLength(50)
  expect(valueOf(await chat.read()).draft).toStrictEqual(first)
  const saved = { ...first, revision: 'r3', text: 'Eingabe aus B', items: reorder ? [other, original] : first.items }

  const { entered, release, wait } = heldReply(chat.store.reserveContext.bind(chat.store))
  vi.spyOn(chat.store, 'reserveContext').mockImplementationOnce(wait)
  const pending = chat.send(input)
  try {
    await Promise.race([entered.promise, pending])
    expect(await chat.uses(original.id)).toMatchObject({
      value: [{ contextId: input.workContext.id, outcome: 'pending' }]
    })
    expect(await chat.read(b)).toHaveProperty('value.observing', true)
    send(native.unsubscribe, sessionId, a)
    expect(valueOf(await chat.read(b)).draft).toStrictEqual(first)
    // Die erste eigene Sicherung übernimmt die Bedienung. Die alte Kennung der Zeile bleibt gleich.
    const edit = { sessionId, previous: first.revision, draft: saved }
    expect(await call(native.saveDraft, edit, b)).toEqual({ value: true })
    const observer = valueOf(await chat.read())
    expect(observer.observing).toBe(true)
    expect(observer).not.toHaveProperty('draft')
  } finally {
    release.resolve()
  }
  expect.soft(await pending).toStrictEqual({ reason: 'invalid', referenceCount: 51 })
  return { chat, b, input, original, other, saved }
}

it('startet nach Bedienwechsel ohne Grundkontext nur die aktuelle Fassung der angehaltenen Zeile', async () => {
  const { chat, b, input, original, other } = await refuseAfterSwitch(false)
  const { workContext: _context, ...withoutBase } = input
  expect(await chat.detach()).toStrictEqual({ value: true })
  expect(withoutBase.references).toHaveLength(50)
  const send = (commandId: string) => chat.current.call(native.start, { ...withoutBase, commandId }, b)
  // B hat beim Übernehmen noch die alte Kennung gelesen. Sie darf nicht zusätzlich hinausgehen.
  expect.soft(await send(original.id)).toStrictEqual({ reason: 'busy' })
  expect.soft(chat.starts.map((start) => start.prompt)).toEqual([greeting])
  const { draft } = valueOf(await chat.read(b))
  const id = draft?.items[0]?.id
  if (!id) throw Error('Gesicherte Zeile fehlt')
  expectRecoveryId(id, original.id)
  expect(draft?.items).toEqual([{ ...original, id }, other])
  const accepted = await send(id)
  expect(accepted).toHaveProperty('value')
  expect(await send(id)).toEqual(accepted)
  expect.soft(chat.starts.map((start) => start.prompt)).toEqual([greeting, input.prompt])
  const restored = valueOf(await chat.reopen(b))
  expect(restored.history).toMatchObject([firstTurn, { commandId: id, references: withoutBase.references }])
  expect(restored.draft?.text).toBe('Eingabe aus B')
  expect(restored.draft?.items[1]).toEqual(other)
})

async function renewManualId() {
  const { chat, input, original, other } = await refuseAfterSwitch(false)
  const { draft } = valueOf(await chat.reopen())
  const retryId = draft?.items[0]?.id
  if (!draft || !retryId) throw Error('Gesicherte Zeile fehlt')
  expectRecoveryId(retryId, original.id)
  const b = page(2)
  expect(valueOf(await chat.read(b)).draft).toStrictEqual(draft)

  expect(await chat.send({ ...input, commandId: retryId })).toStrictEqual({ reason: 'invalid', referenceCount: 51 })
  await expectNoDelivery(chat, retryId)
  // Ohne Pausenbeleg vergibt A im Renderer eine neue manuelle Kennung und sichert sie.
  const id = editedId(retryId, true)
  const saved = { ...draft, revision: 'r4', items: [{ ...original, id }, other] }
  await chat.save(saved, draft.revision)
  const { workContext: _context, ...withoutBase } = input
  expect(withoutBase.references).toHaveLength(50)
  const send = (commandId: string, window = b) => chat.current.call(native.start, { ...withoutBase, commandId }, window)
  return { chat, b, retryId, id, saved, other, withoutBase, send }
}

it('sperrt nach der zweiten Ablehnung auch die alte manuelle Kennung beim Bedienwechsel', async () => {
  const { chat, b, retryId, id, saved, withoutBase, send } = await renewManualId()
  const { sessionId, prompt, references } = withoutBase
  chat.current.send(native.unsubscribe, sessionId, chat.current.window)
  expect(await chat.detach()).toStrictEqual({ value: true })

  // B kennt noch die erste manuelle Kennung und sendet ohne weitere Sicherung.
  expect.soft(await send(retryId)).toStrictEqual({ reason: 'busy' })
  expect.soft(chat.starts.map((start) => start.prompt)).toEqual([greeting])
  const restored = valueOf(await chat.reopen(b))
  expect(restored.draft).toStrictEqual(saved)
  expect.soft(restored.history).toMatchObject([firstTurn])

  const accepted = await send(id)
  const history = [firstTurn, { commandId: id, prompt, references }]
  expect.soft(accepted).toMatchObject({ value: { history } })
  expect(await send(id)).toEqual(accepted)
  expect.soft(chat.starts.map((start) => start.prompt)).toEqual([greeting, prompt])
})

it.each<[string, boolean]>([
  ['vor dem Sichern der restlichen Warteschlange', false],
  ['nach dem Sichern der restlichen Warteschlange', true]
])('sperrt nach Versand die alte manuelle Kennung beim Bedienwechsel (%s)', async (_, saveAfterSend) => {
  const { chat, b, retryId, id, saved, other, withoutBase, send } = await renewManualId()
  const { sessionId, prompt, references } = withoutBase
  expect(await chat.detach()).toStrictEqual({ value: true })
  const history = [firstTurn, { commandId: id, prompt, references, events: events('Geprüft') }]
  const accepted = structuredClone(await send(id, chat.current.window))
  expect(accepted).toMatchObject({ value: { history } })

  // A entfernt wie der Renderer die bestätigte Zeile. B klickt aus seiner früheren Ansicht.
  const remaining = saveAfterSend ? { ...saved, revision: 'r5', items: [other] } : saved
  if (saveAfterSend) await chat.save(remaining, saved.revision)
  chat.current.send(native.unsubscribe, sessionId, chat.current.window)
  expect.soft(await send(retryId)).toStrictEqual({ reason: 'busy' })
  expect.soft(await send(id)).toEqual(accepted)
  expect.soft(await chat.reopen(b)).toMatchObject({ value: { draft: remaining, history } })
  expect(chat.starts.map((start) => start.prompt)).toEqual([greeting, prompt])
})

it('pausiert nach Bedienwechsel die Zeile, ohne dem lesenden Fenster den Pausenbeleg zu geben', async () => {
  const { chat, b, original, other, saved } = await refuseAfterSwitch(true)
  const { draft } = valueOf(await chat.read(b))
  if (!draft) throw Error('Gesicherte Warteschlange fehlt')
  const id = draft.items[1]?.id
  expectRecoveryId(id, original.id)
  expect.soft(draft.revision).not.toBe(saved.revision)
  expect(draft).toStrictEqual({ ...saved, revision: draft.revision, items: [other, { ...original, id }] })
  const restored = valueOf(await chat.reopen(page(2)))
  expect(restored.draft).toStrictEqual(draft)
  expect(restored.history).toMatchObject([firstTurn])
  await expectNoDelivery(chat, original.id)
})

async function rejectQueued(change: Change) {
  const { chat, original, other, first, input } = await queued()
  const { references } = original
  // Eine Ansicht sortiert um, während die andere noch die frühere Fassung kennt.
  const current = change(original)
  const saved = {
    revision: 'r3',
    text: 'X',
    quote: 'Anderes Zitat',
    references: references.slice(0, 1),
    options: { ...options, effort: 'high' },
    items: current ? [other, current] : [other]
  }
  await chat.save(saved, first.revision)
  const reply = await chat.sendFromOtherWindow(input)
  // Nach der Ablehnung sichert kein Fenster mehr. Nur der Hauptprozess kann die Zeile geschützt haben.
  const restored = valueOf(await chat.reopen())
  await expectNoDelivery(chat, original.id)
  expect.soft(restored.history).toMatchObject([firstTurn])
  if (!restored.draft) throw Error('Gesicherte Warteschlange fehlt')
  return { reply, saved, original, other, draft: restored.draft }
}

it('pausiert bei 51 Verweisen die umsortierte Zeile vor der Antwort ans andere Fenster', async () => {
  const { reply, saved, original, other, draft } = await rejectQueued((row) => row)
  const { revision } = draft
  const id = draft.items[1]?.id
  expect.soft(revision).not.toBe(saved.revision)
  expectRecoveryId(id, original.id)
  expect.soft(reply).toStrictEqual({
    reason: 'invalid',
    referenceCount: 51,
    pause: { previous: saved.revision, revision, id }
  })
  expect(draft).toStrictEqual({ ...saved, revision, items: [other, { ...original, id }] })
})

it.each<[string, Change]>([
  ['anderes Zitat', (row) => ({ ...row, quote: 'Neu' })],
  ['anderer Text', (row) => ({ ...row, text: 'Neue Frage' })],
  ['andere Optionen', (row) => ({ ...row, options: { ...row.options, effort: 'high' } })],
  [
    'andere Dateiauswahl',
    (row) => ({ ...row, references: [...row.references.slice(1), { kind: 'file', entry: 'andere.md' }] })
  ],
  ['andere Kennung', (row) => ({ ...row, id: 'neuer-auftrag' })],
  ['entfernte Zeile', () => undefined]
])('lässt bei 51 Verweisen den neueren Entwurf unverändert (%s)', async (_, change) => {
  const { reply, draft, saved } = await rejectQueued(change)
  expect.soft(reply).toStrictEqual({ reason: 'invalid', referenceCount: 51 })
  expect(draft).toStrictEqual(saved)
})
