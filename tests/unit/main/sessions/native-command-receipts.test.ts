/** Startbelege dürfen weder das strenge Chatformat ändern noch einen anderen Auftrag bestätigen. */
import { parse } from 'valibot'
import { expect, it, vi } from 'vitest'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { STAND } from '@src/main/adapters/app-data/chat-stand'
import { chatName, endName, wholeName } from '@src/main/adapters/app-data/chat-text'
import type { ChatFiles } from '@src/main/ports/chat-files'
import type { NativeEntry, NativeHistory } from '@src/main/ports/native-history'
import { commandDigest } from '@src/main/sessions/native-command-receipts'
import { checkCommand, recordPrompt } from '@src/main/sessions/native-commands'
import { absolutePath } from '@src/shared/brands'
import type { NativeDraft } from '@src/shared/contract/native'
import { runId } from '@src/shared/sessions/native-values'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { nativeEntry } from '@tests/fakes/native-entry'
import { memoryChatFiles, memoryHistory } from '@tests/fakes/native-history'
import { sid } from '@tests/fakes/session-id'
import { older } from '../adapters/app-data/native-history.testutil'

const sessionId = sid('b26ed63f-8ae6-4daa-9320-9e234eacb754')
const name = chatName(sessionId)
const receiptName = (id: string) => `${chatName(id)}.receipts.json`
const receipts = receiptName(sessionId)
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
  completeRound(entry, input)
  return entry
}

function completeRound(entry: NativeEntry, input: NativeDraft) {
  const { snapshot, history } = entry.conversation
  recordPrompt(entry, input)
  const run = { sessionId, runId: parse(runId, input.commandId) }
  const config = { ...input.options, cwd: entry.cwd }
  history
    .at(-1)!
    .events.push(
      { ...run, sequence: snapshot.sequence + 1, kind: 'started', config },
      { ...run, sequence: snapshot.sequence + 2, kind: 'completed' }
    )
  snapshot.lastRun = { runId: run.runId, config, result: { kind: 'completed' } }
  snapshot.sequence += 2
}

function loaded(history: NativeHistory) {
  const read = history.load()
  if ('reason' in read) throw new Error(read.reason)
  expect(read.value).toHaveLength(1)
  return read.value[0]!
}

function readJson(files: ChatFiles, file: string): unknown {
  const read = files.read(file)
  if ('reason' in read || read.value === undefined) throw new Error(file)
  return JSON.parse(read.value)
}

it('bestätigt nach Neustart denselben Anhang über die eigene Datei und hält den Chat für ältere Fassungen lesbar', () => {
  const data = nativeAppData()
  const entry = chat(draft)
  const { commandReceipts, ...legacy } = entry
  expect(commandReceipts).toHaveLength(1)
  expect(memoryHistory(data).save(entry)).toEqual({ value: true })
  const files = memoryChatFiles(data)
  expect(readJson(files, wholeName(name))).toStrictEqual({
    format: 1,
    id: sessionId,
    environment: legacy.environment,
    name: draft.prompt,
    through: 1,
    entry: legacy
  })
  expect(readJson(files, receipts)).toStrictEqual({ format: 1, rows: commandReceipts })
  const restored = loaded(memoryHistory(data))
  expect(restored.commandReceipts).toEqual(commandReceipts)
  expect(checkCommand(restored, draft)).toEqual({ value: restored.conversation })
  const changed = { ...draft, attachments: [{ name: 'notiz.txt', text: 'anderer Inhalt' }] }
  expect(checkCommand(restored, changed)).toEqual({ reason: 'wrong-request' })
})

it.each([
  ['abweichender Beleg zuerst', true],
  ['ursprünglicher Beleg zuerst', false]
] as const)('lehnt widersprüchliche Belege derselben Runde ab (%s)', (_label, changedFirst) => {
  const data = nativeAppData()
  const entry = chat(draft)
  expect(memoryHistory(data).save(entry)).toEqual({ value: true })
  const row = entry.commandReceipts![0]!
  const changed = { ...draft, attachments: [{ name: 'notiz.txt', text: 'anderer Inhalt' }] }
  const conflict = { ...row, digest: commandDigest(changed) }
  const rows = changedFirst ? [conflict, row] : [row, conflict]
  const text = JSON.stringify({ format: 1, rows })
  const files = memoryChatFiles(data)
  expect(files.write(receipts, text)).toEqual({ value: true })

  expect
    .soft(memoryHistory(data).save(entry))
    .toHaveProperty('reason', expect.stringMatching(/^(wrong-request|corrupt)$/))
  const restored = loaded(memoryHistory(data))
  expect.soft(restored.conversation).toEqual(entry.conversation)
  expect.soft(checkCommand(restored, changed)).toEqual({ reason: 'wrong-request' })
  expect.soft(checkCommand(restored, draft)).toEqual({ reason: 'wrong-request' })
  expect.soft(files.read(receipts)).toEqual({ value: text })
})

