/** Startbelege dürfen weder das strenge Chatformat ändern noch einen anderen Auftrag bestätigen. */
import { parse } from 'valibot'
import { expect, it, vi } from 'vitest'
import { jsonNativeHistory } from '@src/main/adapters/app-data/native-history'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { NativeHistory } from '@src/main/ports/native-history'
import { checkCommand, recordPrompt } from '@src/main/sessions/native-commands'
import { absolutePath } from '@src/shared/brands'
import type { NativeDraft } from '@src/shared/contract/native'
import { runId } from '@src/shared/sessions/native-values'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { nativeEntry } from '@tests/fakes/native-entry'
import { sid } from '@tests/fakes/session-id'

const receipts = APP_FILES.nativeCommandReceipts
const sessions = APP_FILES.nativeSessions
const sessionId = sid('b26ed63f-8ae6-4daa-9320-9e234eacb754')
const plain: NativeDraft = {
  sessionId,
  commandId: 'text',
  references: [],
  prompt: 'Lies die Notiz',
  options: { model: 'm', effort: null, profile: 'read-only' }
}
const draft: NativeDraft = {
  ...plain,
  commandId: 'eins',
  references: [{ kind: 'attachment', name: 'notiz.txt' }],
  attachments: [{ name: 'notiz.txt', text: 'Inhalt des Anhangs' }]
}

function chat(input: NativeDraft) {
  const entry = nativeEntry({ sessionId, environment: absolutePath('/repo') })
  const { snapshot, history } = entry.conversation
  recordPrompt(entry, input)
  const run = { sessionId, runId: parse(runId, input.commandId) }
  const config = { ...input.options, cwd: entry.cwd }
  history[0]!.events.push({ ...run, sequence: 1, kind: 'started', config }, { ...run, sequence: 2, kind: 'completed' })
  snapshot.lastRun = { runId: run.runId, config, result: { kind: 'completed' } }
  snapshot.sequence = 2
  return entry
}

function loaded(history: NativeHistory) {
  const read = history.load()
  if ('reason' in read) throw new Error(read.reason)
  expect(read.value).toHaveLength(1)
  return read.value[0]!
}

it('bestätigt nach Neustart denselben Anhang über die eigene Datei und hält den Chat für ältere Fassungen lesbar', () => {
  const data = nativeAppData()
  const entry = chat(draft)
  const { commandReceipts, ...legacy } = entry
  expect(commandReceipts).toHaveLength(1)
  expect(jsonNativeHistory(data).replace([entry])).toEqual({ value: true })
  expect(data.read(sessions)).toStrictEqual({ ok: true, value: { format: 1, entries: [legacy] } })
  expect(data.read(receipts)).toStrictEqual({
    ok: true,
    value: { format: 1, sessions: { [sessionId]: commandReceipts } }
  })
  const restored = loaded(jsonNativeHistory(data))
  expect(restored.commandReceipts).toEqual(commandReceipts)
  expect(checkCommand(restored, draft)).toEqual({ value: restored.conversation })
  const changed = { ...draft, attachments: [{ name: 'notiz.txt', text: 'anderer Inhalt' }] }
  expect(checkCommand(restored, changed)).toEqual({ reason: 'wrong-request' })
})

it.each([
  ['eine andere Session', sid('79a5631a-6038-42fb-846d-f6fe69c885af'), {}],
  ['eine andere Auftragskennung', sessionId, { commandId: 'anderer' }],
  ['einen anderen Zeitpunkt', sessionId, { submittedAt: 0 }]
] as const)('verwirft den Beleg für %s', (_label, key, change) => {
  const data = nativeAppData()
  const entry = chat(draft)
  const row = { ...entry.commandReceipts![0]!, ...change }
  expect(jsonNativeHistory(data).replace([entry])).toEqual({ value: true })
  data.update(receipts, () => ({ format: 1, sessions: { [key]: [row] } }))
  const restored = loaded(jsonNativeHistory(data))
  expect(restored.commandReceipts).toBeUndefined()
  expect(checkCommand(restored, draft)).toEqual({ reason: 'wrong-request' })
})

function oldChat() {
  const data = nativeAppData()
  const { commandReceipts: _missing, ...entry } = chat(draft)
  data.update(sessions, () => ({ format: 1, entries: [entry] }))
  return { data, entry }
}

it('liest den alten Chat ohne Belegdatei, bestätigt einen Anhang aber nicht allein anhand seines Namens', () => {
  const { data, entry } = oldChat()
  const history = jsonNativeHistory(data)
  const restored = loaded(history)
  expect(restored).toEqual(entry)
  expect(checkCommand(restored, draft)).toEqual({ reason: 'wrong-request' })
  expect(history.replace([restored])).toEqual({ value: true })
  expect(data.read(receipts)).toEqual({ ok: true, value: undefined })
})

