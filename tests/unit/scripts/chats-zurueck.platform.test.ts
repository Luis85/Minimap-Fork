/** Der Rückweg auf eine ältere App (remote-control/375): `npm run chats:zurueck`, an echten Dateien. */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { hostname, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { runChatsBack } from '../../../scripts/dev/chats-zurueck-command'
import { isReadBy } from '../../../scripts/dev/older-readers'
import { createAppData } from '@src/main/adapters/app-data'
import { chatName, wholeName } from '@src/main/adapters/app-data/chat-text'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { readOldChats } from '@src/main/adapters/app-data/old-history'
import { writeJsonFile } from '@src/main/adapters/app-data/json-file'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { chatFilesIn } from '../main/adapters/app-data/chat-files.testutil'
import { answer, chat } from '../main/adapters/app-data/native-history.testutil'

let folder: string
beforeEach(() => (folder = mkdtempSync(join(tmpdir(), 'chats-zurueck-'))))
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const data = () => createAppData((...path) => join(folder, ...path))
function opened() {
  const history = chatHistory(data(), chatFilesIn(folder))
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  return { history, entries: read.value }
}
/** Was eine ältere App liest: die gemeinsame Datei mit Wahl und Gerät daneben. */
function older(): NativeEntry[] {
  const read = readOldChats(data())
  if ('reason' in read) throw Error(read.reason)
  return read.value.map(({ entry }) => entry)
}
const run = (...args: string[]) => runChatsBack(args, folder)
const options = { model: 'm', effort: null, profile: 'approval' } as const

/** Zwei umgezogene Chats; einer ging danach weiter, einer entstand neu, einer wurde gelöscht. */
async function moved() {
  const [grown, deleted, fresh] = [chat(0, 2), chat(1, 2), chat(2, 1)]
  data().update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [grown, deleted] }))
  const { history } = opened()
  answer(grown, 'seitdem')
  Object.assign(grown, { ownerOptions: options, allowsAll: true, allowedBy: 'telefon' })
  for (const entry of [grown, fresh]) expect(history.save(entry)).toEqual({ value: true })
  history.remove([deleted.conversation.snapshot.sessionId])
  await new Promise((resolve) => setTimeout(resolve, 20))
  return { grown, fresh }
}

it('zählt nur, solange niemand einspielt', async () => {
  await moved()
  const before = readdirSync(folder).toSorted()
  const whole = readFileSync(join(folder, 'native-sessions.json'), 'utf8')
  const { out, exitCode } = run('.')
  expect(exitCode).toBe(0)
  expect(out).toContain('2 Chats, 3 Runden')
  expect(readdirSync(folder).toSorted()).toEqual(before)
  expect(readFileSync(join(folder, 'native-sessions.json'), 'utf8')).toBe(whole)
})

it('bringt der älteren App alles, auch was nach dem Umzug kam, und hebt das Bisherige auf', async () => {
  const { grown, fresh } = await moved()
  const whole = readFileSync(join(folder, 'native-sessions.json'), 'utf8')
  expect(run('.', '--einspielen')).toMatchObject({ exitCode: 0, err: '' })
  expect(older()).toEqual(expect.arrayContaining([grown, fresh]))
  expect(older()).toHaveLength(2)
  // Das strenge Schema der älteren App kennt beide Felder nicht.
  expect(readFileSync(join(folder, 'native-sessions.json'), 'utf8')).not.toMatch(/ownerOptions|allowedBy/)
  const kept = readdirSync(folder).find((name) => name.startsWith('native-sessions.json.vor-rueckweg-'))
  expect(readFileSync(join(folder, kept!), 'utf8')).toBe(whole)
})

/** Der Inhalt der gemeinsamen Datei ohne ihre Versionsnummer, wie jede Fassung ihn bekommt. */
function shared(name = 'native-sessions.json') {
  const { version: _version, ...content } = JSON.parse(readFileSync(join(folder, name), 'utf8'))
  return content as { entries: { conversation: { snapshot: { sessionId: string } } }[] }
}
const DEV = join(import.meta.dirname, '../../../scripts/dev')

