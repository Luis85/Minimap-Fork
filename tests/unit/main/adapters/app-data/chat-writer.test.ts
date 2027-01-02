/** Nach einem gescheiterten Schreiben (remote-control/375, kritisch): Abgelehntes gilt nie, Bestätigtes bleibt. */
import { expect, it, vi } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { chatName, idOf } from '@src/main/adapters/app-data/chat-text'
import { memoryDisk } from './chat-disk.testutil'
import { answer, chat } from './native-history.testutil'

const nothingOld = { read: () => ({ ok: true as const, value: undefined }) }
const REFUSED = { reason: 'storage' }
const SAVED = { value: true }
const LONG = 2_000
type Disk = ReturnType<typeof memoryDisk>

function opened(disk: Disk, now?: () => number) {
  const history = chatHistory(nothingOld, disk.port, undefined, { longEnd: LONG, ...(now && { now }) })
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  return { history, entries: read.value }
}
/** Was nach einem harten Ende jetzt dastünde. */
const afterwards = (disk: Disk) => opened(memoryDisk(new Map(disk.files)))
const settled = () => new Promise((resolve) => setTimeout(resolve, 10))

/** Ein gesicherter Chat, mit einem Ende oder noch ohne. */
function setup(hasEnd: boolean) {
  const disk = memoryDisk()
  const { history } = opened(disk)
  const entry = chat(0, 2)
  expect(history.save(entry)).toEqual(SAVED)
  if (hasEnd) {
    answer(entry, 'bestätigt')
    expect(history.save(entry)).toEqual(SAVED)
  }
  return { disk, history, entry }
}
/** „Alles erlauben“, abgelehnt und vom Aufrufer zurückgenommen. */
function refusedAllowance({ disk, history, entry }: ReturnType<typeof setup>, way: 'vorher' | 'nachher'): void {
  disk.failWhen(() => (way === 'nachher' ? way : true))
  entry.allowsAll = true
  expect(history.save(entry)).toEqual(REFUSED)
  delete entry.allowsAll
}
const ways = (['vorher', 'nachher'] as const).flatMap((way) => [true, false].map((hasEnd) => ({ way, hasEnd })))

it.each(ways)('sichert ohne Neues erst, wenn Abgelehntes nicht mehr dasteht ($way, Ende: $hasEnd)', (one) => {
  const world = setup(one.hasEnd)
  const { disk, history, entry } = world
  refusedAllowance(world, one.way)
  expect(history.save(entry)).toEqual(REFUSED)
  disk.failWhen(undefined)
  expect(history.save(entry)).toEqual(SAVED)
  expect(afterwards(disk).entries).toEqual([entry])
})

it.each(ways)('fasst nichts zusammen, solange das Ende offen ist ($way, Ende: $hasEnd)', async (one) => {
  const world = setup(one.hasEnd)
  const { disk, history, entry } = world
  answer(entry, 'y'.repeat(LONG + 500))
  refusedAllowance(world, one.way)
  history.save(entry)
  await settled()
  expect(disk.renewals()).toBe(0)
  expect(disk.files.has(`${chatName(idOf(entry))}.2.jsonl`)).toBe(false)
  disk.failWhen(undefined)
  expect(history.save(entry)).toEqual(SAVED)
  await settled()
  expect(disk.renewals()).toBe(1)
  answer(entry, 'danach')
  expect(history.save(entry)).toEqual(SAVED)
  expect(afterwards(disk).entries).toEqual([entry])
})

it('lässt sich das Ende zum Heilen nicht lesen, bleibt es offen, und nichts heißt gesichert', () => {
  const world = setup(true)
  const { disk, history, entry } = world
  refusedAllowance(world, 'nachher')
  disk.failWhen(undefined)
  disk.failReadWhen(() => true)
  expect(history.save(entry)).toEqual(REFUSED)
  disk.failReadWhen(undefined)
  expect(history.save(entry)).toEqual(SAVED)
  expect(afterwards(disk).entries).toEqual([entry])
})

it('ein neuer Chat, dessen erste Sicherung abgelehnt wurde, kommt beim nächsten Start nicht hervor', () => {
  const disk = memoryDisk()
  const { history } = opened(disk)
  let isFirst = true
  disk.failWhen(() => (isFirst ? ((isFirst = false), 'nachher') : false))
  expect(history.save(chat(0, 2))).toEqual(REFUSED)
  expect(afterwards(disk)).toMatchObject({ entries: [] })
})

it('stehen zwei verschiedene Zeilen mit derselben Nummer da, gilt der Chat bis davor, und Minimap sagt es', () => {
  const { disk, history, entry } = setup(true)
  const before = structuredClone(entry)
  const name = `${chatName(idOf(entry))}`
  entry.title = 'eins'
  history.save(entry)
  const [head, , last] = disk.files.get(`${name}.1.jsonl`)!.split('\n')
  disk.files.set(`${name}.2.jsonl`, `${head}\n${last!.replace('eins', 'zwei')}\n`)
  const { history: now, entries } = afterwards(disk)
  expect(entries).toEqual([before])
  expect(now.notices()).toMatchObject([{ id: idOf(entry), reason: 'incomplete' }])
  // Zweimal dieselbe Zeile ist dagegen keine Frage.
  disk.files.set(`${name}.2.jsonl`, `${head}\n${last}\n`)
  expect(afterwards(disk).entries).toEqual([entry])
})

it('fehlen alle Dateien eines neuen Chats, sagt Minimap es', () => {
  const { disk, entry } = setup(true)
  const name = chatName(idOf(entry))
  for (const file of [`${name}.json`, `${name}.1.jsonl`]) disk.files.delete(file)
  const { history, entries } = afterwards(disk)
  expect(entries).toEqual([])
  expect(history.notices()).toEqual([{ id: idOf(entry), reason: 'corrupt' }])
})

