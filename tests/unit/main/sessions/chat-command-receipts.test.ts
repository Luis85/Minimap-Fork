/** Startbelege bleiben je Chat getrennt vom Verlauf, auch nach Umzug, Löschung und Schreibfehler. */
import { expect, it, vi } from 'vitest'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { writeStand } from '@src/main/adapters/app-data/chat-stand'
import { chatName, endName, idOf, wholeName } from '@src/main/adapters/app-data/chat-text'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import type { ChatFiles } from '@src/main/ports/chat-files'
import type { NativeEntry } from '@src/main/ports/native-history'
import { chatRemains } from '@src/main/sessions/chat-remains'
import { checkCommand, recordPrompt } from '@src/main/sessions/native-commands'
import type { NativeDraft } from '@src/shared/contract/native'
import { memoryAppData } from '@tests/fakes/app-data'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryChatFiles, memoryHistory } from '@tests/fakes/native-history'
import { deferred } from '@tests/support/deferred'
import { memoryDisk } from '../adapters/app-data/chat-disk.testutil'
import { answer, chat, entriesOf, older } from '../adapters/app-data/native-history.testutil'

const nameOf = (entry: NativeEntry) => chatName(idOf(entry))
const receiptName = (entry: NativeEntry) => `${nameOf(entry)}.receipts.json`

function withReceipts(index: 0 | 1, turns: 1 | 2 = 1) {
  const entry = chat(index, turns)
  const commandReceipts = entry.conversation.history.map((turn, number) => {
    const submittedAt = 100 + number
    turn.submittedAt = submittedAt
    return {
      commandId: turn.commandId,
      submittedAt,
      digest: String(index * 2 + number + 1).repeat(64)
    }
  })
  return { ...entry, commandReceipts }
}

function olderWithReceipts(data: ReturnType<typeof nativeAppData>, { commandReceipts, ...legacy }: NativeEntry) {
  older(data, [legacy])
  data.update(APP_FILES.nativeCommandReceipts, () => ({
    format: 1,
    sessions: { [idOf(legacy)]: commandReceipts }
  }))
  return legacy
}

function attachmentDraft(entry: NativeEntry, commandId: string): NativeDraft {
  return {
    sessionId: entry.conversation.snapshot.sessionId,
    commandId,
    prompt: `Lies die Notiz für ${commandId}`,
    references: [{ kind: 'attachment', name: 'notiz.txt' }],
    attachments: [{ name: 'notiz.txt', text: 'Beispiel' }],
    options: { model: 'm', effort: null, profile: 'read-only' }
  }
}

function textIn(files: ChatFiles, name: string): string {
  const read = files.read(name)
  if ('reason' in read || read.value === undefined) throw Error(name)
  return read.value
}

it('speichert nur die Belege des jeweiligen Chats neben dem ganzen Chat und seinem Ende', () => {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const history = memoryHistory(data)
  const plain = chat(1, 1)
  const entry = withReceipts(0, 2)
  const rows = structuredClone(entry.commandReceipts)
  expect(history.load()).toEqual({ value: [] })
  expect(history.save(plain)).toEqual({ value: true })
  const update = vi.spyOn(data, 'update')
  expect(history.save(withReceipts(0))).toEqual({ value: true })
  expect(JSON.parse(textIn(files, receiptName(entry)))).toStrictEqual({ format: 1, rows: [rows[0]] })
  expect(history.save(entry)).toEqual({ value: true })
  answer(entry, 'Weitere Antwort')
  expect(history.save(entry)).toEqual({ value: true })
  expect(entriesOf(data)).toEqual([plain, entry])
  expect(update.mock.calls.some(([file]) => file.includes(nameOf(plain)))).toBe(false)
  const whole = wholeName(nameOf(entry))
  const end = endName(nameOf(entry), 1)
  const names = files.names()
  if ('reason' in names) throw Error(names.reason)
  expect(names.value.toSorted()).toEqual(
    ['stand.json', wholeName(nameOf(plain)), whole, end, receiptName(entry)].toSorted()
  )
  expect(data.read(APP_FILES.nativeCommandReceipts)).toEqual({ ok: true, value: undefined })
  expect(JSON.parse(textIn(files, receiptName(entry)))).toStrictEqual({ format: 1, rows })
  for (const name of [whole, end]) {
    const text = textIn(files, name)
    expect(text).not.toContain('commandReceipts')
    for (const { digest } of rows) expect(text).not.toContain(digest)
  }
})

it('entfernt beim Löschen nur die Belegdatei des gelöschten Chats', async () => {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const history = memoryHistory(data)
  history.clearRest(async () => [])
  history.load()
  const removed = withReceipts(0)
  const kept = withReceipts(1)
  expect(history.save(removed)).toEqual({ value: true })
  expect(history.save(kept)).toEqual({ value: true })
  const before = textIn(files, receiptName(kept))
  expect(history.remove([removed.conversation.snapshot.sessionId])).toEqual({ value: true })
  await new Promise<void>((resolve) => setImmediate(resolve))
  expect(files.read(receiptName(removed))).toEqual({ value: undefined })
  expect(textIn(files, receiptName(kept))).toBe(before)
  expect(entriesOf(data)).toEqual([kept])
})