it('sagt beim Zählen und beim Einspielen aus dem Ergebnis, welche Fassung es liest', async () => {
  const { fresh } = await moved()
  for (const args of [['.'], ['.', '--einspielen']]) {
    const { out } = run(...args)
    expect(out).toMatch(/ja +der letzte Stand vor dem Umzug/)
    expect(out).toMatch(/nein +Beta 9/)
    // „Alles erlauben“ kennt auch dieser Stand noch nicht.
    expect(out).toMatch(/nein +main 90a470280c/)
  }
  expect(isReadBy('Beta 9', shared(), DEV)).toBe(false)
  // Ohne das neue Feld liest er es, und dann steht auch das da.
  const { history, entries } = opened()
  for (const entry of entries) {
    delete entry.allowsAll
    history.save(entry)
  }
  expect(run('.').out).toMatch(/ja +main 90a470280c/)
  expect(entries).toHaveLength(2)
  expect(fresh.allowsAll).toBeUndefined()
})

it('zurück zu Beta 9: ohne den Befehl von selbst, danach mit der Kopie, deren Weg er nennt', async () => {
  const { grown } = await moved()
  const before = shared()
  expect(isReadBy('Beta 9', before, DEV)).toBe(true)
  const { out } = run('.', '--einspielen')
  expect(isReadBy('Beta 9', shared(), DEV)).toBe(false)
  const [, copy, name] = /^ {2}(\S+) umbenennen in (\S+)$/m.exec(out)!
  expect(out).toContain(folder)
  renameSync(join(folder, copy!), join(folder, name!))
  expect(shared()).toEqual(before)
  expect(isReadBy('Beta 9', shared(), DEV)).toBe(true)
  expect(before.entries.map(({ conversation }) => conversation.snapshot.sessionId)).toEqual([
    grown.conversation.snapshot.sessionId
  ])
})

it('nennt nach einem zweiten Rückweg weiter die Kopie von vor dem Umzug', async () => {
  await moved()
  const before = shared()
  run('.', '--einspielen')
  await new Promise((resolve) => setTimeout(resolve, 5))
  const { out } = run('.', '--einspielen')
  const [, copy] = /^ {2}(\S+) umbenennen in/m.exec(out)!
  expect(readdirSync(folder).filter((name) => name.startsWith('native-sessions.json.vor-rueckweg-'))).toHaveLength(2)
  expect(shared(copy)).toEqual(before)
})

it('nimmt beim zweiten Rückweg auch aus der ersten Kopie, was dazwischen gelöscht wurde', async () => {
  const { grown, fresh } = await moved()
  const [gone, kept] = [grown, fresh].map(({ conversation }) => conversation.snapshot.sessionId)
  run('.', '--einspielen')
  const { history } = opened()
  history.remove([gone!])
  await new Promise((resolve) => setTimeout(resolve, 20))
  const { out } = run('.', '--einspielen')
  const copies = readdirSync(folder).filter((name) => name.startsWith('native-sessions.json.vor-rueckweg-'))
  expect(copies).toHaveLength(2)
  for (const copy of copies) expect(readFileSync(join(folder, copy), 'utf8')).not.toContain(gone)
  expect(copies.some((copy) => readFileSync(join(folder, copy), 'utf8').includes(kept!))).toBe(true)
  expect(out).not.toContain('Nicht bereinigt')
})

it('nennt eine Kopie, die sich nicht bereinigen lässt, und lässt sie liegen', async () => {
  await moved()
  const broken = 'native-sessions.json.vor-rueckweg-2026-01-01T00-00-00-000Z'
  writeFileSync(join(folder, broken), '{"entries":')
  expect(run('.', '--einspielen').out).toContain(`Nicht bereinigt, darin können gelöschte Chats stehen: ${broken}`)
  expect(readFileSync(join(folder, broken), 'utf8')).toBe('{"entries":')
})

it('nennt die älteste Kopie, auch wenn Beta 9 die jüngere ebenso liest', async () => {
  const entry = chat(0, 2)
  data().update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [entry] }))
  const before = shared()
  const { history } = opened()
  answer(entry, 'seitdem')
  expect(history.save(entry)).toEqual({ value: true })
  run('.', '--einspielen')
  await new Promise((resolve) => setTimeout(resolve, 5))
  const { out } = run('.', '--einspielen')
  const copies = readdirSync(folder).filter((name) => name.startsWith('native-sessions.json.vor-rueckweg-'))
  expect(copies.map((name) => isReadBy('Beta 9', shared(name), DEV))).toEqual([true, true])
  const [, copy] = /^ {2}(\S+) umbenennen in/m.exec(out)!
  expect(shared(copy)).toEqual(before)
})