/** Der alte Bestand zieht um; `reads` zählt, wie oft jemand ihn ganz liest. */
function moving(entry: NativeEntry, stamp: () => { value: string } | { reason: 'storage' } = () => ({ value: 'alt' })) {
  const disk = memoryDisk(new Map(), { stamp, drop: async () => ({ value: 'neu' }) })
  const reads = vi.fn()
  const data = {
    read(file: string) {
      if (file !== APP_FILES.nativeSessions) return { ok: true as const, value: undefined }
      reads()
      return { ok: true as const, value: { format: 1, entries: [structuredClone(entry)] } }
    }
  }
  let time = 0
  const history = chatHistory(data, disk.port, undefined, { now: () => time })
  return { disk, history, reads, pass: (ms: number) => void (time += ms) }
}

it('scheitert der Umzug, bleiben die Chats lesbar, und jede Sicherung antwortet sofort statt neu umzuziehen', () => {
  const entry = chat(0, 2)
  const { disk, history, reads, pass } = moving(entry)
  disk.failWhen(() => true)
  expect(history.load()).toEqual({ value: [entry] })
  expect(history.notices()).toEqual([{ reason: 'not-moved' }])
  entry.draft = { revision: 'r1', text: 'getippt', quote: '', items: [], references: [] }
  for (let count = 0; count < 20; count += 1) expect(history.save(entry)).toEqual(REFUSED)
  expect(reads).toHaveBeenCalledTimes(1)
  pass(10_000)
  expect(history.save(entry)).toEqual(REFUSED)
  // Der Abstand wächst.
  pass(10_000)
  expect(history.save(entry)).toEqual(REFUSED)
  expect(reads).toHaveBeenCalledTimes(2)
  disk.failWhen(undefined)
  pass(10_000)
  expect(history.save(entry)).toEqual(SAVED)
  expect(history.notices()).toEqual([])
})

it('fasst beim Umzug nur eigene Dateien an', () => {
  const entry = chat(0, 2)
  const { disk, history } = moving(entry)
  const rest = `${'a'.repeat(40)}.json`
  for (const name of ['Notizen', 'liesmich.txt', rest]) disk.files.set(name, 'fremd')
  const begun = { format: 1, old: 'alt', seen: {}, gone: [], leaving: [], moving: true }
  disk.files.set('stand.json', JSON.stringify(begun))
  expect(history.load()).toEqual({ value: [entry] })
  expect([...disk.files.keys()].toSorted()).toEqual(
    ['Notizen', `${chatName(idOf(entry))}.json`, 'liesmich.txt', 'stand.json'].toSorted()
  )
})

it.each([
  ['einen anderen Text', (text: string) => text.replace('Frage 0', 'Frage X')],
  ['eine Runde weniger', (text: string) => text.replace(/,\{"commandId":"[^"]*-1".*?\]\}(?=\]\}\}\})/s, '')]
])('gilt ein Chat erst als umgezogen, wenn genau er zurückkommt: %s', (_name, broken) => {
  const entry = chat(0, 2)
  const { disk, history } = moving(entry)
  const { read } = disk.port
  disk.port.read = (name) => {
    const found = read(name)
    return 'value' in found && found.value && name !== 'stand.json' ? { value: broken(found.value) } : found
  }
  expect(history.load()).toEqual({ value: [entry] })
  expect(history.notices()).toEqual([{ reason: 'not-moved' }])
})

it('steht im Stand, dass der Umzug läuft, gelten die Abschriften daneben nicht', () => {
  const entry = chat(0, 2)
  const { disk, history } = moving(entry)
  const stray = chat(1, 1)
  const other = memoryDisk()
  opened(other).history.save(stray)
  for (const [name, text] of other.files) disk.files.set(name, text)
  disk.files.set('stand.json', JSON.stringify({ format: 1, old: 'alt', seen: {}, gone: [], leaving: [], moving: true }))
  expect(history.load()).toEqual({ value: [entry] })
})

it('ist nicht zu erfahren, ob es einen alten Bestand gibt, gilt er nicht als leer', () => {
  const { disk, history } = moving(chat(0, 2), () => REFUSED as { reason: 'storage' })
  expect(history.load()).toEqual(REFUSED)
  expect(disk.files.size).toBe(0)
})

it('entsteht ein gelöschter Chat neu, kommen Reste seiner Dateien nicht hinzu', async () => {
  const { disk, history, entry } = setup(true)
  history.clearRest(async () => [])
  history.remove([entry.conversation.snapshot.sessionId])
  const again = chat(0, 1)
  // Erst räumt Minimap auf.
  expect(history.save(again)).toEqual(REFUSED)
  await new Promise((resolve) => setTimeout(resolve, 5))
  expect(history.save(again)).toEqual(SAVED)
  expect(disk.files.has(`${chatName(idOf(entry))}.1.jsonl`)).toBe(false)
  expect(afterwards(disk).entries).toEqual([again])
})

it('ein neuer Chat, dessen erste Sicherung als abgelehnt gilt, kommt auch beim nächsten Start nicht hervor', () => {
  const disk = memoryDisk()
  const { history } = opened(disk)
  let steps = 0
  // Die Datei steht schon da, als das Schreiben scheitert.
  disk.failWhen(() => steps++ === 0 && 'nachher')
  expect(history.save(chat(0, 2))).toEqual(REFUSED)
  expect(afterwards(disk).entries).toEqual([])
  disk.failWhen(undefined)
})