it('zieht aus der gemeinsamen Datei nur den Beleg mit passender Kennung und Absendezeit um', () => {
  const data = nativeAppData()
  const expected = withReceipts(0)
  const { commandReceipts, ...old } = expected
  const receipt = commandReceipts[0]!
  const stale = { ...receipt, submittedAt: receipt.submittedAt + 1, digest: 'f'.repeat(64) }
  const other = { ...receipt, commandId: 'anderer-auftrag', digest: 'e'.repeat(64) }
  older(data, [old])
  data.update(APP_FILES.nativeCommandReceipts, () => ({
    format: 1,
    sessions: { [idOf(old)]: [stale, receipt, other] }
  }))
  const history = memoryHistory(data)
  expect(history.load()).toEqual({ value: [expected] })
  expect(history.notices()).toEqual([])
  const files = memoryChatFiles(data)
  expect(JSON.parse(textIn(files, receiptName(old)))).toStrictEqual({ format: 1, rows: [receipt] })
  expect(textIn(files, wholeName(nameOf(old)))).not.toContain('commandReceipts')
  expect(entriesOf(data)).toEqual([expected])
})

it('behält nach einem einmaligen Lesefehler am Altbestand beide Belege im selben Chat', () => {
  const data = nativeAppData()
  const original = chat(0, 0)
  const first = attachmentDraft(original, 'eins')
  recordPrompt(original, first)
  const legacy = olderWithReceipts(data, original)
  const readFile = data.read
  let failed = false
  vi.spyOn(data, 'read').mockImplementation((file) => {
    if (file !== APP_FILES.nativeCommandReceipts || failed) return readFile(file)
    failed = true
    return { ok: false, reason: 'io' }
  })

  const history = memoryHistory(data)
  const read = history.load()
  expect(read).toEqual({ value: [{ ...legacy, receiptsMissing: true }] })
  if ('reason' in read) throw Error(read.reason)
  const next = read.value[0]!
  expect(checkCommand(next, first)).toEqual({ reason: 'unclear' })
  const second = attachmentDraft(next, 'zwei')
  recordPrompt(next, second)
  const rows = [...original.commandReceipts!, ...next.commandReceipts!]
  expect(history.save(next)).toEqual({ value: true })

  const restored = entriesOf(data)[0]!
  expect(restored.conversation.history).toEqual(next.conversation.history)
  expect(restored.commandReceipts).toEqual(rows)
  expect(checkCommand(restored, first)).toEqual({ reason: 'unclear' })
  expect(checkCommand(restored, second)).toEqual({ reason: 'unclear' })
})

it('lässt Text bei beschädigtem Altbeleg weiterlaufen und schützt ihn vor Verdeckung durch einen neuen Beleg', () => {
  const data = nativeAppData()
  const original = withReceipts(0)
  const { commandReceipts, ...legacy } = original
  older(data, [legacy])
  const broken = {
    format: 1,
    sessions: { [idOf(original)]: [{ ...commandReceipts[0], digest: 'kaputt' }] }
  }
  data.update(APP_FILES.nativeCommandReceipts, () => broken)

  const history = memoryHistory(data)
  const read = history.load()
  expect(read).toEqual({ value: [{ ...legacy, receiptsMissing: true }] })
  if ('reason' in read) throw Error(read.reason)
  const next = read.value[0]!
  const { attachments: _attachments, ...plain } = attachmentDraft(next, 'text')
  recordPrompt(next, { ...plain, references: [] })
  expect(history.save(next)).toEqual({ value: true })
  expect(entriesOf(data)).toEqual([next])

  recordPrompt(next, attachmentDraft(next, 'mit-anhang'))
  expect(history.save(next)).toHaveProperty('reason')
  expect(memoryChatFiles(data).read(receiptName(original))).toEqual({ value: undefined })
  expect(data.read(APP_FILES.nativeCommandReceipts)).toEqual({ ok: true, value: broken })
  expect(entriesOf(data)[0]!.conversation.history.map(({ commandId }) => commandId)).toEqual(['auftrag-0', 'text'])
})

it('übernimmt nach der Weiterarbeit in einer älteren Fassung beide Belege des Chats', () => {
  const data = nativeAppData()
  const first = withReceipts(0)
  olderWithReceipts(data, first)
  expect(entriesOf(data)).toEqual([first])
  const files = memoryChatFiles(data)
  expect(JSON.parse(textIn(files, receiptName(first)))).toEqual({
    format: 1,
    rows: first.commandReceipts
  })

  const grown = withReceipts(0, 2)
  olderWithReceipts(data, grown)
  const [restored] = entriesOf(data)
  expect(restored?.conversation.history).toEqual(grown.conversation.history)
  expect(restored?.commandReceipts).toEqual(grown.commandReceipts)
})