it('sperrt im laufenden Chat nur die widersprüchliche Runde und bestätigt nach der Reparatur wieder ihre Eingabe', () => {
  const data = nativeAppData()
  const history = memoryHistory(data)
  const files = memoryChatFiles(data)
  const entry = chat(draft)
  const intact = { ...draft, commandId: 'zwei' }
  completeRound(entry, intact)
  expect(history.save(entry)).toEqual({ value: true })
  const original = files.read(receipts)
  if ('reason' in original || original.value === undefined) throw new Error(receipts)
  const first = { ...entry.commandReceipts![0]! }
  const second = { ...entry.commandReceipts![1]! }
  const changed = { ...draft, attachments: [{ name: 'notiz.txt', text: 'anderer Inhalt' }] }
  const conflict = { ...first, digest: commandDigest(changed) }
  const conflicting = JSON.stringify({ format: 1, rows: [first, conflict, second] })
  expect(files.write(receipts, conflicting)).toEqual({ value: true })

  expect(history.save(entry)).toEqual({ reason: 'wrong-request' })
  expect.soft(checkCommand(entry, draft)).toEqual({ reason: 'wrong-request' })
  expect.soft(checkCommand(entry, changed)).toEqual({ reason: 'wrong-request' })
  expect.soft(checkCommand(entry, intact)).toEqual({ value: entry.conversation })
  expect(files.read(receipts)).toEqual({ value: conflicting })

  expect(files.write(receipts, original.value)).toEqual({ value: true })
  expect(history.save(entry)).toEqual({ value: true })
  expect.soft(checkCommand(entry, draft)).toEqual({ value: entry.conversation })
  expect.soft(checkCommand(entry, changed)).toEqual({ reason: 'wrong-request' })
  expect.soft(checkCommand(entry, intact)).toEqual({ value: entry.conversation })

  const next = { ...draft, commandId: 'drei' }
  completeRound(entry, next)
  expect(history.save(entry)).toEqual({ value: true })
  const submittedAt = entry.conversation.history.at(-1)!.submittedAt
  expect(readJson(files, receipts)).toStrictEqual({
    format: 1,
    rows: [first, second, { commandId: next.commandId, submittedAt, digest: commandDigest(next) }]
  })
  expect(readJson(files, wholeName(name))).not.toHaveProperty('entry.commandReceipts')
  const restored = loaded(memoryHistory(data))
  expect(checkCommand(restored, next)).toEqual({ value: restored.conversation })
})

function conflictingTextReceipts() {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const append = vi.fn(files.append)
  const history = chatHistory(data, { ...files, append })
  const entry = chat(plain)
  completeRound(entry, draft)
  expect(history.save(entry)).toEqual({ value: true })
  entry.title = 'Bisheriger Titel'
  expect(history.save(entry)).toEqual({ value: true })
  expect(checkCommand(entry, plain)).toEqual({ value: entry.conversation })

  const original = files.read(receipts)
  if ('reason' in original || original.value === undefined) throw new Error(receipts)
  const { commandId, submittedAt } = entry.conversation.history[0]!
  const first = { commandId, submittedAt, digest: commandDigest(plain) }
  const conflict = { ...first, digest: commandDigest({ ...plain, prompt: 'Lies die andere Notiz' }) }
  const rows = [first, conflict, entry.commandReceipts![0]!]
  expect(files.write(receipts, JSON.stringify({ format: 1, rows }))).toEqual({ value: true })
  return { data, files, append, history, entry, original: original.value }
}

it('sperrt bei widersprüchlichen Belegen die Textrunde ohne eigenen Beleg und bestätigt die intakte Runde', () => {
  const { history, entry } = conflictingTextReceipts()
  expect(history.save(entry)).toEqual({ reason: 'wrong-request' })
  expect.soft(checkCommand(entry, plain)).toEqual({ reason: 'wrong-request' })
  expect(checkCommand(entry, draft)).toEqual({ value: entry.conversation })
})

it('bestätigt nach Reparatur der Belegdatei die Textrunde erst nach erfolgreicher Journalsicherung wieder', () => {
  const { data, files, append, history, entry, original } = conflictingTextReceipts()
  expect(history.save(entry)).toEqual({ reason: 'wrong-request' })
  expect(files.write(receipts, original)).toEqual({ value: true })
  entry.title = 'Neuer Titel'
  append.mockReturnValueOnce({ reason: 'storage' })
  expect(history.save(entry)).toEqual({ reason: 'storage' })
  expect.soft(checkCommand(entry, plain)).toEqual({ reason: 'wrong-request' })

  expect(history.save(entry)).toEqual({ value: true })
  expect(checkCommand(entry, plain)).toEqual({ value: entry.conversation })
  const restored = loaded(memoryHistory(data))
  expect(restored.title).toBe(entry.title)
  expect(checkCommand(restored, plain)).toEqual({ value: restored.conversation })
  expect(checkCommand(restored, draft)).toEqual({ value: restored.conversation })
})