it('startet jemand Minimap während des Zurückschreibens, steht danach wieder der alte Bestand da', async () => {
  if (process.platform === 'win32') return
  await moved()
  const text = () => readFileSync(join(folder, 'native-sessions.json'), 'utf8')
  const before = text()
  const { exitCode, err } = runChatsBack(['.', '--einspielen'], folder, {
    write: (path, value, options) => {
      const size = writeJsonFile(path, value, options)
      if (!existsSync(join(folder, 'gestartet'))) {
        writeFileSync(join(folder, 'gestartet'), '')
        symlinkSync(`${hostname()}-${process.pid}`, join(folder, 'SingletonLock'))
      }
      return size
    }
  })
  expect(exitCode).toBe(1)
  expect(err).toContain('wurde währenddessen gestartet')
  expect(text()).toBe(before)
})

it('nennt keinen Weg zu Beta 9, wenn sie keine Kopie liest', async () => {
  const entry: NativeEntry = { ...chat(0, 2), allowsAll: true }
  data().update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [entry] }))
  opened()
  expect(isReadBy('Beta 9', shared(), DEV)).toBe(false)
  const { out, exitCode } = run('.', '--einspielen')
  expect(exitCode).toBe(0)
  expect(out).not.toContain('Zurück zu Beta 9')
  expect(out).not.toContain('umbenennen')
})

it('nimmt danach wieder auf, was die ältere App ergänzt hat, ohne eine zweite Fassung zu melden', async () => {
  const { grown } = await moved()
  run('.', '--einspielen')
  const entries = older().map(({ ownerOptions: _options, allowedBy: _device, ...entry }) => entry)
  const there = entries.find(
    ({ conversation }) => conversation.snapshot.sessionId === grown.conversation.snapshot.sessionId
  )!
  answer(there, 'dort')
  data().update(APP_FILES.nativeSessions, () => ({ format: 1, entries }))
  const { history, entries: now } = opened()
  expect(history.notices()).toEqual([])
  expect(now).toHaveLength(2)
  expect(JSON.stringify(now)).toContain('dort')
})

it('ändert nichts, solange Minimap läuft, der Ordner falsch ist oder der Aufruf nicht stimmt', async () => {
  expect(run('.')).toMatchObject({ exitCode: 1 })
  expect(run()).toMatchObject({ exitCode: 2 })
  mkdirSync(join(folder, 'leer'))
  expect(run('leer', '--einspielen')).toMatchObject({ exitCode: 1 })
  if (process.platform === 'win32') return
  await moved()
  symlinkSync(`${hostname()}-${process.pid}`, join(folder, 'SingletonLock'))
  expect(run('.', '--einspielen').err).toContain('läuft noch')
})

/** Wie eine ältere App nach dem Umzug: Sie schreibt die gemeinsame Datei neu. */
function workedOn(entry: NativeEntry, text: string): NativeEntry {
  const next = structuredClone(entry)
  delete next.ownerOptions
  delete next.allowedBy
  answer(next, text)
  data().update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [next] }))
  return next
}

it('bricht ab, wenn eine ältere App dort weitergearbeitet hat, statt es zu verwerfen', async () => {
  const { grown } = await moved()
  workedOn(grown, 'nur dort')
  const before = readFileSync(join(folder, 'native-sessions.json'), 'utf8')
  const { exitCode, err } = run('.', '--einspielen')
  expect(exitCode).toBe(1)
  expect(err).toContain('ältere App')
  expect(err).toContain('Geändert ist nichts.')
  expect(readFileSync(join(folder, 'native-sessions.json'), 'utf8')).toBe(before)
})

it('bricht ab, solange offen ist, ob etwas zu übernehmen ist', async () => {
  await moved()
  rmSync(join(folder, 'native-chats', 'stand.json'))
  opened()
  const { exitCode, err } = run('.', '--einspielen')
  expect(exitCode).toBe(1)
  expect(err).toContain('Übernehmen')
  expect(opened().history.notices()).toEqual([{ reason: 'unsure' }])
})