it('behält bei einem Schreibfehler am Beleg den bisherigen Verlauf samt Beleg', () => {
  const data = nativeAppData()
  const files = memoryChatFiles(data)
  const before = withReceipts(0)
  const next = withReceipts(0, 2)
  const fail = vi.fn(() => ({ reason: 'storage' }) as const)
  let isFull = false
  const history = chatHistory(data, {
    ...files,
    write(name, text) {
      if (isFull && name === receiptName(next)) return fail()
      return files.write(name, text)
    }
  })
  history.load()
  expect(history.save(before)).toEqual({ value: true })
  isFull = true
  expect(history.save(next)).toEqual({ reason: 'storage' })
  expect(fail).toHaveBeenCalled()
  expect(entriesOf(data)).toEqual([before])
})

it.each([false, true])(
  'behält beim Erneuern den Entwurf nach abgelehnter Änderung (mit Beleg: %s)',
  async (hasReceipt) => {
    const data = nativeAppData()
    const disk = memoryDisk()
    const resume = deferred<void>()
    const writeLater = vi.fn(disk.port.writeLater).mockImplementationOnce(async (...args) => {
      await resume.promise
      return disk.port.writeLater(...args)
    })
    const append = vi.fn(disk.port.append)
    const history = chatHistory(data, { ...disk.port, append, writeLater }, undefined, { longEnd: 1024 })
    const first = chat(0, 1)
    const waiting = hasReceipt ? withReceipts(1) : chat(1, 1)
    const draft = { revision: 'r1', text: 'Gesichert', quote: '', items: [], references: [] }
    waiting.draft = draft
    for (const entry of [first, waiting]) {
      expect(history.save(entry)).toEqual({ value: true })
      answer(entry, 'x'.repeat(2048))
      expect(history.save(entry)).toEqual({ value: true })
    }
    expect(writeLater.mock.calls.map(([name]) => name)).toEqual([wholeName(nameOf(first))])

    const saved = structuredClone(waiting)
    // Wie saveDraft nimmt der Aufrufer die abgelehnte Änderung am ursprünglichen Eintrag zurück.
    append.mockReturnValueOnce({ reason: 'storage' })
    waiting.draft = { ...draft, revision: 'r2', text: 'Abgelehnt' }
    expect(history.save(waiting)).toEqual({ reason: 'storage' })
    waiting.draft = draft
    expect(append.mock.calls.map(([name]) => name)).toEqual([endName(nameOf(waiting), 1)])

    resume.resolve()
    await vi.waitFor(() => expect(disk.renewals()).toBe(2))
    const whole = textIn(disk.port, wholeName(nameOf(waiting)))
    expect(whole).not.toContain('commandReceipts')
    for (const row of saved.commandReceipts ?? []) expect(whole).not.toContain(row.digest)
    expect(chatHistory(data, disk.port).load()).toEqual({ value: [first, saved] })
  }
)

it('räumt nach einer früheren Löschung den gemeinsamen Beleg vor Wiederverwendung der Chatkennung auf', async () => {
  // Der neue Auftrag hat dieselbe Kennung und Absendezeit wie der gelöschte.
  const { commandReceipts, ...again } = withReceipts(0)
  again.conversation.history[0]!.prompt = 'Neuer Auftrag'
  const id = idOf(again)
  const kept = withReceipts(1)
  const other = { [idOf(kept)]: kept.commandReceipts }
  const file = APP_FILES.nativeCommandReceipts
  const legacy = { format: 1, sessions: { [id]: commandReceipts, ...other } }
  const { appData, files } = memoryAppData({ [file]: legacy })
  const chats = memoryChatFiles(appData)
  expect(memoryHistory(appData).save(kept)).toEqual({ value: true })
  // Die ältere Fassung bestätigte den Rest, obwohl sie die gemeinsame Belegdatei noch nicht räumte.
  const seen = { [idOf(kept)]: { there: '', here: 0 } }
  expect(writeStand(chats, { old: '', seen, gone: [id], leaving: [], restGone: [id] })).toEqual({ value: true })

  async function restart(data: AppData) {
    const history = memoryHistory(data)
    const { sessionRemains } = jsonProfile(data, { error: () => undefined }, 'posix')
    history.clearRest(chatRemains({ remains: sessionRemains, register: undefined, providerFor: () => undefined }))
    expect(history.load()).toEqual({ value: [kept] })
    await new Promise<void>((resolve) => setImmediate(resolve))
    return history
  }

  const blocked = await restart({
    ...appData,
    update: (name, change, options) =>
      name === file ? { ok: false, reason: 'io' } : appData.update(name, change, options)
  })
  expect(files.get(file)).toEqual(legacy)
  expect(blocked.save(again)).toEqual({ reason: 'storage' })
  expect(blocked.fateOf(id)).toBe('deleted')

  const ready = await restart(appData)
  expect(files.get(file)).toEqual({ format: 1, sessions: other })
  expect(ready.save(again)).toEqual({ value: true })
  expect(new Set(entriesOf(appData))).toEqual(new Set([kept, again]))
  expect(chats.read(receiptName(again))).toEqual({ value: undefined })
})