it('bestätigt denselben Auftrag auch bei zwei identischen Belegen', () => {
  const data = nativeAppData()
  const entry = chat(draft)
  expect(memoryHistory(data).save(entry)).toEqual({ value: true })
  const row = entry.commandReceipts![0]!
  const files = memoryChatFiles(data)
  expect(files.write(receipts, JSON.stringify({ format: 1, rows: [row, row] }))).toEqual({ value: true })

  const history = memoryHistory(data)
  const restored = loaded(history)
  expect(checkCommand(restored, draft)).toEqual({ value: restored.conversation })
  expect(history.save(entry)).toEqual({ value: true })
  const reloaded = loaded(memoryHistory(data))
  expect(checkCommand(reloaded, draft)).toEqual({ value: reloaded.conversation })
})

it.each([
  ['eine andere Session', sid('79a5631a-6038-42fb-846d-f6fe69c885af'), {}],
  ['eine andere Auftragskennung', sessionId, { commandId: 'anderer' }],
  ['einen anderen Zeitpunkt', sessionId, { submittedAt: 0 }]
] as const)('verwirft den Beleg für %s', (_label, key, change) => {
  const data = nativeAppData()
  const entry = chat(draft)
  const row = { ...entry.commandReceipts![0]!, ...change }
  expect(memoryHistory(data).save(entry)).toEqual({ value: true })
  const files = memoryChatFiles(data)
  if (key !== sessionId) expect(files.remove(receipts)).toEqual({ value: true })
  expect(files.write(receiptName(key), JSON.stringify({ format: 1, rows: [row] }))).toEqual({ value: true })
  const restored = loaded(memoryHistory(data))
  expect(restored.commandReceipts).toBeUndefined()
  expect(checkCommand(restored, draft)).toEqual({ reason: 'wrong-request' })
})

function oldChat() {
  const data = nativeAppData()
  const { commandReceipts: _missing, ...entry } = chat(draft)
  older(data, [entry])
  return { data, entry, files: memoryChatFiles(data) }
}

it('liest den alten Chat ohne Belegdatei, bestätigt einen Anhang aber nicht allein anhand seines Namens', () => {
  const { data, entry } = oldChat()
  const history = memoryHistory(data)
  const restored = loaded(history)
  expect(restored).toEqual(entry)
  expect(checkCommand(restored, draft)).toEqual({ reason: 'wrong-request' })
  expect(history.save(restored)).toEqual({ value: true })
  expect(memoryChatFiles(data).read(receipts)).toEqual({ value: undefined })
})

const newer = JSON.stringify({ format: 2, rows: [] })
it.each([
  ['nicht lesbar', { reason: 'storage' }, 'storage'],
  ['neuere App', { reason: 'unsupported-version' }, 'unsupported-version'],
  ['neueres Format', { value: newer }, 'unsupported-version']
] as const)('Belegdatei %s – erhält den Chat und schützt die Datei vor Überschreiben', (_label, result, reason) => {
  const { data, files, entry } = oldChat()
  expect(loaded(memoryHistory(data))).toEqual(entry)
  const text = 'value' in result ? result.value : JSON.stringify({ format: 1, rows: [] })
  expect(files.write(receipts, text)).toEqual({ value: true })
  const read: ChatFiles['read'] = (file) => (file === receipts && 'reason' in result ? result : files.read(file))
  const write = vi.fn(files.write)
  const history = chatHistory(data, { ...files, read, write })
  const restored = loaded(history)
  expect(restored).toEqual({ ...entry, receiptsMissing: true })
  expect(checkCommand(restored, draft)).toEqual({ reason: 'unclear' })
  const renamed = { ...restored, title: 'Neuer Titel' }
  expect(history.save(renamed)).toEqual({ value: true })
  expect(history.save(chat(draft))).toEqual({ reason })
  expect(write.mock.calls.map(([file]) => file)).not.toContain(receipts)
  expect(files.read(receipts)).toEqual({ value: text })
  // Ohne die Sperre liest der nächste Start sie wieder; nur die neuere Fassung bleibt unverständlich.
  const { receiptsMissing: _missing, ...readable } = renamed
  expect(loaded(memoryHistory(data))).toEqual(text === newer ? renamed : readable)
})

