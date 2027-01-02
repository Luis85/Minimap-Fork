/** Die Kopie der Chats vor einem Update (remote-control/129), an echten Ordnern. */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { decodeNative } from '@src/main/adapters/app-data/native-history'
import { chatCopies, KEPT } from '../../../scripts/lib/app-dienst-chats.mjs'

const OLD = JSON.stringify({ format: 1, entries: [] })
/** So schriebe es eine Fassung, die ein Feld ergänzt hat. */
const EXTENDED = JSON.stringify({ format: 1, entries: [], pinned: [] })
const TARGET = 'a'.repeat(40)

let root: string
let data: string
let folder: string
let time: number
const copies = () => chatCopies({ data, folder, now: () => (time += 1_000) })
const chats = () => join(data, 'native-sessions.json')
const kept = (kind: string) => readdirSync(folder).filter((name) => name.startsWith(kind))

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'minimap-chats-'))
  data = join(root, 'Minimap')
  folder = join(root, 'chats')
  time = Date.UTC(2026, 11, 26)
  mkdirSync(join(data, 'ollama'), { recursive: true })
  writeFileSync(chats(), OLD)
  writeFileSync(join(data, 'ollama', 'eins.json'), 'vorher')
  writeFileSync(join(data, 'settings.json'), 'bleibt')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

it('gibt der vorigen Fassung Chats zurück, die sie lesen kann, und hebt die der gescheiterten auf', () => {
  const saved = copies().save(TARGET)
  writeFileSync(chats(), EXTENDED)
  writeFileSync(join(data, 'ollama', 'eins.json'), 'nachher')
  writeFileSync(join(data, 'ollama', 'zwei.json'), 'neu')
  expect(decodeNative(JSON.parse(readFileSync(chats(), 'utf8')))).toEqual({ reason: 'corrupt' })
  copies().restore(TARGET, saved)
  expect(decodeNative(JSON.parse(readFileSync(chats(), 'utf8')))).toEqual({ value: [] })
  expect(readFileSync(chats(), 'utf8')).toBe(OLD)
  expect(readdirSync(join(data, 'ollama'))).toEqual(['eins.json'])
  expect(readFileSync(join(data, 'ollama', 'eins.json'), 'utf8')).toBe('vorher')
  const [failed] = kept('gescheitert')
  expect(readFileSync(join(folder, failed!, 'native-sessions.json'), 'utf8')).toBe(EXTENDED)
  expect(readFileSync(join(folder, failed!, 'ollama', 'zwei.json'), 'utf8')).toBe('neu')
  expect(readdirSync(data).toSorted()).toEqual(['native-sessions.json', 'ollama', 'settings.json'])
})

it('nimmt das neue Ende der Chats mit und entfernt eines, das die Kopie nicht kennt', () => {
  const tail = join(data, 'native-sessions-tail.json')
  writeFileSync(tail, 'ende')
  const saved = copies().save(TARGET)
  writeFileSync(tail, 'später')
  copies().restore(TARGET, saved)
  expect(readFileSync(tail, 'utf8')).toBe('ende')
  rmSync(tail)
  const without = copies().save(TARGET)
  writeFileSync(tail, 'neu')
  copies().restore(TARGET, without)
  expect(existsSync(tail)).toBe(false)
})

it('überschreibt die Chats einer gescheiterten Fassung auch beim zweiten Mal nicht', () => {
  for (const text of ['eins', 'zwei']) {
    const saved = copies().save(TARGET)
    writeFileSync(chats(), text)
    copies().restore(TARGET, saved)
  }
  const texts = kept('gescheitert').map((name) => readFileSync(join(folder, name, 'native-sessions.json'), 'utf8'))
  expect(texts).toEqual(['eins', 'zwei'])
})

it('stellt auch her, dass es vorher noch keine Chats gab', () => {
  rmSync(chats())
  const saved = copies().save(TARGET)
  writeFileSync(chats(), EXTENDED)
  copies().restore(TARGET, saved)
  expect(existsSync(chats())).toBe(false)
})

it('lässt die Chats stehen, wenn die Kopie fehlt', () => {
  const saved = copies().save(TARGET)
  rmSync(saved, { recursive: true })
  writeFileSync(chats(), EXTENDED)
  expect(() => copies().restore(TARGET, saved)).toThrow('fehlt')
  expect(readFileSync(chats(), 'utf8')).toBe(EXTENDED)
})

it('scheitert ohne App-Daten oder wenn sich etwas nicht lesen lässt, ohne halbe Kopie', () => {
  mkdirSync(folder)
  writeFileSync(join(root, 'datei'), '')
  expect(() => chatCopies({ data: join(root, 'weg'), folder, now: () => 0 }).save(TARGET)).toThrow('fehlt')
  expect(() => chatCopies({ data, folder: join(root, 'datei'), now: () => 0 }).save(TARGET)).toThrow()
  expect(kept('vor')).toEqual([])
})

it('behält nur die letzten Kopien und je Stand eine', () => {
  for (let at = 0; at < KEPT + 2; at++) copies().save(String(at).repeat(40))
  copies().save('4'.repeat(40))
  expect(kept('vor').map((name) => name.at(-1))).toEqual(['2', '3', '4'])
})

it('sichert die Chats je Datei samt dem Stand ihres Umzugs und entfernt sie, wenn die Kopie noch keine hatte', () => {
  const before = copies().save(TARGET)
  mkdirSync(join(data, 'native-chats'))
  writeFileSync(join(data, 'native-chats', 'stand.json'), 'umgezogen')
  const after = copies().save('b'.repeat(40))
  writeFileSync(join(data, 'native-chats', 'stand.json'), 'später')
  copies().restore('b'.repeat(40), after)
  expect(readFileSync(join(data, 'native-chats', 'stand.json'), 'utf8')).toBe('umgezogen')
  copies().restore(TARGET, before)
  expect(existsSync(join(data, 'native-chats'))).toBe(false)
  expect(readFileSync(chats(), 'utf8')).toBe(OLD)
})

it('bringt ein Einsetzen zu Ende, das zwischen den beiden Umbenennungen abbrach', () => {
  const place = join(data, 'native-chats')
  for (const [name, text] of [
    ['native-chats.alt', 'gescheitert'],
    ['native-chats.neu', 'aus der Kopie']
  ] as const) {
    mkdirSync(join(data, name))
    writeFileSync(join(data, name, 'stand.json'), text)
  }
  copies()
  expect(readFileSync(join(place, 'stand.json'), 'utf8')).toBe('aus der Kopie')
})
