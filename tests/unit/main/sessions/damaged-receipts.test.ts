/** Eine beschädigte Belegdatei hält keinen Auftrag mit Anhang auf und lässt keinen alten ein zweites Mal beginnen (remote-control/568). */
import { parse } from 'valibot'
import { expect, it, vi } from 'vitest'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { chatName } from '@src/main/adapters/app-data/chat-text'
import { APP_FILES } from '@src/main/ports/app-data'
import type { ChatFiles } from '@src/main/ports/chat-files'
import type { NativeEntry, NativeHistory } from '@src/main/ports/native-history'
import { checkCommand, recordPrompt } from '@src/main/sessions/native-commands'
import { runId } from '@src/shared/sessions/native-values'
import type { NativeDraft } from '@src/shared/contract/native'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryChatFiles, memoryHistory } from '@tests/fakes/native-history'
import { chat } from '../adapters/app-data/native-history.testutil'

const sessionId = chat(0, 0).conversation.snapshot.sessionId
const receipts = `${chatName(sessionId)}.receipts.json`
const draft = (commandId: string, text = 'Inhalt'): NativeDraft => ({
  sessionId,
  commandId,
  prompt: 'Lies die Notiz',
  references: [{ kind: 'attachment', name: 'notiz.txt' }],
  attachments: [{ name: 'notiz.txt', text }],
  options: { model: 'm', effort: null, profile: 'read-only' }
})
const lost = { id: sessionId, environment: '/repo', name: 'Notizen', reason: 'receipts-lost' }

function loaded(history: NativeHistory): NativeEntry {
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  return read.value[0]!
}
function asideIn(files: ChatFiles) {
  const names = files.names()
  if ('reason' in names) throw Error(names.reason)
  return names.value.filter((name) => name.endsWith('.defekt')).map((name) => files.read(name))
}
/** Ein Chat mit einem gesicherten Auftrag samt Anhang. */
function saved() {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const entry = { ...chat(0, 0), title: 'Notizen' }
  recordPrompt(entry, draft('alt'))
  const history = memoryHistory(data)
  expect(history.save(entry)).toEqual({ value: true })
  return { data, files, entry, history }
}
/** Danach steht `text` in seiner Belegdatei. */
function damaged(text: string) {
  const { data, files } = saved()
  expect(files.write(receipts, text)).toEqual({ value: true })
  return { data, files }
}

it.each([
  ['kein JSON', '{'],
  ['leer', ''],
  ['fremder Aufbau', '{"format":1,"rows":[{"commandId":"alt"}]}']
])('hebt eine beschädigte Belegdatei (%s) auf, und der nächste Auftrag mit Anhang geht wieder', (_label, text) => {
  const { data, files } = damaged(text)
  const history = memoryHistory(data)
  const entry = loaded(history)
  expect(asideIn(files)).toEqual([{ value: text }])
  recordPrompt(entry, draft('neu'))
  expect(history.save(entry)).toEqual({ value: true })

  const again = loaded(memoryHistory(data))
  expect(again.conversation.history.map(({ commandId }) => commandId)).toEqual(['alt', 'neu'])
  expect(again.commandReceipts).toEqual([expect.objectContaining({ commandId: 'neu' })])
  expect(asideIn(files)).toEqual([{ value: text }])
})

it('lässt einen Auftrag aus der Zeit davor nicht neu beginnen, sondern nennt seinen Ausgang unklar, auch nach dem nächsten Start', () => {
  const { data } = damaged('{')
  const history = memoryHistory(data)
  const entry = loaded(history)
  expect(checkCommand(entry, draft('alt'))).toEqual({ reason: 'unclear' })
  expect(checkCommand(entry, { ...draft('alt'), prompt: 'Etwas anderes' })).toEqual({ reason: 'wrong-request' })
  recordPrompt(entry, draft('neu'))
  expect(history.save(entry)).toEqual({ value: true })

  const next = loaded(memoryHistory(data))
  expect(checkCommand(next, draft('alt'))).toEqual({ reason: 'unclear' })
  // Der neue hat wieder einen Beleg: Ein anderer Inhalt ist nachweislich ein anderer Auftrag.
  expect(checkCommand(next, draft('neu', 'anderer Inhalt'))).toEqual({ reason: 'wrong-request' })
})

it('meldet es einmal, mit dem Namen des Chats, und nach dem nächsten Start nicht mehr', () => {
  const { data } = damaged('{')
  const error = vi.fn()
  const history = memoryHistory(data, { error })
  loaded(history)
  expect(history.notices()).toEqual([lost])
  expect(error.mock.calls).toEqual([['native-chats.receipts-damaged', chatName(sessionId)]])
  const next = memoryHistory(data)
  loaded(next)
  expect(next.notices()).toEqual([])
})

it('schreibt im laufenden Chat alle noch bekannten Belege neu und bestätigt damit auch den älteren Auftrag', () => {
  const { data, files, entry, history } = saved()
  files.write(receipts, '{')
  recordPrompt(entry, draft('neu'))
  expect(history.save(entry)).toEqual({ value: true })
  files.write(receipts, '[')
  recordPrompt(entry, draft('drei'))
  expect(history.save(entry)).toEqual({ value: true })

  expect(history.notices()).toEqual([lost])
  expect(asideIn(files)).toEqual([{ value: '{' }, { value: '[' }])
  const next = loaded(memoryHistory(data))
  expect(next.commandReceipts?.map(({ commandId }) => commandId)).toEqual(['alt', 'neu', 'drei'])
  expect(checkCommand(next, draft('alt', 'anderer Inhalt'))).toEqual({ reason: 'wrong-request' })
})