it('schützt ein neueres Belegformat auch beim direkten Sichern ohne vorheriges Laden', () => {
  const { data, files, entry } = oldChat()
  expect(loaded(memoryHistory(data))).toEqual(entry)
  expect(files.write(receipts, newer)).toEqual({ value: true })
  expect(memoryHistory(data).save(chat(draft))).toEqual({ reason: 'unsupported-version' })
  expect(files.read(receipts)).toEqual({ value: newer })
  expect(loaded(memoryHistory(data))).toEqual({ ...entry, receiptsMissing: true })
})

it.each(['mit', 'ohne'])('schreibt für reine Textaufträge %s vorheriges Laden keine Belegdatei', (mode) => {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const write = vi.fn(files.write)
  const history = chatHistory(data, { ...files, write })
  if (mode === 'mit') expect(history.load()).toEqual({ value: [] })
  const entry = chat(plain)
  expect(history.save(entry)).toEqual({ value: true })
  expect(history.save({ ...entry, title: 'Text' })).toEqual({ value: true })
  expect(write.mock.calls.map(([file]) => file)).not.toContain(receipts)
  expect(files.read(receipts)).toEqual({ value: undefined })
  const restored = loaded(memoryHistory(data))
  expect(checkCommand(restored, plain)).toEqual({ value: restored.conversation })
})

function failingWrite(data: ReturnType<typeof nativeAppData>, failed: string) {
  const files = memoryChatFiles(data)
  return chatHistory(data, {
    ...files,
    write: (file, text) => (file === failed ? { reason: 'storage' } : files.write(file, text))
  })
}

it('verwirft nach Abbruch zwischen Beleg und Journal nur den verwaisten Beleg und korrigiert die Datei', () => {
  const data = nativeAppData()
  const original = chat(draft)
  expect(memoryHistory(data).save(original)).toEqual({ value: true })
  const files = memoryChatFiles(data)
  const before = files.read(receipts)
  const broken = failingWrite(data, endName(name, 1))
  const next = loaded(broken)
  recordPrompt(next, { ...draft, commandId: 'zwei' })
  expect(broken.save(next)).toEqual({ reason: 'storage' })
  expect(readJson(files, receipts)).toEqual({ format: 1, rows: next.commandReceipts })
  const restarted = memoryHistory(data)
  const restored = loaded(restarted)
  expect(restored).toEqual(original)
  expect(restarted.save(restored)).toEqual({ value: true })
  expect(files.read(receipts)).toEqual(before)
})

it('bei Schreibfehler am Beleg bleibt das Journal unverändert und der nächste Versuch kann gelingen', () => {
  const data = nativeAppData()
  const original = chat(plain)
  expect(memoryHistory(data).save(original)).toEqual({ value: true })
  const broken = failingWrite(data, receipts)
  const next = loaded(broken)
  recordPrompt(next, draft)
  expect(broken.save(next)).toEqual({ reason: 'storage' })
  expect(loaded(memoryHistory(data))).toEqual(original)
  expect(memoryHistory(data).save(next)).toEqual({ value: true })
  expect(loaded(memoryHistory(data))).toEqual(next)
})

const swept = () => new Promise<void>((resolve) => setImmediate(resolve))

it('behält nach gescheitertem Löschen des letzten Chats den Auftrag und seinen Beleg', async () => {
  const data = nativeAppData()
  const original = chat(draft)
  expect(memoryHistory(data).save(original)).toEqual({ value: true })
  const broken = failingWrite(data, STAND)
  broken.clearRest(async () => [])
  expect(loaded(broken)).toEqual(original)
  expect(broken.remove([sessionId])).toEqual({ reason: 'storage' })
  await swept()

  const restored = loaded(memoryHistory(data))
  expect(restored).toEqual(original)
  expect(checkCommand(restored, draft)).toEqual({ value: restored.conversation })
})

it('entfernt mit dem letzten Chat auch dessen Datei und Belege', async () => {
  const data = nativeAppData()
  const history = memoryHistory(data)
  history.clearRest(async () => [])
  expect(history.save(chat(draft))).toEqual({ value: true })
  const files = memoryChatFiles(data)
  expect(readJson(files, receipts)).toHaveProperty('rows.length', 1)
  expect(history.remove([sessionId])).toEqual({ value: true })
  await swept()
  expect(memoryHistory(data).load()).toEqual({ value: [] })
  // Die Löschmarke bleibt, damit der Chat nicht aus einem älteren Bestand wiederkehrt.
  const stand = readJson(files, STAND)
  expect(stand).toHaveProperty('seen', {})
  expect(stand).toMatchObject({ gone: [sessionId], leaving: [] })
  expect(files.read(wholeName(name))).toEqual({ value: undefined })
  expect(files.read(receipts)).toEqual({ value: undefined })
})