const newer = { format: 2, sessions: {} }
const invalid = {
  format: 1,
  sessions: { [sessionId]: [{ commandId: draft.commandId, submittedAt: 0, digest: 'kaputt' }] }
}
it.each([
  ['nicht lesbar', { ok: false, reason: 'io' }, 'storage'],
  ['kein JSON', { ok: false, reason: 'corrupt' }, 'corrupt'],
  ['neuere App', { ok: false, reason: 'unsupported-version' }, 'unsupported-version'],
  ['neueres Format', { ok: true, value: newer }, 'unsupported-version'],
  ['ungültiger Beleg', { ok: true, value: invalid }, 'corrupt']
] as const)('Belegdatei %s – erhält den Chat und schützt die Datei vor Überschreiben', (_label, result, reason) => {
  const { data, entry } = oldChat()
  const read: AppData['read'] = (file) => (file === receipts ? result : data.read(file))
  const update = vi.fn(data.update)
  const history = jsonNativeHistory({ read, update })
  const restored = loaded(history)
  expect(restored).toEqual(entry)
  expect(checkCommand(restored, draft)).toEqual({ reason: 'wrong-request' })
  const renamed = { ...restored, title: 'Neuer Titel' }
  expect(history.replace([renamed])).toEqual({ value: true })
  expect(history.replace([chat(draft)])).toEqual({ reason })
  expect(update.mock.calls.map(([file]) => file)).not.toContain(receipts)
  expect(loaded(jsonNativeHistory(data))).toEqual(renamed)
})

it('schützt ein neueres Belegformat auch beim direkten Ersetzen ohne vorheriges Laden', () => {
  const { data, entry } = oldChat()
  data.update(receipts, () => newer)
  expect(jsonNativeHistory(data).replace([chat(draft)])).toEqual({ reason: 'unsupported-version' })
  expect(data.read(receipts)).toEqual({ ok: true, value: newer })
  expect(loaded(jsonNativeHistory(data))).toEqual(entry)
})

it.each(['mit', 'ohne'])('schreibt für reine Textaufträge %s vorheriges Laden keine Belegdatei', (mode) => {
  const data = nativeAppData()
  const update = vi.fn(data.update)
  const history = jsonNativeHistory({ ...data, update })
  if (mode === 'mit') expect(history.load()).toEqual({ value: [] })
  const entry = chat(plain)
  expect(history.replace([entry])).toEqual({ value: true })
  expect(history.replace([{ ...entry, title: 'Text' }])).toEqual({ value: true })
  expect(update.mock.calls.map(([file]) => file)).not.toContain(receipts)
  const restored = loaded(jsonNativeHistory(data))
  expect(checkCommand(restored, plain)).toEqual({ value: restored.conversation })
})

function failingWrite(data: ReturnType<typeof nativeAppData>, failed: typeof receipts | typeof sessions) {
  const update: AppData['update'] = (file, change, options) =>
    file === failed ? { ok: false, reason: 'io' } : data.update(file, change, options)
  return jsonNativeHistory({ ...data, update })
}

it('verwirft nach Abbruch zwischen Beleg und Journal nur den verwaisten Beleg und korrigiert die Datei', () => {
  const data = nativeAppData()
  const original = chat(draft)
  expect(jsonNativeHistory(data).replace([original])).toEqual({ value: true })
  const before = data.read(receipts)
  const broken = failingWrite(data, sessions)
  const next = loaded(broken)
  recordPrompt(next, { ...draft, commandId: 'zwei' })
  expect(broken.replace([next])).toEqual({ reason: 'storage' })
  expect(data.read(receipts)).toEqual({
    ok: true,
    value: { format: 1, sessions: { [sessionId]: next.commandReceipts } }
  })
  const restarted = jsonNativeHistory(data)
  const restored = loaded(restarted)
  expect(restored).toEqual(original)
  expect(restarted.replace([restored])).toEqual({ value: true })
  expect(data.read(receipts)).toEqual(before)
})

it('bei Schreibfehler am Beleg bleibt das Journal unverändert und der nächste Versuch kann gelingen', () => {
  const data = nativeAppData()
  const original = chat(plain)
  expect(jsonNativeHistory(data).replace([original])).toEqual({ value: true })
  const broken = failingWrite(data, receipts)
  const next = loaded(broken)
  recordPrompt(next, draft)
  expect(broken.replace([next])).toEqual({ reason: 'storage' })
  expect(loaded(jsonNativeHistory(data))).toEqual(original)
  expect(jsonNativeHistory(data).replace([next])).toEqual({ value: true })
  expect(loaded(jsonNativeHistory(data))).toEqual(next)
})

it('behält nach gescheitertem Löschen des letzten Chats den Auftrag und seinen Beleg', () => {
  const data = nativeAppData()
  const original = chat(draft)
  expect(jsonNativeHistory(data).replace([original])).toEqual({ value: true })
  const broken = failingWrite(data, sessions)
  expect(loaded(broken)).toEqual(original)
  expect(broken.replace([])).toEqual({ reason: 'storage' })

  const restored = loaded(jsonNativeHistory(data))
  expect(restored).toEqual(original)
  expect(checkCommand(restored, draft)).toEqual({ value: restored.conversation })
})

it('entfernt mit dem letzten Chat auch die Sessionkennung und ihre Belege', () => {
  const data = nativeAppData()
  const history = jsonNativeHistory(data)
  expect(history.replace([chat(draft)])).toEqual({ value: true })
  expect(history.replace([])).toEqual({ value: true })
  expect(jsonNativeHistory(data).load()).toEqual({ value: [] })
  expect(data.read(receipts)).toEqual({ ok: true, value: { format: 1, sessions: {} } })
})