it('lässt die Datei einer neueren Fassung, wie sie ist, und meldet nichts', () => {
  const newer = '{"format":2,"rows":[]}'
  const { data, files } = damaged(newer)
  const history = memoryHistory(data)
  const entry = loaded(history)
  recordPrompt(entry, draft('neu'))
  expect(history.save(entry)).toEqual({ reason: 'unsupported-version' })
  expect(files.read(receipts)).toEqual({ value: newer })
  expect(asideIn(files)).toEqual([])
  expect(history.notices()).toEqual([])
})

it('legt eine gerade nicht lesbare Datei nicht beiseite; danach gelten ihre Belege wieder', () => {
  const { data, files } = saved()
  const before = files.read(receipts)
  const read: ChatFiles['read'] = (name) => (name === receipts ? { reason: 'storage' } : files.read(name))
  const locked = chatHistory(data, { ...files, read })
  const shown = loaded(locked)
  recordPrompt(shown, draft('neu'))
  expect(locked.save(shown)).toEqual({ reason: 'storage' })
  expect(files.read(receipts)).toEqual(before)
  expect(asideIn(files)).toEqual([])
  expect(locked.notices()).toEqual([])
  expect(checkCommand(loaded(memoryHistory(data)), draft('alt', 'anderer Inhalt'))).toEqual({ reason: 'wrong-request' })
})

it('lässt Anhänge auch dann wieder zu, wenn der alte gemeinsame Bestand ebenfalls beschädigt ist, und sagt es erst dann', () => {
  const { data } = damaged('{')
  data.update(APP_FILES.nativeCommandReceipts, () => ({ format: 1, sessions: 'kaputt' }))
  const first = memoryHistory(data)
  loaded(first)
  expect(first.notices()).toEqual([lost])
  // Auch nach einem Start, bevor die neue Belegdatei entstand.
  const history = memoryHistory(data)
  const entry = loaded(history)
  recordPrompt(entry, draft('neu'))
  expect(history.save(entry)).toEqual({ value: true })
  const next = loaded(memoryHistory(data))
  expect(next.commandReceipts?.map(({ commandId }) => commandId)).toEqual(['neu'])
  expect(checkCommand(next, draft('alt'))).toEqual({ reason: 'unclear' })
  expect(data.read(APP_FILES.nativeCommandReceipts)).toEqual({ ok: true, value: { format: 1, sessions: 'kaputt' } })
})

it('nimmt den Hinweis mit, wenn der Nutzer den Chat löscht', () => {
  const { data } = damaged('{')
  const history = memoryHistory(data)
  loaded(history)
  expect(history.remove([sessionId])).toEqual({ value: true })
  expect(history.notices()).toEqual([])
})

it('lässt die beschädigte Datei liegen, wenn sie sich nicht beiseitelegen lässt, und versucht es später wieder', () => {
  const { data, files } = damaged('{')
  let isShut = true
  const setAside: ChatFiles['setAside'] = (...names) => (isShut ? { reason: 'storage' } : files.setAside(...names))
  const history = chatHistory(data, { ...files, setAside })
  const entry = loaded(history)
  expect(history.notices()).toEqual([])
  expect(checkCommand(entry, draft('alt'))).toEqual({ reason: 'unclear' })
  recordPrompt(entry, draft('neu'))
  expect(history.save(entry)).toEqual({ reason: 'storage' })
  expect(files.read(receipts)).toEqual({ value: '{' })
  isShut = false
  expect(history.save(entry)).toEqual({ value: true })
  expect(asideIn(files)).toEqual([{ value: '{' }])
  expect(history.notices()).toEqual([lost])
})

it('hält einen reinen Textauftrag ohne Beleg nicht für unklar: derselbe ist bestätigt, einer mit neuem Anhang ein anderer', () => {
  const { data } = damaged('{')
  const history = memoryHistory(data)
  const entry = loaded(history)
  const { attachments: _files, ...rest } = draft('text')
  const plain = { ...rest, references: [] }
  recordPrompt(entry, plain)
  const { snapshot, history: turns } = entry.conversation
  const run = { sessionId, runId: parse(runId, 'text') }
  const config = { ...plain.options, cwd: entry.cwd }
  turns
    .at(-1)!
    .events.push({ ...run, sequence: 1, kind: 'started', config }, { ...run, sequence: 2, kind: 'completed' })
  snapshot.sequence = 2
  snapshot.lastRun = { runId: run.runId, config, result: { kind: 'completed' } }
  expect(history.save(entry)).toEqual({ value: true })
  const next = loaded(memoryHistory(data))
  expect(checkCommand(next, plain)).toEqual({ value: next.conversation })
  expect(checkCommand(next, draft('text'))).toEqual({ reason: 'wrong-request' })
  expect(checkCommand(next, draft('ganz-neu'))).toBeUndefined()
})