it.each(['native-sessions.json', 'native-sessions-tail.json', 'native-owner-options.json', 'native-allowed-by.json'])(
  'scheitert %s, steht danach alles wieder da wie vorher',
  async (name) => {
    await moved()
    // Ein Ordner an der Stelle des Entwurfs: Genau diese Datei lässt sich nicht schreiben.
    const files = [
      'native-sessions.json',
      'native-sessions-tail.json',
      'native-owner-options.json',
      'native-allowed-by.json'
    ]
    const texts = () =>
      files.map((file) => (existsSync(join(folder, file)) ? readFileSync(join(folder, file), 'utf8') : ''))
    const before = texts()
    const { exitCode, err } = runChatsBack(['.', '--einspielen'], folder, {
      write: (path, value, options) => {
        if (path.endsWith(name)) throw Error('voll')
        return writeJsonFile(path, value, options)
      }
    })
    expect(exitCode).toBe(1)
    expect(err).toContain('steht wieder da')
    expect(texts()).toEqual(before)
    // Der zweite Versuch gelingt.
    expect(run('.', '--einspielen')).toMatchObject({ exitCode: 0, err: '' })
    const { entries } = opened()
    expect(JSON.stringify(entries)).toContain('seitdem')
  }
)

it('nennt Chats, denen am Ende etwas fehlt', async () => {
  const { grown } = await moved()
  const { history } = opened()
  for (const text of ['eins', 'zwei', 'drei']) {
    answer(grown, text)
    history.save(grown)
  }
  const chats = join(folder, 'native-chats')
  const end = readdirSync(chats).find(
    (name) => /\.[12]\.jsonl$/.test(name) && readFileSync(join(chats, name)).length > 0
  )!
  const rows = readFileSync(join(chats, end), 'utf8').split('\n')
  writeFileSync(join(chats, end), rows.toSpliced(-3, 1).join('\n'))
  expect(run('.').out).toContain('1 Chat ist am Ende unvollständig')
})

it.skipIf(process.platform === 'win32')('legt Sicherungen nur für den Nutzer lesbar an', async () => {
  await moved()
  run('.', '--einspielen')
  const copies = readdirSync(folder).filter((name) => name.includes('.vor-rueckweg-'))
  expect(copies.length).toBeGreaterThan(0)
  for (const name of copies) expect(statSync(join(folder, name)).mode & 0o777).toBe(0o600)
})

/** Die Datei dieses Chats, einmal kurz nicht lesbar: `broken` macht sie kaputt, `heal` wieder heil. */
function fileOf(entry: NativeEntry) {
  const path = join(folder, 'native-chats', wholeName(chatName(entry.conversation.snapshot.sessionId)))
  const text = readFileSync(path, 'utf8')
  return { broken: () => writeFileSync(path, text.slice(0, 100)), heal: () => writeFileSync(path, text) }
}

it('bricht ab, solange ein Chat noch auf den Abgleich mit der älteren App wartet', async () => {
  const { grown } = await moved()
  workedOn(grown, 'nur dort')
  const file = fileOf(grown)
  file.broken()
  opened()
  // Beschädigt bleibt er in seiner Fassung von dort stehen, auch nach dem Rückweg.
  expect(run('.', '--einspielen')).toMatchObject({ exitCode: 0 })
  expect(JSON.stringify(older())).toContain('nur dort')
  file.heal()
  const { exitCode, err } = run('.', '--einspielen')
  expect(exitCode).toBe(1)
  expect(err).toContain('ältere App')
  expect(JSON.stringify(older())).toContain('nur dort')
})

it('war ein Chat beim Rückweg nicht zu lesen, bleibt er gelöscht, wenn ihn später jemand löscht', async () => {
  const { grown, fresh } = await moved()
  const file = fileOf(grown)
  file.broken()
  expect(run('.', '--einspielen')).toMatchObject({ exitCode: 0 })
  expect(opened().history.notices()).toMatchObject([{ reason: 'corrupt' }])
  file.heal()
  const { history } = opened()
  expect(history.remove([grown.conversation.snapshot.sessionId])).toEqual({ value: true })
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(older()).toEqual([fresh])
})
